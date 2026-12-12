/** Lights-out reaction test. Loaded on its own, after the rest of the page. */
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import SectionLabel from '@/components/SectionLabel';
import { useTimezone } from '@/context/TimezoneContext';
import ShareButton from '@/features/share/ShareButton';
import { buildReactionCard } from '@/features/share/cardModel';
import { BEST_KEY, formatReaction, LIGHT_STEP_MS, LIGHTS, parseBest, randomHold, reactionMs } from './reaction';

type Phase = 'idle' | 'lights' | 'out' | 'result' | 'jump';

function readBest(): number | null {
  try {
    return parseBest(localStorage.getItem(BEST_KEY));
  } catch {
    return null;
  }
}

function saveBest(ms: number) {
  try {
    localStorage.setItem(BEST_KEY, String(ms));
  } catch {
    // private mode or storage full: the best just isn't kept
  }
}

/** The event's own time when it is on the same clock as performance.now(), else now. */
function eventTime(e: { timeStamp: number }): number {
  const now = performance.now();
  return e.timeStamp > 0 && e.timeStamp <= now && now - e.timeStamp < 1000 ? e.timeStamp : now;
}

/** titleAs: an h1 on the game's own page, an h2 inside another page. */
export default function LightsOutSection({ titleAs: Title = 'h2' }: { titleAs?: 'h1' | 'h2' } = {}) {
  const { timezone } = useTimezone();
  const [phase, setPhase] = useState<Phase>('idle');
  const [lit, setLit] = useState(0);
  const [result, setResult] = useState<{ ms: number; previousBest: number | null; at: Date } | null>(null);
  const [best, setBest] = useState<number | null>(readBest);
  const timers = useRef<number[]>([]);
  const outAt = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    timers.current.forEach(id => window.clearTimeout(id));
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  // A hidden tab slows its timers down, so a start in progress is called off
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && (phase === 'lights' || phase === 'out')) {
        clearTimers();
        setLit(0);
        setPhase('idle');
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [phase, clearTimers]);

  const start = () => {
    clearTimers();
    outAt.current = null;
    setLit(0);
    setPhase('lights');
    for (let i = 1; i <= LIGHTS; i++) {
      timers.current.push(window.setTimeout(() => setLit(i), i * LIGHT_STEP_MS));
    }
    timers.current.push(window.setTimeout(() => {
      outAt.current = performance.now();
      setLit(0);
      setPhase('out');
      // Count from the frame that shows the lights out, as closely as the browser allows
      requestAnimationFrame(() => { outAt.current = performance.now(); });
    }, LIGHTS * LIGHT_STEP_MS + randomHold()));
  };

  const press = (at: number) => {
    if (phase === 'idle' || phase === 'result' || phase === 'jump') {
      start();
      return;
    }
    if (phase === 'lights') {
      clearTimers();
      setLit(0);
      setPhase('jump');
      return;
    }
    const ms = reactionMs(outAt.current ?? at, at);
    const previousBest = best;
    if (previousBest === null || ms < previousBest) {
      setBest(ms);
      saveBest(ms);
    }
    setResult({ ms, previousBest, at: new Date() });
    setPhase('result');
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    press(eventTime(e));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return;
    e.preventDefault();
    press(eventTime(e));
  };

  const card = useMemo(() => {
    if (!result) return undefined;
    const model = buildReactionCard({
      ms: result.ms, previousBest: result.previousBest, now: result.at, timezone,
      siteUrl: import.meta.env.VITE_SITE_URL as string | undefined,
    });
    return { model, layout: 'N8' as const };
  }, [result, timezone]);

  // The words don't change between "lights on" and "lights out", so they never give the start away
  const status = {
    idle: 'Tap the panel to start. Five red lights come on one by one. When they all go out, tap as fast as you can.',
    lights: 'Wait for lights out…',
    out: 'Wait for lights out…',
    jump: 'Jump start. You went before the lights went out. Tap to try again.',
    result: `Your time: ${result ? formatReaction(result.ms) : ''}. Tap the panel to go again.`,
  }[phase];

  return (
    <section id="lights-out" className="px-[clamp(20px,5vw,64px)] py-[clamp(60px,10vh,120px)]">
      <div className="max-w-6xl mx-auto">
        <SectionLabel text="REACTION TEST" />
        <Title className="text-[clamp(36px,5vw,56px)] font-semibold text-[var(--text-primary)] tracking-[-0.02em] leading-tight mb-4">
          Lights out.
        </Title>
        <p className="text-base text-[var(--text-secondary)] mb-10">
          How fast are you off the line?
        </p>

        <button
          type="button"
          onPointerDown={onPointerDown}
          onKeyDown={onKeyDown}
          aria-describedby="lights-out-status"
          className="w-full select-none touch-manipulation rounded-2xl border border-[var(--border-subtle)] bg-[#0A0A0A] px-6 py-10 md:py-14 flex flex-col items-center gap-8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E10600]"
        >
          <div className="flex gap-[clamp(10px,3vw,28px)]" aria-hidden>
            {Array.from({ length: LIGHTS }, (_, i) => (
              <span
                key={i}
                className={`block w-[clamp(36px,11vw,76px)] aspect-square rounded-full border border-[#2A2A2A] ${
                  i < lit ? 'bg-[#E10600] shadow-[0_0_28px_rgba(225,6,0,0.75)]' : 'bg-[#1A1A1A]'
                }`}
              />
            ))}
          </div>

          <div className="min-h-[88px] flex flex-col items-center justify-center text-center">
            {phase === 'result' && result ? (
              <>
                <span className="text-[clamp(44px,8vw,72px)] font-light tracking-[-0.03em] text-white tabular-nums leading-none">
                  {formatReaction(result.ms)}
                </span>
                <span className="mt-3 text-sm text-[#BDBDBD]">
                  {result.previousBest === null || result.ms < result.previousBest
                    ? (result.previousBest === null ? 'Your best so far' : 'New personal best')
                    : `Personal best ${formatReaction(result.previousBest)}`}
                </span>
              </>
            ) : phase === 'jump' ? (
              <span className="text-2xl font-semibold text-[#E10600]">Jump start</span>
            ) : phase === 'idle' ? (
              <span className="text-sm font-medium tracking-[0.2em] text-[#BDBDBD] uppercase">Tap to start</span>
            ) : null}
          </div>
        </button>

        <p id="lights-out-status" aria-live="polite" className="mt-4 text-sm text-[var(--text-secondary)] min-h-10">
          {status}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          {phase === 'result' && card && (
            <ShareButton label="Share my time" type="reaction" card={card} />
          )}
          {best !== null && phase !== 'result' && (
            <span className="text-sm text-[var(--text-secondary)]">Your best: {formatReaction(best)}</span>
          )}
        </div>

        <p className="mt-6 text-xs text-[var(--text-secondary)]">
          Just for fun. Your screen, device and browser add their own delay, so this isn't an official measure. Your best time stays on this device only.
        </p>
      </div>
    </section>
  );
}
