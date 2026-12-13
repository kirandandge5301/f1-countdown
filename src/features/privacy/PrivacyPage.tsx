/** The privacy page, at /privacy: what GPCountdown keeps, in plain words. */
import { useEffect, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import SectionLabel from '@/components/SectionLabel';

const TITLE = 'Privacy · GPCountdown';
const UPDATED = '13 December 2026';

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold text-[var(--text-primary)] tracking-[-0.01em]">{title}</h2>
      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-[var(--text-secondary)]">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  // Its own title; kept out of search results (it isn't what people search for)
  useEffect(() => {
    const before = document.title;
    document.title = TITLE;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.appendChild(robots);
    return () => {
      document.title = before;
      robots.remove();
    };
  }, []);

  return (
    <section id="privacy" className="px-[clamp(20px,5vw,64px)] py-[clamp(64px,12vh,140px)]">
      <div className="max-w-2xl mx-auto w-full motion-fade-in">
        <SectionLabel text="PRIVACY" />
        <h1 className="text-[clamp(40px,6vw,72px)] font-semibold text-[var(--text-primary)] tracking-[-0.03em] leading-[1.02]">
          Privacy
        </h1>
        <p className="mt-6 text-[17px] leading-relaxed text-[var(--text-primary)]">
          GPCountdown has no accounts, no ads and no tracking cookies. Race alerts are optional: if you turn them on, we keep
          only what is needed to send them, and turning them off deletes it.
        </p>
        <p className="mt-3 text-xs text-[var(--text-tertiary)]">Last updated {UPDATED}</p>

        <Part title="Race alerts (optional)">
          <p>
            When you turn on notifications, your phone or browser gives us a push address (a long, random link at Apple,
            Google, Mozilla or Microsoft) and two keys that encrypt each alert. We keep these together with:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>the alerts you picked,</li>
            <li>your time zone, so alerts arrive at the right time for you,</li>
            <li>when you turned alerts on and last changed them.</li>
          </ul>
          <p>
            We don't ask for or keep your name, email, phone number or IP address, and we use this only to send the alerts
            you picked. It is stored with Upstash, our database provider, and each alert is delivered by your device's own
            push service (Apple, Google, Mozilla or Microsoft).
          </p>
          <p>
            We keep it until you turn alerts off. Tap the bell at the top of the page, then Turn off notifications, and it is
            deleted straight away. If your device stops accepting our alerts (you removed the app, or blocked notifications
            in Settings), we delete it the next time we try to send.
          </p>
        </Part>

        <Part title="Everything else">
          <p>Your time zone, theme and alert choices are also saved in your own browser, so the site remembers them.</p>
          <p>
            We count visits with Vercel Web Analytics, which uses no cookies and builds no profile of you. The site is hosted
            by Vercel.
          </p>
          <p>
            To show the race calendar, results and standings, your browser asks Jolpica and OpenF1 directly, and the page's
            font comes from Google Fonts, so those services see the request as any website would. Playlist links open
            Spotify, Apple Music or YouTube Music only when you tap them.
          </p>
        </Part>

        <Part title="Changes">
          <p>If any of this changes, we will update this page and the date above.</p>
        </Part>

        <a
          href="/"
          className="inline-flex items-center gap-2 mt-14 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft size={16} />
          Back to the countdown
        </a>
      </div>
    </section>
  );
}
