import { useState } from 'react';
import { BROADCASTERS, COUNTRY_OPTIONS } from '@/data/broadcasters';
import BroadcastCard from '@/components/BroadcastCard';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';
import { REVEAL_TRIGGER, revealOrder } from '@/lib/motion';

export default function HowToWatchSection() {
  const [selectedCountry, setSelectedCountry] = useState('IN');
  // The cards, the region picker and the region's cards reveal in turn when the cards come on screen
  const [cardsRef, isVisible] = useIntersectionObserver<HTMLDivElement>(REVEAL_TRIGGER);

  const countryData = BROADCASTERS[selectedCountry];
  const primary = countryData?.primary;
  const secondary = countryData?.secondary;

  return (
    <section
      id="how-to-watch"
      className="px-[clamp(20px,5vw,64px)] py-[clamp(60px,10vh,120px)]"
    >
      <div className="max-w-6xl mx-auto">
        {/* Section Label */}
        <div className="flex items-center gap-2 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
          <span className="text-[11px] font-medium tracking-[0.2em] text-[#E10600] uppercase">
            BROADCAST
          </span>
        </div>

        {/* Heading */}
        <h2 className="text-[clamp(36px,5vw,56px)] font-semibold text-[var(--text-primary)] tracking-[-0.02em] leading-tight mb-4">
          How to watch.
        </h2>

        {/* Description */}
        <p className="text-base text-[var(--text-secondary)] mb-8">
          Every session &mdash; live, official, and uninterrupted.
        </p>

        {/* Country Selector */}
        <div
          ref={cardsRef}
          className="reveal mb-6"
          data-shown={isVisible || undefined}
          style={revealOrder(0)}
        >
          <p className="text-xs text-[var(--text-tertiary)] mb-3">Select your region:</p>
          <div className="flex flex-wrap gap-2">
            {COUNTRY_OPTIONS.map(country => (
              <button
                key={country.code}
                onClick={() => setSelectedCountry(country.code)}
                aria-pressed={selectedCountry === country.code}
                aria-label={country.label}
                className={`flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-medium tracking-[0.08em] transition-all duration-150 ${
                  selectedCountry === country.code
                    ? 'border-[#E10600] bg-[rgba(225,6,0,0.05)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]'
                }`}
              >
                <span aria-hidden="true">{country.flag}</span>
                <span className="hidden sm:inline">{country.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* The chosen region's two services, side by side */}
        {primary && secondary && (
          <div className="reveal" data-shown={isVisible || undefined} style={revealOrder(1)}>
            {/* A new region's cards fade in */}
            <div key={selectedCountry} className="grid grid-cols-1 md:grid-cols-2 gap-4 motion-fade-in">
              <BroadcastCard
                variant={primary.variant}
                badge={primary.region}
                title={primary.name + '.'}
                description={primary.description}
                href={primary.href}
              />
              <BroadcastCard
                variant={secondary.variant}
                badge={secondary.region}
                title={secondary.name + '.'}
                description={secondary.description}
                href={secondary.href}
              />
            </div>
          </div>
        )}

        {/* Everywhere else: one line instead of a card */}
        <p className="reveal mt-6 text-sm text-[var(--text-secondary)]" data-shown={isVisible || undefined} style={revealOrder(2)}>
          Not in the list?{' '}
          <a
            href="https://f1tv.formula1.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--text-primary)] underline decoration-[#E10600] underline-offset-4 hover:text-[#E10600] transition-colors"
          >
            F1 TV Pro
          </a>
          , Formula 1&rsquo;s own streaming service, is sold in many countries.
        </p>
      </div>
    </section>
  );
}
