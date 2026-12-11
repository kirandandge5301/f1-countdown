import { useState, type CSSProperties, type ReactNode } from 'react';
import { useData } from '@/context/DataContext';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';
import { REVEAL_TRIGGER, revealOrder } from '@/lib/motion';

type Tab = 'drivers' | 'constructors';

const POSITION_COLORS: Record<number, string> = {
  1: 'var(--rank-1)',
  2: 'var(--rank-2)',
  3: 'var(--rank-3)'
};

interface StandingCardProps {
  position: number;
  /** Place in the first reveal; null once the cards just crossfade with their tab */
  order: number | null;
  shown: boolean;
  children: ReactNode;
}

/** One card in the standings. P1 to P3 get a faint tint of their medal colour. */
function StandingCard({ position, order, shown, children }: StandingCardProps) {
  const podium = POSITION_COLORS[position];
  const style = {
    ...(order !== null ? revealOrder(order) : {}),
    ...(podium ? { '--podium': podium } : {})
  } as CSSProperties;

  return (
    <div
      className={`bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-6 transition-colors hover:border-[#E10600]/30 ${
        podium ? 'podium' : ''
      } ${order !== null ? 'reveal' : ''}`}
      data-shown={(order !== null && shown) || undefined}
      style={style}
    >
      {children}
    </div>
  );
}

export default function StandingsSection() {
  const [activeTab, setActiveTab] = useState<Tab>('drivers');
  // During a switch, the list being left fades out on top while the new one fades in
  const [leavingTab, setLeavingTab] = useState<Tab | null>(null);
  // The cards rise in once, the first time; after a switch the lists only crossfade
  const [switched, setSwitched] = useState(false);
  const [listRef, isVisible] = useIntersectionObserver<HTMLDivElement>(REVEAL_TRIGGER);
  const {
    driverStandings,
    constructorStandings,
    loading,
    standingsLoading,
    standingsError,
    standingsUpdatedAt,
    standingsRound,
    standingsFinalSeason,
    refreshStandings
  } = useData();
  const isLoading = loading || standingsLoading;

  const selectTab = (tab: Tab) => {
    if (tab === activeTab) return;
    setLeavingTab(activeTab);
    setActiveTab(tab);
    setSwitched(true);
  };

  // A card's place in the first reveal; none after a switch
  const order = (i: number) => (switched ? null : i);

  const renderList = (tab: Tab) => (
    <div className="space-y-4">
      {tab === 'drivers'
        ? driverStandings.map((driver, i) => (
                  <StandingCard
                    key={`${driver.driverNumber}-${driver.position}`}
                    position={driver.position}
                    order={order(i)}
                    shown={isVisible}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                        <span
                          className="font-mono text-4xl font-bold tabular-nums w-12 shrink-0"
                          style={{ color: POSITION_COLORS[driver.position] || 'var(--text-primary)' }}
                        >
                          {driver.position}
                        </span>

                        {/* Car number in a team-colour ring (no driver photos) */}
                        <div
                          className="w-14 h-14 shrink-0 rounded-full bg-zinc-800 border-2 flex items-center justify-center font-mono text-lg font-bold text-white tabular-nums"
                          style={{ borderColor: driver.teamColor }}
                        >
                          {driver.driverNumber || `${driver.firstName?.[0] ?? ''}${driver.lastName?.[0] ?? ''}`}
                        </div>

                        <div className="min-w-0">
                          <div className="font-semibold text-[17px] text-[var(--text-primary)]">
                            {driver.firstName} {driver.lastName}
                          </div>
                          <div className="text-sm text-[var(--text-secondary)]">{driver.team}</div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 pl-3">
                        <div className="font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                          {driver.points}
                        </div>
                        <div className="text-xs text-[var(--text-tertiary)]">PTS</div>
                      </div>
                    </div>
                  </StandingCard>
                ))
        : constructorStandings.map((constructor, i) => (
                  <StandingCard
                    key={`${constructor.name}-${constructor.position}`}
                    position={constructor.position}
                    order={order(i)}
                    shown={isVisible}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                        <span
                          className="font-mono text-4xl font-bold tabular-nums w-12 shrink-0"
                          style={{ color: POSITION_COLORS[constructor.position] || 'var(--text-primary)' }}
                        >
                          {constructor.position}
                        </span>

                        <div>
                          <div className="font-semibold text-[17px] text-[var(--text-primary)]">
                            {constructor.name}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0 pl-3">
                        <div className="font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                          {constructor.points}
                        </div>
                        <div className="text-xs text-[var(--text-tertiary)]">PTS</div>
                      </div>
                    </div>
                  </StandingCard>
                ))}
    </div>
  );

  return (
    <section
      id="standings"
      className="px-[clamp(20px,5vw,64px)] py-[clamp(60px,10vh,120px)]"
    >
      <div className="max-w-6xl mx-auto">
        {/* Section Label */}
        <div className="flex items-center gap-2 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
          <span className="text-[11px] font-medium tracking-[0.2em] text-[#E10600] uppercase">
            STANDINGS
          </span>
        </div>

        {/* Heading */}
        <h2 className="text-[clamp(32px,5vw,52px)] font-semibold text-[var(--text-primary)] tracking-[-0.02em] leading-tight mb-8">
          Championship Standings.
        </h2>

        {/* Tab Control - Better on mobile */}
        <div className="inline-flex w-full sm:w-auto gap-1 bg-[var(--bg-surface)] rounded-xl p-1 mb-8">
          <button
            onClick={() => selectTab('drivers')}
            className={`flex-1 sm:flex-none px-6 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'drivers'
                ? 'bg-[#E10600] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Drivers
          </button>
          <button
            onClick={() => selectTab('constructors')}
            className={`flex-1 sm:flex-none px-6 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === 'constructors'
                ? 'bg-[#E10600] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Constructors
          </button>
        </div>

        {/* Last updated */}
        {!isLoading && !standingsError && standingsUpdatedAt && (
          <p className="-mt-4 mb-6 text-xs text-[var(--text-tertiary)]">
            {standingsFinalSeason ? `Final ${standingsFinalSeason} standings · ` : ''}
            Last updated{' '}
            {standingsUpdatedAt.toLocaleString(undefined, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
            {standingsRound && !standingsFinalSeason ? ` · After Round ${standingsRound}` : ''}
          </p>
        )}

        {isLoading ? (
          <div className="space-y-4 py-8">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-20 rounded-2xl bg-[var(--bg-surface)] animate-pulse" />
            ))}
          </div>
        ) : standingsError ? (
          <div
            role="alert"
            className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-8 text-center"
          >
            <div className="flex items-center justify-center gap-2 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E10600]" />
              <span className="font-semibold text-[17px] text-[var(--text-primary)]">
                {standingsError}
              </span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] mb-6">
              The standings service didn't respond. Please try again in a moment.
            </p>
            <button
              onClick={() => refreshStandings()}
              className="px-6 py-3 rounded-lg text-sm font-medium bg-[#E10600] text-white transition-all duration-200 hover:opacity-90"
            >
              Retry
            </button>
          </div>
        ) : (
          <div ref={listRef} className={`relative ${leavingTab ? 'overflow-hidden' : ''}`}>
            {/* Crossfade: the list being left fades out on top of the new one, then goes */}
            {leavingTab && (
              <div
                key={leavingTab}
                className="motion-fade-out absolute inset-x-0 top-0"
                aria-hidden="true"
                inert
                onAnimationEnd={e => {
                  if (e.target === e.currentTarget) setLeavingTab(null);
                }}
              >
                {renderList(leavingTab)}
              </div>
            )}
            <div key={activeTab} className={switched ? 'motion-fade-in' : undefined}>
              {renderList(activeTab)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
