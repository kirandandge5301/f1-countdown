import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useCountdown } from '@/hooks/useCountdown';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';
import { revealOrder as revealStyle } from '@/lib/motion';
import { formatTimeInZone, formatShortDateInZone, buildTimezoneLabel } from '@/data/timezones';
import type { RaceWeekend, Session } from '@/services/openf1';

interface ExpandableRaceCardProps {
  race: RaceWeekend;
  isNext: boolean;
  isVisible: boolean;
  /** Place in the list's reveal stagger */
  revealOrder: number;
  timezone: string;
}

export default function ExpandableRaceCard({
  race,
  isNext,
  isVisible,
  revealOrder,
  timezone,
}: ExpandableRaceCardProps) {
  const [expanded, setExpanded] = useState(false);
  // The NEXT badge pulses softly (3 times at most) once it is on screen
  const [badgeRef, badgeSeen] = useIntersectionObserver<HTMLSpanElement>({ threshold: 1 });

  const now = new Date();
  // The Grand Prix itself ("Race"), not the Sprint (also type "Race" in OpenF1)
  const raceSession = race.sessions.find(
    (s: Session) => s.session_name === 'Race' && !s.is_cancelled
  );
  // No confirmed race start: say so, never show another session's time as the race time.
  const raceTime = raceSession ? formatTimeInZone(raceSession.date_start, timezone) : null;
  // The offset depends on the date (daylight saving), so label it for this race's date
  const raceTimeLabel = raceSession
    ? buildTimezoneLabel(timezone, new Date(raceSession.date_start))
    : formatShortDateInZone(race.meeting.date_end, 'UTC'); // race day (UTC) when no start time is known

  const getSessionStatus = (session: Session) => {
    const sessionStart = new Date(session.date_start);
    const sessionEnd = session.date_end ? new Date(session.date_end) : new Date(sessionStart.getTime() + 3 * 60 * 60 * 1000);
    
    if (sessionEnd < now) return 'completed';
    if (sessionStart > now) return 'upcoming';
    return 'live';
  };

  // Session day and time in the selected time zone (the day can differ from UTC)
  const formatSessionTime = (dateStr: string) => formatTimeInZone(dateStr, timezone);
  const formatSessionDate = (dateStr: string) => formatShortDateInZone(dateStr, timezone);

  const SessionRow = ({ session }: { session: Session }) => {
    const status = getSessionStatus(session);
    const { days, hours } = useCountdown(session.date_start);
    
    const statusBadges = {
      upcoming: { bg: 'bg-blue-500/10', text: 'text-blue-600', label: 'Upcoming' },
      live: { bg: 'bg-red-500/10', text: 'text-red-600', label: '🔴 LIVE' },
      completed: { bg: 'bg-green-500/10', text: 'text-green-600', label: '✓ Completed' },
    };

    const badge = statusBadges[status];

    return (
      <div className="py-3 px-4 border-b border-[var(--border-subtle)] last:border-b-0 hover:bg-[var(--bg-surface-hover)] transition-colors">
        <div className="flex items-center justify-between gap-3 flex-col sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-md ${badge.bg} ${badge.text} whitespace-nowrap`}>
              {badge.label}
            </span>
            <span className="font-medium text-[var(--text-primary)] truncate">
              {session.session_name || session.session_type}
            </span>
          </div>

          <div className="flex items-center gap-2 text-sm flex-wrap justify-between sm:justify-end w-full sm:w-auto">
            <span className="text-[var(--text-secondary)] whitespace-nowrap">
              {formatSessionDate(session.date_start)} · {formatSessionTime(session.date_start)}
            </span>
            {status === 'upcoming' && (
              <span className="font-mono text-xs text-[var(--text-tertiary)] whitespace-nowrap">
                {String(days).padStart(2, '0')}d {String(hours).padStart(2, '0')}h
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`reveal rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all overflow-hidden ${
        isNext ? 'ring-1 ring-[#E10600]/30 bg-[rgba(225,6,0,0.03)]' : ''
      }`}
      data-shown={isVisible || undefined}
      style={revealStyle(revealOrder)}
    >
      {/* Header - Always visible */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-6 flex items-start justify-between gap-4 hover:bg-[var(--bg-surface-hover)] transition-colors text-left"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <span className="font-mono text-sm text-[var(--text-tertiary)]">
              ROUND {String(race.round).padStart(2, '0')}
            </span>
            {isNext && (
              <span
                ref={badgeRef}
                className={`text-[10px] font-medium tracking-widest bg-[#E10600] text-white px-3 py-1 rounded-full whitespace-nowrap ${badgeSeen ? 'motion-pulse' : ''}`}
              >
                NEXT
              </span>
            )}
          </div>
          <h3 className="text-lg md:text-xl font-semibold text-[var(--text-primary)] break-words">
            {race.meeting.meeting_name}
          </h3>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {race.meeting.circuit_short_name}
          </p>
        </div>

        <div className="text-right flex-shrink-0">
          <span className="font-mono text-base md:text-lg font-bold text-[var(--text-primary)]">
            {raceTime ?? 'TBC'}
          </span>
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{raceTimeLabel}</p>
          {race.isSprint && (
            <span className="inline-block bg-[#E10600] text-white text-xs font-medium px-2 py-1 rounded mt-2 whitespace-nowrap">
              SPRINT
            </span>
          )}
        </div>

        <ChevronDown
          className={`ml-2 mt-1 transition-transform duration-300 flex-shrink-0 ${
            expanded ? 'rotate-180' : ''
          }`}
          size={20}
        />
      </button>

      {/* Sessions - Expandable */}
      {expanded && (
        <div className="bg-[var(--bg-secondary)] border-t border-[var(--border-subtle)] motion-fade-in">
          <div className="divide-y divide-[var(--border-subtle)]">
            {race.sessions.length === 0 && (
              <p className="py-3 px-4 text-sm text-[var(--text-secondary)]">
                Session times will be confirmed closer to the date.
              </p>
            )}
            {race.sessions.map((session: Session, i: number) => (
              <SessionRow key={session.session_key || i} session={session} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
