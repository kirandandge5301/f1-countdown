import { createHash, createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_PREFS, type Prefs } from '@/features/notifications/alerts';
import { parseContent, type Content } from '@/features/playlist/content';
import type { Meeting, RaceWeekend, SeasonCalendar, Session } from '@/services/openf1';
import type { QualifyingRow } from '@/services/qualifying';
import { clockAction, plan, resultAlert, type ClockDeps } from '../server/clockActions.js';
import { inQuietHours, nextLocalHour, playlistSendTime, zonedTime } from '../server/localTime.js';
import { nextRaceJson } from '../server/nextRace.js';
import type { Device, Notice } from '../server/push.js';
import { verifySignature } from '../server/qstash.js';
import { parseResults, type ResultRow } from '../server/results.js';
import { reminders, resultWatches } from '../server/schedule.js';
import { putSubscriber, subscriberId, type Subscriber } from '../server/store.js';
import { fakeRedis } from './fakeRedis';

const at = (iso: string) => Date.parse(iso);

function session(name: string, type: string, start: string, hours: number, cancelled = false): Session {
  return {
    session_key: 1, session_type: type, session_name: name, date_start: start,
    date_end: new Date(at(start) + hours * 3600_000).toISOString(), meeting_key: 1, circuit_key: 0, circuit_short_name: '',
    country_key: 0, country_code: '', country_name: '', location: '', gmt_offset: '', year: 2027, is_cancelled: cancelled,
  };
}

function weekend(round: number, name: string, sessions: Session[], provisional = false): RaceWeekend {
  const meeting = {
    meeting_key: round, meeting_name: name, meeting_official_name: name, location: 'Sakhir', country_name: 'Bahrain',
    date_start: sessions[0].date_start, date_end: sessions[sessions.length - 1].date_end, year: 2027, is_cancelled: false,
  } as Meeting;
  return { round, meeting, sessions, isSprint: sessions.some(s => s.session_name.includes('Sprint')), provisional };
}

// A made-up 2027 season: a normal weekend, a weekend with only provisional times, a sprint weekend
const bahrain = weekend(1, 'Bahrain Grand Prix', [
  session('Practice 1', 'Practice', '2027-03-12T11:30:00Z', 1),
  session('Practice 2', 'Practice', '2027-03-12T15:00:00Z', 1),
  session('Practice 3', 'Practice', '2027-03-13T12:30:00Z', 1),
  session('Qualifying', 'Qualifying', '2027-03-13T16:00:00Z', 1),
  session('Race', 'Race', '2027-03-14T15:00:00Z', 2),
]);
const saudi = weekend(2, 'Saudi Arabian Grand Prix', [session('Race', 'Race', '2027-03-21T17:00:00Z', 2)], true);
const china = weekend(3, 'Chinese Grand Prix', [
  session('Practice 1', 'Practice', '2027-03-26T03:30:00Z', 1),
  session('Sprint Qualifying', 'Qualifying', '2027-03-26T07:30:00Z', 1),
  session('Sprint', 'Race', '2027-03-27T03:00:00Z', 1, true),
  session('Qualifying', 'Qualifying', '2027-03-27T07:00:00Z', 1),
  session('Race', 'Race', '2027-03-28T07:00:00Z', 2),
]);
const calendar: SeasonCalendar = { year: 2027, weekends: [bahrain, saudi, china], totalRounds: 3, status: 'live', source: 'jolpica' };

describe('which alerts a calendar calls for', () => {
  it('reminds 15 minutes before each session, and 1 hour before the race', () => {
    const list = reminders(calendar, 2027).filter(r => r.round === 1);
    expect(list.map(r => [r.key, r.alert, new Date(r.at).toISOString()])).toEqual([
      ['2027-r1-practice-1-15', 'practice', '2027-03-12T11:15:00.000Z'],
      ['2027-r1-practice-2-15', 'practice', '2027-03-12T14:45:00.000Z'],
      ['2027-r1-practice-3-15', 'practice', '2027-03-13T12:15:00.000Z'],
      ['2027-r1-qualifying-15', 'qualifying', '2027-03-13T15:45:00.000Z'],
      ['2027-r1-race-60', 'race60', '2027-03-14T14:00:00.000Z'],
      ['2027-r1-race-15', 'race15', '2027-03-14T14:45:00.000Z'],
    ]);
  });

  it('skips cancelled sessions, weekends without OpenF1 times, and calendars Jolpica has not published', () => {
    const all = reminders(calendar, 2027);
    expect(all.some(r => r.round === 2)).toBe(false); // provisional
    expect(all.filter(r => r.round === 3).map(r => [r.session, r.alert])).toEqual([
      ['Practice 1', 'practice'], ['Sprint Qualifying', 'sprint'], ['Qualifying', 'qualifying'], ['Race', 'race60'], ['Race', 'race15'],
    ]); // the cancelled Sprint is not there
    expect(reminders({ ...calendar, source: 'openf1' }, 2027)).toEqual([]);
  });

  it('watches for the results after each session ends', () => {
    const [fastest, result] = resultWatches(calendar, 2027).filter(w => w.round === 1);
    expect(fastest).toMatchObject({ type: 'fastest', key: '2027-r1-fastest', from: at('2027-03-13T17:10:00Z'), until: at('2027-03-14T15:00:00Z') });
    expect(result).toMatchObject({ type: 'result', key: '2027-r1-result', from: at('2027-03-14T17:10:00Z'), until: at('2027-03-15T17:10:00Z') });
  });
});

describe("the fan's own time", () => {
  it('knows night from day in any time zone', () => {
    const t = at('2027-03-13T17:10:00Z');
    expect(inQuietHours(t, 'Asia/Kolkata')).toBe(true); // 22:40
    expect(inQuietHours(t, 'Europe/London')).toBe(false); // 17:10
    expect(inQuietHours(t, 'America/Los_Angeles')).toBe(false); // 09:10
    expect(new Date(nextLocalHour(t, 'Asia/Kolkata', 8)).toISOString()).toBe('2027-03-14T02:30:00.000Z');
    expect(new Date(zonedTime(2027, 3, 28, 9, 'Europe/London')).toISOString()).toBe('2027-03-28T08:00:00.000Z'); // summer time
  });

  it('sends the playlist alert at 9:00 local, or when the playlist drops if that is later', () => {
    const dropAt = '2027-03-12T05:00:00+05:30'; // Friday 05:00 in India = Thursday 23:30 UTC
    expect(new Date(playlistSendTime(dropAt, 'Asia/Kolkata')).toISOString()).toBe('2027-03-12T03:30:00.000Z'); // 09:00 IST
    expect(new Date(playlistSendTime(dropAt, 'America/Los_Angeles')).toISOString()).toBe('2027-03-12T17:00:00.000Z'); // 09:00 PST
    expect(new Date(playlistSendTime(dropAt, 'Pacific/Auckland')).toISOString()).toBe('2027-03-11T23:30:00.000Z'); // the drop, 12:30 NZ
    // A late-night drop waits for 9:00 the next morning
    expect(new Date(playlistSendTime('2027-03-12T23:00:00+05:30', 'Asia/Kolkata')).toISOString()).toBe('2027-03-13T03:30:00.000Z');
  });
});

describe('the alarm clock signature', () => {
  const url = 'https://gpcountdown.com/api/push';
  const body = '{"action":"plan"}';
  const now = at('2027-03-12T00:00:00Z');
  const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const sign = (claims: Record<string, unknown>, key: string, payload = body) => {
    const head = b64({ alg: 'HS256', typ: 'JWT' });
    const c = b64({ iss: 'Upstash', sub: url, exp: now / 1000 + 300, nbf: now / 1000, iat: now / 1000, jti: 'j', body: createHash('sha256').update(payload).digest('base64url'), ...claims });
    return `${head}.${c}.${createHmac('sha256', key).update(`${head}.${c}`).digest('base64url')}`;
  };

  it('accepts QStash calls signed with the current or next key', () => {
    expect(verifySignature(sign({}, 'current'), body, url, ['current', 'next'], now)).toBe(true);
    expect(verifySignature(sign({}, 'next'), body, url, ['current', 'next'], now)).toBe(true);
  });

  it('refuses anything else', () => {
    expect(verifySignature(null, body, url, ['current'], now)).toBe(false);
    expect(verifySignature(sign({}, 'someone-else'), body, url, ['current'], now)).toBe(false);
    expect(verifySignature(sign({}, 'current'), '{"action":"send"}', url, ['current'], now)).toBe(false); // body changed
    expect(verifySignature(sign({ sub: 'https://evil.example/api/push' }, 'current'), body, url, ['current'], now)).toBe(false);
    expect(verifySignature(sign({ iss: 'Someone' }, 'current'), body, url, ['current'], now)).toBe(false);
    expect(verifySignature(sign({}, 'current'), body, url, ['current'], now + 3600_000)).toBe(false); // expired
  });
});

describe('result alerts', () => {
  const url = 'https://gpcountdown.com/';
  const quali: QualifyingRow[] = [
    { position: 2, driverId: 'b', firstName: 'Oscar', lastName: 'Piastri', team: 'McLaren', q3: '1:30.100' },
    { position: 1, driverId: 'a', firstName: 'Lando', lastName: 'Norris', team: 'McLaren', q1: '1:31.0', q2: '1:30.5', q3: '1:29.900' },
  ];

  it('waits until Jolpica has published, then names the fastest driver with their best lap', () => {
    expect(resultAlert('fastest', null, 'Bahrain Grand Prix', url, 'k')).toBeNull();
    expect(resultAlert('fastest', [], 'Bahrain Grand Prix', url, 'k')).toBeNull();
    expect(resultAlert('fastest', quali, 'Bahrain Grand Prix', url, 'k')?.title).toBe('Fastest in qualifying: Lando Norris (McLaren), 1:29.900');
  });

  it('needs the whole podium for a race result', () => {
    const json = { MRData: { RaceTable: { Races: [{ Results: [
      { position: '2', Driver: { givenName: 'Lando', familyName: 'Norris' }, Constructor: { name: 'McLaren' } },
      { position: '1', Driver: { givenName: 'Max', familyName: 'Verstappen' }, Constructor: { name: 'Red Bull' } },
      { position: '3', Driver: { givenName: 'Charles', familyName: 'Leclerc' }, Constructor: { name: 'Ferrari' } },
    ] }] } } };
    const rows = parseResults(json)!;
    expect(rows.map(r => r.name)).toEqual(['Max Verstappen', 'Lando Norris', 'Charles Leclerc']);
    const notice = resultAlert('result', rows, 'Bahrain Grand Prix', url, 'k')!;
    expect([notice.title, notice.body]).toEqual(['Max Verstappen wins the Bahrain GP', 'Lando Norris P2, Charles Leclerc P3']);
    expect(resultAlert('result', rows.slice(0, 2), 'Bahrain Grand Prix', url, 'k')).toBeNull();
    expect(parseResults({ MRData: {} })).toBeNull();
    expect(parseResults({ MRData: { RaceTable: { Races: [] } } })).toEqual([]);
  });
});

// ---- the clock end to end, with stand-ins for the database, QStash, push and the data sources ----

const APPLE = (n: number) => `https://web.push.apple.com/device-${n}`;
function fan(n: number, tz: string, prefs: Partial<Prefs> = {}): Subscriber {
  const endpoint = APPLE(n);
  return {
    id: subscriberId(endpoint), endpoint, keys: { p256dh: `B${'A'.repeat(86)}`, auth: 'q'.repeat(22) },
    prefs: { ...DEFAULT_PREFS, ...prefs }, tz, createdAt: '2026-12-13T00:00:00Z', updatedAt: '2026-12-13T00:00:00Z',
  };
}

const content: Content = parseContent({
  version: 1, defaultOffWeekMessage: 'Waiting.',
  weeks: [{
    id: '2027-r1', kind: 'race', season: 2027, round: 1, startsAt: '2027-03-08T05:00:00+05:30', endsAt: '2027-03-15T05:00:00+05:30',
    playlist: {
      title: 'Bahrain week', dropAt: '2027-03-12T05:00:00+05:30',
      tracks: [8, 9, 10, 11, 12].map(d => ({ title: `Song ${d}`, artist: 'Artist', revealAt: `2027-03-${String(d).padStart(2, '0')}T05:00:00+05:30` })),
    },
  }],
}).content!;

function clock(nowIso: string, over: Partial<ClockDeps> = {}) {
  const redis = fakeRedis();
  const booked: Array<{ at: string; body: Record<string, unknown> }> = [];
  const sent: Array<{ to: string; notice: Notice }> = [];
  let now = at(nowIso);
  const deps: ClockDeps = {
    redis,
    send: async (device: Device, notice: Notice) => {
      sent.push({ to: device.endpoint, notice });
      return device.endpoint.endsWith('gone') ? 'gone' : 'sent';
    },
    book: async (when, body) => {
      booked.push({ at: new Date(when).toISOString(), body });
    },
    now: () => new Date(now),
    loadCalendar: async () => ({ season: 2027, calendar }),
    loadContent: async () => content,
    fetchQualifying: async () => [],
    fetchResults: async () => [],
    siteUrl: 'https://gpcountdown.com',
    ...over,
  };
  const call = async (body: Record<string, unknown>) => (await clockAction(body, deps)).json() as Promise<Record<string, unknown>>;
  return { redis, booked, sent, deps, call, setNow: (iso: string) => { now = at(iso); } };
}

describe('the alarm clock', () => {
  it('books nothing while nobody has alerts on', async () => {
    let loaded = false;
    const c = clock('2027-03-12T00:00:00Z', { loadCalendar: async () => { loaded = true; return { season: 2027, calendar }; } });
    expect(await plan(c.deps)).toMatchObject({ fans: 0, reminders: 0 });
    expect(loaded).toBe(false);
    expect(c.booked).toEqual([]);
  });

  it('books the next 26 hours once, at the exact minutes, plus the playlist at 9:00 per time zone', async () => {
    const c = clock('2027-03-12T00:00:00Z');
    await putSubscriber(c.redis, fan(1, 'Asia/Kolkata'));
    await putSubscriber(c.redis, fan(2, 'America/Los_Angeles', { practice: true, fastest: false, playlist: false }));
    expect(await plan(c.deps)).toMatchObject({ reminders: 2, playlist: 1, calendar: true });
    expect(c.booked.map(b => [b.at, b.body.action, b.body.key ?? b.body.tz])).toEqual([
      ['2027-03-12T11:15:00.000Z', 'send', '2027-r1-practice-1-15'],
      ['2027-03-12T14:45:00.000Z', 'send', '2027-r1-practice-2-15'],
      ['2027-03-12T03:30:00.000Z', 'deliver', 'Asia/Kolkata'], // only the Kolkata fan wants the playlist
    ]);
    await plan(c.deps);
    expect(c.booked).toHaveLength(3); // nothing booked twice
  });

  it('re-checks the session time, then sends each fan the reminder in their own time', async () => {
    const c = clock('2027-03-13T15:45:00Z');
    await putSubscriber(c.redis, fan(1, 'Asia/Kolkata'));
    await putSubscriber(c.redis, fan(2, 'Europe/London', { qualifying: false }));
    const reminder = reminders(calendar, 2027).find(r => r.key === '2027-r1-qualifying-15')!;
    const body = { action: 'send', ...reminder };
    expect(await c.call(body)).toMatchObject({ ok: true, sent: 1 });
    expect(c.sent.map(s => [s.to, s.notice.title, s.notice.body])).toEqual([
      [APPLE(1), 'Qualifying · Bahrain GP starts in 15 min', '21:30 your time'],
    ]);
    expect(await c.call(body)).toMatchObject({ already: true });
    expect(c.sent).toHaveLength(1);
  });

  it('never sends on a guess: no calendar, a moved session, or the wrong moment', async () => {
    const reminder = reminders(calendar, 2027).find(r => r.key === '2027-r1-qualifying-15')!;
    const body = { action: 'send', ...reminder };

    const offline = clock('2027-03-13T15:45:00Z', { loadCalendar: async () => null });
    await putSubscriber(offline.redis, fan(1, 'UTC'));
    expect(await offline.call(body)).toMatchObject({ ok: false, retry: true, skipped: 'calendar not available' });
    // Jolpica didn't answer, so only OpenF1's list came back: not enough to send either
    const openF1Only = clock('2027-03-13T15:45:00Z', { loadCalendar: async () => ({ season: 2027, calendar: { ...calendar, source: 'openf1' } }) });
    await putSubscriber(openF1Only.redis, fan(1, 'UTC'));
    expect(await openF1Only.call(body)).toMatchObject({ retry: true });
    expect((await clockAction(body, openF1Only.deps)).status).toBe(503); // QStash retries a 5xx

    const delayed = structuredClone(calendar);
    delayed.weekends[0].sessions[3].date_start = '2027-03-13T16:30:00Z';
    const moved = clock('2027-03-13T15:45:00Z', { loadCalendar: async () => ({ season: 2027, calendar: delayed }) });
    await putSubscriber(moved.redis, fan(1, 'UTC'));
    expect(await moved.call(body)).toMatchObject({ skipped: 'time changed' });
    expect(moved.booked.map(b => [b.at, b.body.start])).toEqual([['2027-03-13T16:15:00.000Z', '2027-03-13T16:30:00.000Z']]);

    const late = clock('2027-03-13T15:59:00Z');
    await putSubscriber(late.redis, fan(1, 'UTC'));
    expect(await late.call(body)).toMatchObject({ skipped: 'not the right moment' });

    expect([...offline.sent, ...openF1Only.sent, ...moved.sent, ...late.sent]).toEqual([]);
  });

  it('looks for the qualifying result every 10 minutes, then tells awake fans now and sleeping fans at 08:00', async () => {
    let rows: QualifyingRow[] = [];
    const c = clock('2027-03-13T17:10:00Z', { fetchQualifying: async () => rows });
    await putSubscriber(c.redis, fan(1, 'Asia/Kolkata')); // 22:40 there: night
    await putSubscriber(c.redis, fan(2, 'Europe/London')); // 17:10
    await putSubscriber(c.redis, fan(3, 'Europe/Paris', { fastest: false }));
    const watch = resultWatches(calendar, 2027).find(w => w.key === '2027-r1-fastest')!;
    const body = { action: 'check', ...watch, attempt: 1 };

    expect(await c.call(body)).toMatchObject({ published: false });
    expect(c.booked.map(b => [b.at, b.body.attempt])).toEqual([['2027-03-13T17:20:00.000Z', 2]]);

    rows = [{ position: 1, driverId: 'a', firstName: 'Lando', lastName: 'Norris', team: 'McLaren', q3: '1:29.900' }];
    c.setNow('2027-03-13T17:20:00Z');
    expect(await c.call({ ...body, attempt: 2 })).toMatchObject({ sent: 1, laterTimeZones: 1 });
    expect(c.sent.map(s => [s.to, s.notice.title])).toEqual([[APPLE(2), 'Fastest in qualifying: Lando Norris (McLaren), 1:29.900']]);
    expect(c.booked[1]).toEqual({ at: '2027-03-14T02:30:00.000Z', body: { action: 'deliver', kind: 'event', key: '2027-r1-fastest', tz: 'Asia/Kolkata' } });

    c.setNow('2027-03-14T02:30:00Z');
    expect(await c.call(c.booked[1].body)).toMatchObject({ sent: 1 });
    expect(c.sent.map(s => s.to)).toEqual([APPLE(2), APPLE(1)]);
    expect(await c.call(c.booked[1].body)).toMatchObject({ already: true });
  });

  it('sends the race result and forgets devices that are gone', async () => {
    const podium: ResultRow[] = [
      { position: 1, name: 'Max Verstappen', team: 'Red Bull' },
      { position: 2, name: 'Lando Norris', team: 'McLaren' },
      { position: 3, name: 'Charles Leclerc', team: 'Ferrari' },
    ];
    const c = clock('2027-03-14T17:10:00Z', { fetchResults: async () => podium });
    await putSubscriber(c.redis, fan(1, 'Europe/London'));
    const gone = { ...fan(2, 'Europe/London'), endpoint: 'https://web.push.apple.com/gone', id: 'gone' };
    await putSubscriber(c.redis, gone);
    const watch = resultWatches(calendar, 2027).find(w => w.key === '2027-r1-result')!;
    expect(await c.call({ action: 'check', ...watch, attempt: 1 })).toMatchObject({ sent: 1, gone: 1 });
    expect(c.sent[0].notice.title).toBe('Max Verstappen wins the Bahrain GP');
    expect(c.redis.sets.get('subs')?.has('gone')).toBe(false);
  });

  it('re-checks the playlist before its alert, then says how many tracks', async () => {
    const c = clock('2027-03-12T03:30:00Z');
    await putSubscriber(c.redis, fan(1, 'Asia/Kolkata'));
    await putSubscriber(c.redis, fan(2, 'Europe/London'));
    const body = { action: 'deliver', kind: 'playlist', week: '2027-r1', tz: 'Asia/Kolkata', dropAt: '2027-03-12T05:00:00+05:30' };
    expect(await c.call(body)).toMatchObject({ sent: 1 });
    expect(c.sent[0].notice.title).toBe("This week's race-week playlist is out · 5 tracks");
    expect(await c.call({ ...body, dropAt: '2027-03-13T05:00:00+05:30' })).toMatchObject({ skipped: 'playlist changed' });
  });
});

describe('server requests', () => {
  it("carry a User-Agent, because Jolpica refuses Node's default one (403)", async () => {
    const seen: Array<string | null> = [];
    const real = globalThis.fetch;
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      seen.push(new Headers(init?.headers).get('user-agent'));
      return new Response('{}');
    }) as typeof fetch;
    try {
      vi.resetModules();
      await import('../server/fetchAgent.js');
      await fetch('https://api.jolpi.ca/ergast/f1/2027/races.json');
      await fetch('https://api.jolpi.ca/ergast/f1/2027/races.json', { headers: { 'User-Agent': 'own' } });
      await fetch('https://api.jolpi.ca/ergast/f1/2027/races.json', { headers: { Accept: 'application/json' } });
    } finally {
      globalThis.fetch = real;
    }
    expect(seen).toEqual(['race-alerts/1.0', 'own', 'race-alerts/1.0']);
  });

  it('is set up first in every Vercel Function', () => {
    for (const file of ['api/push.ts', 'api/cron.ts', 'api/next-race.ts']) {
      const firstImport = readFileSync(file, 'utf8').split('\n').find(line => line.startsWith('import'));
      expect(firstImport).toContain("'../server/fetchAgent.js'");
    }
  });
});

describe('next race JSON', () => {
  it('gives the next weekend with UTC times and when it was made', () => {
    const json = nextRaceJson(new Date('2027-03-12T12:00:00Z'), { season: 2027, calendar });
    expect(json).toMatchObject({
      version: 1, generatedAt: '2027-03-12T12:00:00.000Z', status: 'ok', season: 2027,
      race: { round: 1, name: 'Bahrain Grand Prix', provisional: false },
      liveSession: { name: 'Practice 1', start: '2027-03-12T11:30:00.000Z' },
      nextSession: { name: 'Practice 2', start: '2027-03-12T15:00:00.000Z' },
    });
    expect(JSON.stringify(json)).not.toMatch(/playlist|tagline/i); // no editorial content
  });

  it('says so honestly when the calendar cannot be loaded', () => {
    expect(nextRaceJson(new Date('2027-03-12T12:00:00Z'), null)).toMatchObject({ status: 'error' });
  });
});
