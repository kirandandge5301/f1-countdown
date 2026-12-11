import { useEffect, useState } from 'react';
import { useTimezone } from '@/context/TimezoneContext';
import { useData } from '@/context/DataContext';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';
import { REVEAL_TRIGGER, revealOrder } from '@/lib/motion';
import CountdownDisplay from '@/components/CountdownDisplay';
import SessionCard from '@/components/SessionCard';
import RaceInsight from '@/components/RaceInsight';
import CalendarErrorCard from '@/components/CalendarErrorCard';
import StaleCalendarNotice from '@/components/StaleCalendarNotice';
import { getSessionDisplayName } from '@/services/openf1';
import type { Session } from '@/services/openf1';
import { CIRCUIT_INFO } from '@/data/circuitInfo';
import { activeWeek } from '@/features/playlist/content';
import { useSiteNow } from '@/features/playlist/useSiteNow';
import ShareButton from '@/features/share/ShareButton';
import { useQualifying } from '@/features/share/useQualifying';

export default function NextRaceSection() {
  const { timezoneLabel } = useTimezone();
  const {
    nextRace,
    heroState,
    totalRounds,
    content,
    calendarError,
    calendarStaleSince,
    calendarLoading,
    refreshCalendar,
    loading: initialLoading
  } = useData();
  const now = useSiteNow();
  const qualifying = useQualifying();
  const loading = initialLoading || calendarLoading;
  // The insight cards and the session cards each reveal when they come on screen
  const [insightsRef, insightsVisible] = useIntersectionObserver<HTMLDivElement>(REVEAL_TRIGGER);
  const [sessionsRef, sessionsVisible] = useIntersectionObserver<HTMLDivElement>(REVEAL_TRIGGER);

  // The hero's entrance (title, tagline, "to lights out", next session, in turn) plays on the
  // first load only: not again after a retry or a switch to LIVE. It takes under 600ms.
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    if (entered || loading) return;
    const id = setTimeout(() => setEntered(true), 1000);
    return () => clearTimeout(id);
  }, [entered, loading]);

  const race = nextRace?.race;
  const nextSession = nextRace?.nextSession;
  const liveSession = nextRace?.liveSession;
  const allSessions = nextRace?.allSessions || [];
  const nextSessionTime = nextSession ? new Date(nextSession.date_start) : null;
  // The hero counts to lights out (the race start), like the share cards; the next session is shown below
  const raceSession = allSessions.find(s => s.session_name === 'Race');
  const raceTime = raceSession ? new Date(raceSession.date_start) : null;
  const toLightsOut = !!raceTime && raceTime.getTime() > now.getTime();
  const heroTime = toLightsOut ? raceTime : nextSessionTime;
  const showNextSession = toLightsOut && !!nextSession && nextSession.session_name !== 'Race';

  // Times taken from Jolpica's schedule because OpenF1 has no sessions for this weekend yet
  const isProvisional = heroState?.kind === 'race' && heroState.provisional;
  // With no time at all, show the race day (meeting.date_end is the race day then)
  const provisionalDate = isProvisional && race
    ? new Date(race.meeting.date_end).toLocaleDateString(undefined, {
        timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric'
      })
    : null;
  const provisionalLabel = toLightsOut || nextSession?.session_name === 'Race'
    ? 'Race start · times confirmed closer to the date'
    : nextSession ? `${getSessionDisplayName(nextSession)} · times confirmed closer to the date` : '';

  const circuitInfo = race ? CIRCUIT_INFO[race.meeting.meeting_name] : null;

  // The red glow behind the countdown: a soft gradient (no blur) that slowly breathes
  const glow = (
    <span
      aria-hidden="true"
      className="motion-breathe absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] -z-10 pointer-events-none"
      style={{ background: 'var(--next-race-glow)' }}
    />
  );

  return (
    <section
      id="next-race"
      data-hero-entrance={!entered || undefined}
      className="relative min-h-screen flex flex-col justify-center px-[clamp(20px,5vw,64px)] py-[clamp(60px,10vh,120px)] overflow-hidden"
    >
      {/* Subtle grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(to right, var(--hero-grid-lines) 1px, transparent 1px), linear-gradient(to bottom, var(--hero-grid-lines) 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto w-full">
        {/* The calendar below could not be refreshed: say so, and how old it is */}
        {calendarStaleSince && !calendarError && !loading && (
          <div className="mb-6 flex justify-center md:justify-start">
            <StaleCalendarNotice since={calendarStaleSince} onRetry={() => refreshCalendar()} />
          </div>
        )}
        {loading ? (
          <div className="animate-pulse space-y-8 text-center">
            <div className="h-12 w-64 mx-auto bg-[var(--bg-surface)] rounded-xl" />
            <div className="h-32 bg-[var(--bg-surface)] rounded-2xl" />
          </div>
        ) : calendarError ? (
          <div className="py-20">
            <CalendarErrorCard message={calendarError} onRetry={() => refreshCalendar()} />
          </div>
        ) : heroState?.kind === 'complete' ? (
          <div className="text-center py-20">
            <div className="flex items-center justify-center gap-2 mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
              <span className="text-[11px] font-medium tracking-[0.2em] text-[#E10600] uppercase">
                OFF-SEASON
              </span>
            </div>
            <h1
              className="hero-enter text-[clamp(28px,6vw,48px)] font-semibold text-[var(--text-primary)] tracking-[-0.02em] leading-tight"
              style={revealOrder(0)}
            >
              {heroState.completedYear} season complete · {heroState.nextYear} calendar coming soon
            </h1>
          </div>
        ) : race ? (
          <>
            {/* Top label */}
            <div className="flex items-center justify-between mb-6 md:mb-8">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
                <span className="text-[11px] font-medium tracking-[0.2em] text-[#E10600] uppercase">
                  {liveSession ? 'RACE WEEKEND' : 'NEXT RACE WEEKEND'}
                </span>
              </div>
              <span className="font-mono text-xs text-[var(--text-tertiary)]">
                ROUND {String(race.round).padStart(2, '0')}{totalRounds ? ` / ${totalRounds}` : ''}
              </span>
            </div>

            {/* Race Name - Smaller on mobile, with a short red rule under it */}
            <h1
              className="hero-enter hero-title-rule text-[clamp(28px,8vw,52px)] font-semibold text-[var(--text-primary)] tracking-[-0.02em] leading-tight mb-3 md:mb-4 text-center md:text-left"
              style={revealOrder(0)}
            >
              {race.meeting.meeting_name}
            </h1>

            <p
              className="hero-enter text-[17px] md:text-xl font-medium text-[var(--text-secondary)] mb-10 md:mb-12 text-center md:text-left"
              style={revealOrder(1)}
            >
              {activeWeek(content, now)?.tagline ?? 'The roar is coming.'}
            </p>

            {/* Countdown - Smaller & Better Balanced */}
            {liveSession ? (
              // A session is under way right now: say so instead of counting down to zero
              <div className="mb-12 md:mb-16 flex flex-col items-center text-center">
                <div className="flex items-center gap-2 mb-4">
                  <span className="w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
                  <span className="text-[11px] font-medium tracking-[0.2em] text-[#E10600] uppercase">
                    LIVE NOW
                  </span>
                </div>
                <p className="relative text-[clamp(36px,8vw,72px)] font-semibold tracking-[-0.03em] leading-none text-[var(--text-primary)]">
                  {glow}
                  {getSessionDisplayName(liveSession)}
                </p>
                {nextSession && (
                  <p className="hero-enter mt-6 text-sm text-[var(--text-secondary)]" style={revealOrder(3)}>
                    Next: {getSessionDisplayName(nextSession)} in{' '}
                    <CountdownDisplay targetTime={nextSessionTime} size="mini" />
                  </p>
                )}
              </div>
            ) : isProvisional && !nextSessionTime ? (
              // Jolpica has a date but no start time yet: no countdown, never an invented time
              <p className="mb-12 md:mb-16 text-center text-sm text-[var(--text-secondary)]">
                {provisionalDate} · times confirmed closer to the date
              </p>
            ) : (
              <div className="mb-12 md:mb-16 flex flex-col items-center">
                {/* The numbers show at once, with no entrance */}
                <div className="relative">
                  {glow}
                  <CountdownDisplay targetTime={heroTime} size="hero" />
                </div>
                {toLightsOut && (
                  <p
                    className="hero-enter mt-4 text-[11px] font-medium tracking-[0.2em] text-[var(--text-secondary)] uppercase"
                    style={revealOrder(2)}
                  >
                    to lights out
                  </p>
                )}
                {showNextSession && !isProvisional && (
                  <p className="hero-enter mt-3 text-sm text-[var(--text-secondary)]" style={revealOrder(3)}>
                    Next: {getSessionDisplayName(nextSession!)} in{' '}
                    <CountdownDisplay targetTime={nextSessionTime} size="mini" />
                  </p>
                )}
                {isProvisional && (
                  <p className="hero-enter mt-6 text-sm text-[var(--text-secondary)]" style={revealOrder(3)}>
                    {provisionalLabel}
                  </p>
                )}
              </div>
            )}

            {/* Share cards */}
            {/* After qualifying, that card leads and the countdown card sits beside it */}
            <div className="flex flex-col items-center gap-3 mb-12 md:mb-16">
              <div className="flex flex-wrap justify-center gap-3">
                <ShareButton
                  label="Share to Instagram & X"
                  type={qualifying ? 'qualifying' : 'countdown'}
                  qualifying={qualifying}
                />
                {qualifying && (
                  <ShareButton label="Share the countdown" type="countdown" qualifying={qualifying} variant="secondary" />
                )}
              </div>
              <p className="text-xs text-[var(--text-secondary)] text-center">
                {qualifying ? 'Qualifying and countdown cards' : 'A countdown card'} for your Story or feed, ready in one tap
              </p>
            </div>

            {/* Circuit Info */}
            {circuitInfo && (
              <div className="max-w-3xl mx-auto mb-12 text-center px-4">
                <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
                  {race.meeting.circuit_short_name}
                </h3>
                <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
                  {circuitInfo.fact}
                </p>
              </div>
            )}

            {/* Race Insights */}
            <div ref={insightsRef} className="max-w-4xl mx-auto mb-12 px-2">
              <RaceInsight race={race} isVisible={insightsVisible} />
            </div>

            {/* Session Cards */}
            <div ref={sessionsRef} className="max-w-[800px] mx-auto space-y-3 px-2">
              {allSessions.map((session: Session, i: number) => (
                <SessionCard
                  key={session.session_key || i}
                  sessionLabel={getSessionDisplayName(session)}
                  sessionTime={session.date_start}
                  isActive={(liveSession ?? nextSession)?.session_key === session.session_key}
                  isLive={liveSession?.session_key === session.session_key}
                  hasSprint={race.isSprint}
                  revealed={sessionsVisible}
                  revealOrder={i}
                />
              ))}
            </div>

            <p className="text-center text-sm text-[var(--text-tertiary)] mt-10">
              All times shown in {timezoneLabel}
            </p>
          </>
        ) : (
          <div className="text-center py-20">
            <p className="text-[var(--text-secondary)]">No upcoming races found.</p>
          </div>
        )}
      </div>
    </section>
  );
}
