import { useTimezone } from '@/context/TimezoneContext';
import { useCountdown } from '@/hooks/useCountdown';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';
import { revealOrder as revealStyle } from '@/lib/motion';

interface SessionCardProps {
  sessionLabel: string;
  sessionTime: string;
  isActive: boolean;
  /** The session is under way right now: badge reads LIVE instead of NEXT */
  isLive?: boolean;
  hasSprint?: boolean;
  /** The list has scrolled into view: the card fades in, after its place in the list */
  revealed: boolean;
  revealOrder?: number;
}

export default function SessionCard({ sessionLabel, sessionTime, isActive, isLive = false, hasSprint, revealed, revealOrder = 0 }: SessionCardProps) {
  const { formatTime, formatDate } = useTimezone();
  const { days, hours, minutes, seconds, isExpired } = useCountdown(sessionTime);
  // The NEXT badge pulses softly (3 times at most) once it is on screen
  const [badgeRef, badgeSeen] = useIntersectionObserver<HTMLSpanElement>({ threshold: 1 });

  const dateStr = formatDate(sessionTime);
  const timeStr = formatTime(sessionTime);

  if (isActive) {
    return (
      <div
  className="reveal bg-[var(--active-card-bg)] text-[var(--active-card-text)] rounded-2xl px-4 md:px-6 py-4 md:py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
        data-shown={revealed || undefined}
        style={revealStyle(revealOrder)}
      >
        <div className="flex items-center gap-3">
          <span
            ref={isLive ? undefined : badgeRef}
            className={`${isLive ? 'bg-[#E10600] text-white' : 'bg-[var(--active-card-text)] text-[var(--active-card-bg)]'} ${!isLive && badgeSeen ? 'motion-pulse' : ''} text-[10px] font-semibold px-2 py-0.5 rounded`}
          >
            {isLive ? 'LIVE' : 'NEXT'}
          </span>
          <span className="font-semibold text-base leading-tight">
  {sessionLabel}
</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-[var(--active-card-muted)]">{dateStr} &middot; {timeStr}</span>
          {!isExpired && (
            <span className="font-mono text-sm tabular-nums">
              {String(days).padStart(2, '0')}d : {String(hours).padStart(2, '0')}h : {String(minutes).padStart(2, '0')}m : {String(seconds).padStart(2, '0')}s
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
  className="reveal bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl px-4 md:px-6 py-4 md:py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-2 transition-colors duration-200 hover:bg-[var(--bg-surface-hover)]"
      data-shown={revealed || undefined}
      style={revealStyle(revealOrder)}
    >
      <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-4">
        <span className="font-semibold text-base text-[var(--text-primary)]">{sessionLabel}</span>
        {hasSprint && sessionLabel === 'Sprint' && (
          <span className="bg-[#E10600] text-white text-[10px] font-medium px-2 py-0.5 rounded">
            SPRINT
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm text-[var(--text-secondary)] break-words">{dateStr} &middot; {timeStr}</span>
        {!isExpired && (
          <span className="font-mono text-sm text-[var(--text-secondary)] tabular-nums hidden sm:inline">
            {String(days).padStart(2, '0')}d : {String(hours).padStart(2, '0')}h : {String(minutes).padStart(2, '0')}m : {String(seconds).padStart(2, '0')}s
          </span>
        )}
      </div>
    </div>
  );
}
