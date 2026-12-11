import { useContext, useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import SectionLabel from '@/components/SectionLabel';
import { useData } from '@/context/DataContext';
import { useTimezone } from '@/context/TimezoneContext';
import ShareButton from '@/features/share/ShareButton';
import { SERVICES, SERVICE_NAMES, type Playlist, type Service, type Track } from './content';
import { embedFor } from './embeds';
import { getPlaylistState, raceNameFor, type NextDrop } from './playlistState';
import { formatLeft, formatMoment, NowContext } from './time';
import { useCalendarInfo, useSiteNow } from './useSiteNow';

const SERVICE_KEY = 'gpcountdown-music';
const CARD = 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:p-6';
const BUTTON =
  'min-h-11 px-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-sm font-medium text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors';

type Links = Playlist['links'];

function savedService(): string | null {
  try {
    return localStorage.getItem(SERVICE_KEY);
  } catch {
    return null;
  }
}

function Follow({ links }: { links: Links }) {
  const available = SERVICES.filter(s => links?.[s]);
  if (available.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {available.map(s => (
        <a key={s} className={BUTTON} href={links![s]} target="_blank" rel="noopener noreferrer">
          Follow on {SERVICE_NAMES[s]}
        </a>
      ))}
    </div>
  );
}

/** Nothing is loaded from a music service until Play is tapped. */
function Player({ links, title }: { links: Links; title: string }) {
  const [saved] = useState(savedService); // read once, so the buttons don't swap places when tapped
  const [playing, setPlaying] = useState<Service | null>(null);
  const available = SERVICES.filter(s => embedFor(s, links?.[s]));
  if (available.length === 0) return null;

  const ordered = [...available].sort((a, b) => Number(b === saved) - Number(a === saved));
  const embed = playing && embedFor(playing, links?.[playing]);

  const play = (s: Service) => {
    setPlaying(s);
    try {
      localStorage.setItem(SERVICE_KEY, s);
    } catch {
      // storage can be blocked (private mode)
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {ordered.map(s => (
          <button key={s} className={BUTTON} aria-pressed={playing === s} onClick={() => play(s)}>
            <Play size={14} aria-hidden /> Play on {SERVICE_NAMES[s]}
          </button>
        ))}
      </div>
      {embed && playing && (
        <iframe
          key={embed.src}
          src={embed.src}
          title={`${title} on ${SERVICE_NAMES[playing]}`}
          height={embed.height}
          allow={embed.allow}
          className="w-full rounded-2xl border-0"
        />
      )}
    </div>
  );
}

function TrackRow({ track, number }: { track: Track; number: number }) {
  const links = SERVICES.filter(s => track.links?.[s]);
  return (
    <li className="py-3 border-b border-[var(--border-subtle)] last:border-0 flex gap-4">
      <span className="font-mono text-sm text-[var(--text-secondary)] tabular-nums pt-0.5">{String(number).padStart(2, '0')}</span>
      <div className="min-w-0">
        <p className="text-base text-[var(--text-primary)] break-words">
          {track.title} <span className="text-[var(--text-secondary)]">· {track.artist}</span>
        </p>
        {track.note && <p className="text-sm text-[var(--text-secondary)] break-words">{track.note}</p>}
        {links.length > 0 && (
          <p className="flex flex-wrap gap-x-4">
            {links.map(s => (
              <a key={s} href={track.links![s]} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                Open in {SERVICE_NAMES[s]}
              </a>
            ))}
          </p>
        )}
      </div>
    </li>
  );
}

/**
 * A long list as columns of five that run sideways (swipe on a phone), so the page doesn't grow tall.
 * A track with links opens in the first service it has.
 */
function TrackGrid({ tracks, label }: { tracks: Track[]; label?: string }) {
  return (
    <ol
      aria-label={label}
      className="grid grid-flow-col grid-rows-5 auto-cols-[minmax(220px,1fr)] gap-x-6 overflow-x-auto snap-x snap-mandatory pb-2 -mx-1 px-1"
    >
      {tracks.map((t, i) => {
        const service = SERVICES.find(s => t.links?.[s]);
        const title = service
          ? <a href={t.links![service]} target="_blank" rel="noopener noreferrer" className="hover:underline underline-offset-4">{t.title}</a>
          : t.title;
        return (
          <li key={i} className="snap-start flex gap-3 py-2.5 min-w-0 border-b border-[var(--border-subtle)]">
            <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums pt-1">{String(i + 1).padStart(2, '0')}</span>
            <div className="min-w-0" title={`${t.title} · ${t.artist}`}>
              <p className="text-sm text-[var(--text-primary)] truncate">{title}</p>
              <p className="text-xs text-[var(--text-secondary)] truncate">{t.artist}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "90d 04h 12m 33s" */
function formatTicking(leftMs: number): string {
  const s = Math.max(0, Math.floor(leftMs / 1000));
  return `${Math.floor(s / 86400)}d ${pad(Math.floor(s / 3600) % 24)}h ${pad(Math.floor(s / 60) % 60)}m ${pad(s % 60)}s`;
}

/** What comes next, counting down by the second (Studio's pretend time stands still). */
function NextUp({ next, season, timezone, message }: { next: NextDrop; season: number; timezone: string; message?: string }) {
  const pretend = useContext(NowContext);
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (pretend) return;
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [pretend]);
  const now = pretend ? pretend.getTime() : tick;
  const what = next.isRace ? `${next.name.replace(/ Grand Prix$/, '')} race week` : next.name;

  return (
    <div className={`${CARD} space-y-2`}>
      <p className="text-[11px] font-medium tracking-[0.2em] text-[#E10600] uppercase">Next up</p>
      {/* Kiran's words for the wait, from race-weeks.json */}
      {message && (
        <p className="pt-1 pb-3 text-[clamp(20px,2.4vw,26px)] font-medium leading-snug tracking-[-0.01em] text-[var(--text-primary)] max-w-2xl">
          {message}
        </p>
      )}
      <p className="text-xl font-medium text-[var(--text-primary)]">{what}</p>
      {next.opener && <p className="text-sm text-[var(--text-secondary)]">The {season} season opens here.</p>}
      <p className="pt-2 text-[clamp(28px,4vw,40px)] font-semibold text-[var(--text-primary)] tabular-nums tracking-[-0.02em]" aria-live="off">
        {formatTicking(next.at - now)}
      </p>
      <p className="text-sm text-[var(--text-secondary)]">Next playlist drops {formatMoment(next.at, timezone)}</p>
    </div>
  );
}

function Cover({ playlist }: { playlist: Playlist }) {
  const [broken, setBroken] = useState(false);
  if (!playlist.cover || broken) return null;
  return (
    <img
      src={`${import.meta.env.BASE_URL}${playlist.cover}`}
      alt={`Cover of ${playlist.title}`}
      loading="lazy"
      onError={() => setBroken(true)}
      className="w-full max-w-[280px] aspect-square object-cover rounded-2xl"
    />
  );
}

export default function PlaylistSection() {
  const { content, loading } = useData();
  const { timezone } = useTimezone();
  const inStudio = useContext(NowContext) !== null;
  const now = useSiteNow();
  const cal = useCalendarInfo();
  const sectionRef = useRef<HTMLElement>(null);
  const visible = !!content && !loading;

  // Shared links end in #playlist, but the section appears only after the data has loaded
  useEffect(() => {
    if (visible && window.location.hash === '#playlist') sectionRef.current?.scrollIntoView();
  }, [visible]);

  if (!content || loading) return null;

  const state = getPlaylistState(content, cal, now);
  const playlist = 'playlist' in state ? state.playlist : null;
  const name = 'week' in state ? raceNameFor(state.week, cal) : state.kind === 'soon' ? state.raceName : null;
  const left = (at: number) => formatLeft(at - now.getTime());

  // Off weeks say so; the off-season is the off week whose next race opens a season
  const offWeek = 'week' in state && state.week.kind === 'off';
  const upNext = state.kind === 'dropped' || state.kind === 'waiting' ? state.next : null;
  const offSeason = (offWeek || state.kind === 'waiting') && !!upNext?.opener;

  const heading = (
    <>
      <SectionLabel text={name ?? (offSeason ? 'Off-season' : 'Playlist')} />
      <h2 className="text-[clamp(36px,5vw,56px)] font-semibold text-[var(--text-primary)] tracking-[-0.02em] leading-tight mb-4">
        {offSeason ? 'Off-season playlist.' : offWeek ? 'Off-week playlist.' : 'Race-week playlist.'}
      </h2>
      {playlist && <p className="text-base text-[var(--text-secondary)] mb-10">{playlist.title}</p>}
    </>
  );

  const next = (at: number, isDrop: boolean, trackNumber: number) => (
    <p className="text-sm text-[var(--text-secondary)]">
      {isDrop ? 'Full playlist drops' : `Track ${trackNumber} drops`} in{' '}
      <span className="text-[var(--text-primary)] tabular-nums">{left(at)}</span> · {formatMoment(at, timezone)}
    </p>
  );

  return (
    <section ref={sectionRef} id="playlist" className="px-[clamp(20px,5vw,64px)] py-[clamp(60px,10vh,120px)] scroll-mt-20">
      <div className="max-w-6xl mx-auto">
        {heading}

        {state.kind === 'soon' && (
          <p className="text-base text-[var(--text-primary)]">This week's playlist is coming soon.</p>
        )}

        {state.kind === 'upcoming' && (
          <div className="space-y-6">
            <Cover playlist={state.playlist} />
            {next(state.nextAt, state.nextIsDrop, 1)}
            <Follow links={state.playlist.links} />
          </div>
        )}

        {state.kind === 'daily' && (
          <div className={state.playlist.cover ? 'grid md:grid-cols-[280px_minmax(0,1fr)] gap-8' : 'space-y-8'}>
            {state.playlist.cover && <div><Cover playlist={state.playlist} /></div>}
            <div className="space-y-6 min-w-0">
              <div className={`${CARD} space-y-4`}>
                <p className="text-[11px] font-medium tracking-[0.2em] text-[#E10600] uppercase">
                  {state.latestIsToday ? "Today's track" : 'Latest track'} · Day {state.day} of {state.days}
                </p>
                <ol><TrackRow track={state.latest} number={state.revealed.length} /></ol>
                <Player key={state.latest.revealAt} links={state.latest.links} title={state.latest.title} />
              </div>
              {next(state.nextAt, state.nextIsDrop, state.revealed.length + 1)}
              {state.revealed.length > 1 && (
                <TrackGrid label="Earlier tracks" tracks={state.revealed.slice(0, -1)} />
              )}
              <Follow links={state.playlist.links} />
            </div>
          </div>
        )}

        {state.kind === 'dropped' && (
          <div className={state.playlist.cover ? 'grid md:grid-cols-[280px_minmax(0,1fr)] gap-8' : 'space-y-8'}>
            <div className="space-y-4">
              <Cover playlist={state.playlist} />
              {/* Studio never shares anything */}
              {!inStudio && (
                <div className="space-y-2">
                  <ShareButton label="Share to Instagram & X" type="playlist" />
                  <p className="text-xs text-[var(--text-secondary)]">A playlist card for your Story or feed</p>
                </div>
              )}
            </div>
            <div className="space-y-6 min-w-0">
              <p className="text-xl font-medium text-[var(--text-primary)]">
                Out now{state.playlist.tracks.length > 0 &&
                  ` · ${state.playlist.tracks.length} ${state.playlist.tracks.length === 1 ? 'track' : 'tracks'}`}
              </p>
              <Player key={state.week.id} links={state.playlist.links} title={state.playlist.title} />
              <Follow links={state.playlist.links} />
              <TrackGrid tracks={state.playlist.tracks} />
              {state.next && <NextUp next={state.next} season={cal.season} timezone={timezone} message={state.week.offWeekMessage} />}
            </div>
          </div>
        )}

        {state.kind === 'waiting' && (
          <div className="space-y-8">
            {state.message && <p className="text-lg text-[var(--text-primary)] max-w-2xl">{state.message}</p>}
            {state.next && <div className="max-w-xl"><NextUp next={state.next} season={cal.season} timezone={timezone} /></div>}
            {state.seasonOver && (
              <p className="text-sm text-[var(--text-secondary)]">Next playlist: when the {state.seasonOver} season starts.</p>
            )}
            {state.last && (
              <div className={`${CARD} space-y-4`}>
                <p className="text-[11px] font-medium tracking-[0.2em] text-[var(--text-secondary)] uppercase">Last playlist</p>
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="sm:max-w-[160px]"><Cover playlist={state.last.playlist} /></div>
                  <div className="space-y-4 min-w-0">
                    <p className="text-lg font-medium text-[var(--text-primary)]">{state.last.playlist.title}</p>
                    <Player key={state.last.week.id} links={state.last.playlist.links} title={state.last.playlist.title} />
                    <Follow links={state.last.playlist.links} />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
