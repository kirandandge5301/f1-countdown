import { useState, useEffect, useRef } from 'react';
import { Globe, ChevronDown, Sun, Moon, Menu, X } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useTimezone } from '@/context/TimezoneContext';
import { useData } from '@/context/DataContext';
import { pageFor, STORE_PATH, GAME_PATH } from '@/lib/routes';
import { HEADER_OFFSET } from '@/hooks/useLandOnHash';
import NotificationsButton from '@/features/notifications/NotificationsButton';

const NAV_LINKS = [
  { label: 'next race', href: '#next-race' },
  { label: 'playlist', href: '#playlist' },
  { label: 'schedule', href: '#schedule' },
  { label: 'watch', href: '#how-to-watch' },
  { label: 'standings', href: '#standings' }
];

export default function Header() {
  const { theme, toggleTheme } = useTheme();
  const { timezone, timezoneLabel, timezoneOptions, setTimezone } = useTimezone();
  const { content, loading } = useData();
  // The playlist section is hidden when its content can't be loaded, so its link is too
  const hasPlaylist = !!content && !loading;
  const links = NAV_LINKS.filter(l => hasPlaylist || l.href !== '#playlist');
  const [tzOpen, setTzOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('next-race');
  const [scrolled, setScrolled] = useState(false);
  const tzRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // The active section: the one in a band from just under the header to 40% down the screen.
  // A band, not a share of the section, so very tall sections (schedule, standings) count too.
  useEffect(() => {
    const sections = NAV_LINKS.map(l => l.href.slice(1));
    const inBand = new Set<string>();

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) inBand.add(entry.target.id);
          else inBand.delete(entry.target.id);
        });
        // Where two sections meet in the band, the lower one is the one being read
        const current = [...sections].reverse().find(id => inBand.has(id));
        if (current) setActiveSection(current);
      },
      { rootMargin: '-80px 0px -60% 0px' }
    );

    sections.forEach(id => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [hasPlaylist]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (tzRef.current && !tzRef.current.contains(e.target as Node)) {
        setTzOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const page = pageFor();
  // On the store or the game page, the section links lead back to the home page
  const onOtherPage = page !== 'home';
  const PAGE_LINKS = [
    { label: 'game', href: GAME_PATH, current: page === 'game' },
    { label: 'store', href: STORE_PATH, current: page === 'store' },
  ];

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    const id = href.slice(1);
    // On another page (the store, the game), a section link goes back to that section of the home page
    if (onOtherPage) {
      window.location.assign('/' + href);
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
      // With reduced motion on, go straight there instead of scrolling smoothly
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <>
      <header className={`sticky top-0 z-[100] border-b border-[var(--border-subtle)] transition-colors duration-300 ${scrolled ? 'bg-[var(--bg-primary)]/95 backdrop-blur-md' : 'bg-[var(--bg-primary)]'}`}>
        <div className="flex items-center justify-between px-[clamp(20px,5vw,64px)] py-4">
          {/* Logo */}
          <button onClick={() => handleNavClick('#next-race')} className="flex items-center gap-2 shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#E10600]" />
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">GPCountdown</span>
              {/* The calendar year, not the season shown below: after the last race the site
                  already counts down to next season, but the year itself hasn't ended. */}
              <span className="text-[15px] text-[var(--text-secondary)]">{new Date().getFullYear()}</span>
            </div>
          </button>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {links.map(link => (
              <button
                key={link.href}
                onClick={() => handleNavClick(link.href)}
                aria-current={!onOtherPage && activeSection === link.href.slice(1) ? 'true' : undefined}
                className={`nav-link text-sm transition-colors duration-200 capitalize ${
                  !onOtherPage && activeSection === link.href.slice(1) ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {link.label}
              </button>
            ))}
            {PAGE_LINKS.map(link => (
              <a
                key={link.href}
                href={link.href}
                aria-current={link.current ? 'page' : undefined}
                className={`nav-link text-sm transition-colors duration-200 capitalize ${
                  link.current ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Side */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Timezone Selector */}
            <div ref={tzRef} className="relative">
              <button
                onClick={() => setTzOpen(!tzOpen)}
                aria-label={`Time zone: ${timezoneLabel}`}
                aria-expanded={tzOpen}
                className="flex items-center gap-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl px-2.5 sm:px-4 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors sm:min-w-[140px]"
              >
                <Globe size={15} />
                <span className="hidden sm:inline font-medium">{timezoneLabel}</span>
                <ChevronDown size={14} className={`ml-auto transition-transform ${tzOpen ? 'rotate-180' : ''}`} />
              </button>

              {tzOpen && (
                <div className="absolute right-0 top-[calc(100%+6px)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl py-2 min-w-[260px] z-[200] shadow-xl max-h-[320px] overflow-auto">
                  {timezoneOptions.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => {
                        setTimezone(opt.value);
                        setTzOpen(false);
                      }}
                      className={`w-full text-left px-5 py-3 text-sm transition-colors hover:bg-[var(--row-hover)] flex justify-between items-center ${
                        timezone === opt.value ? 'text-[#E10600] bg-[rgba(225,6,0,0.08)]' : ''
                      }`}
                    >
                      <span>{opt.label}</span>
                      {timezone === opt.value && <span className="text-[#E10600]">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Race alerts (push notifications) */}
            <NotificationsButton />

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="w-9 h-9 flex items-center justify-center bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {/* Mobile Menu */}
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="md:hidden w-9 h-9 flex items-center justify-center text-[var(--text-secondary)]"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[300] bg-[var(--bg-primary)] flex flex-col items-center justify-center">
          <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="absolute top-6 right-6 text-[var(--text-secondary)]">
            <X size={28} />
          </button>
          <nav className="flex flex-col items-center gap-10 text-2xl">
            {links.map(link => (
              <button
                key={link.href}
                onClick={() => handleNavClick(link.href)}
                aria-current={!onOtherPage && activeSection === link.href.slice(1) ? 'true' : undefined}
                className="nav-link capitalize transition-colors hover:text-[#E10600]"
              >
                {link.label}
              </button>
            ))}
            {PAGE_LINKS.map(link => (
              <a
                key={link.href}
                href={link.href}
                aria-current={link.current ? 'page' : undefined}
                className="nav-link capitalize transition-colors hover:text-[#E10600]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
