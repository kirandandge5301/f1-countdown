/** The lights-out game's own page, at /lights-out. */
import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import LightsOutSection from '@/features/lightsOut/LightsOutSection';
import { GAME_PATH } from '@/lib/routes';
import { siteUrl } from '@/features/share/share';

const TITLE = 'Lights out reaction test · GPCountdown';
const DESCRIPTION = 'Five red lights, then lights out. Test how fast you are off the line, and share your time.';

/** Sets a head tag's attribute for as long as the page is shown, then puts the old value back. */
function useHeadAttr(selector: string, attr: string, value: string) {
  useEffect(() => {
    const el = document.head.querySelector(selector);
    if (!el) return;
    const before = el.getAttribute(attr);
    el.setAttribute(attr, value);
    return () => {
      if (before !== null) el.setAttribute(attr, before);
    };
  }, [selector, attr, value]);
}

export default function GamePage() {
  useEffect(() => {
    const before = document.title;
    document.title = TITLE;
    window.scrollTo(0, 0);
    return () => {
      document.title = before;
    };
  }, []);
  useHeadAttr('meta[name="description"]', 'content', DESCRIPTION);
  useHeadAttr('link[rel="canonical"]', 'href', `${siteUrl()}${GAME_PATH}`);

  return (
    <div className="motion-fade-in">
      <LightsOutSection titleAs="h1" />
      <div className="px-[clamp(20px,5vw,64px)] pb-[clamp(60px,10vh,120px)] -mt-[clamp(20px,4vh,60px)]">
        <div className="max-w-6xl mx-auto">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft size={16} />
            Back to the countdown
          </a>
        </div>
      </div>
    </div>
  );
}
