import { useTimezone } from '@/context/TimezoneContext';
import { useData } from '@/context/DataContext';
import ExpandableRaceCard from '@/components/ExpandableRaceCard';
import CalendarErrorCard from '@/components/CalendarErrorCard';
import StaleCalendarNotice from '@/components/StaleCalendarNotice';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';
import { REVEAL_TRIGGER } from '@/lib/motion';
import type { RaceWeekend, Session } from '@/services/openf1';

export default function ScheduleSection() {
  const { timezone, timezoneLabel } = useTimezone();
  const {
    raceWeekends,
    totalRounds,
    activeSeason,
    seasonStatus,
    calendarError,
    calendarStaleSince,
    calendarLoading,
    refreshCalendar,
    loading: initialLoading
  } = useData();
  const loading = initialLoading || calendarLoading;
  // The cards reveal when the list itself comes on screen
  const [listRef, isVisible] = useIntersectionObserver<HTMLDivElement>(REVEAL_TRIGGER);

  const now = new Date();
  const nextRaceIndex = raceWeekends.findIndex((raceWeekend: RaceWeekend) =>
    raceWeekend.sessions.some((session: Session) => new Date(session.date_start) > now)
  );

  return (
    <section
      id="schedule"
      className="px-[clamp(20px,5vw,64px)] py-[clamp(60px,10vh,120px)]"
    >
      <div className="max-w-6xl mx-auto">
        {/* Section Label */}
        <div className="flex items-center gap-2 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
          <span className="text-[11px] font-medium tracking-[0.2em] text-[#E10600] uppercase">
            FULL SEASON{totalRounds ? ` • ${totalRounds} ROUNDS` : ''}
          </span>
        </div>

        {/* Heading */}
        <h2 className="text-[clamp(32px,4vw,56px)] font-bold text-[var(--text-primary)] tracking-[-0.02em] leading-tight mb-4">
          {activeSeason} Calendar.
        </h2>

        <p className="text-base text-[var(--text-secondary)] max-w-[480px] mb-10">
          Every round of the FIA Formula One World Championship. Times shown in {timezoneLabel}.
        </p>

        {/* The calendar below could not be refreshed: say so, and how old it is */}
        {calendarStaleSince && !calendarError && !loading && (
          <div className="mb-6">
            <StaleCalendarNotice since={calendarStaleSince} onRetry={() => refreshCalendar()} />
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-24 rounded-2xl bg-[var(--bg-surface)] animate-pulse" />
            ))}
          </div>
        ) : calendarError ? (
          <CalendarErrorCard message={calendarError} onRetry={() => refreshCalendar()} />
        ) : raceWeekends.length === 0 && seasonStatus === 'not-published' ? (
          <p className="text-sm text-[var(--text-secondary)]">
            The {activeSeason} calendar hasn't been published yet.
          </p>
        ) : (
          <div ref={listRef} className="space-y-4">
            {raceWeekends.map((race: RaceWeekend, i: number) => {
              const isNext = i === nextRaceIndex;

              return (
                <ExpandableRaceCard
                  key={race.meeting.meeting_key || i}
                  race={race}
                  isNext={isNext}
                  isVisible={isVisible}
                  revealOrder={i}
                  timezone={timezone}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
