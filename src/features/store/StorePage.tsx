/** The store's own page, at /store. Nothing is for sale yet, so it only says so. */
import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import SectionLabel from '@/components/SectionLabel';

const TITLE = 'Store · GPCountdown';

export default function StorePage() {
  // Its own title, and kept out of search results until there is something to show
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
    <section
      id="store"
      className="px-[clamp(20px,5vw,64px)] py-[clamp(80px,18vh,200px)] min-h-[60vh] flex items-center"
    >
      <div className="max-w-6xl mx-auto w-full motion-fade-in">
        <SectionLabel text="STORE" />
        <h1 className="text-[clamp(44px,7vw,88px)] font-semibold text-[var(--text-primary)] tracking-[-0.03em] leading-[1.02]">
          Coming soon.
        </h1>
        <a
          href="/"
          className="inline-flex items-center gap-2 mt-10 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft size={16} />
          Back to the countdown
        </a>
      </div>
    </section>
  );
}
