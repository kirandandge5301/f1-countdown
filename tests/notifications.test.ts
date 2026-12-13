import { describe, expect, it } from 'vitest';
import {
  ALERTS, DEFAULT_PREFS, MAX_ALERTS_PER_WEEKEND, alertsPerWeekend, canTurnOn, parsePrefs, type Prefs,
} from '@/features/notifications/alerts';
import { fanAction, type FanDeps } from '../server/fanActions.js';
import {
  asTest, clock, fastestNotice, playlistNotice, raceDayReminder, rehearsalNotices, resultNotice, sessionReminder, shortRaceName,
} from '../server/messages.js';
import { payload, type Device, type Notice, type SendOutcome } from '../server/push.js';
import { withPrefix } from '../server/redis.js';
import { subscriberId } from '../server/store.js';
import { isPushEndpoint, isTimeZone, parseOwner, parseSubscription } from '../server/validate.js';
import { fakeRedis } from './fakeRedis';

const P256 = `B${'A'.repeat(86)}`; // 87 base64url characters = 65 bytes
const AUTH = 'q'.repeat(22); // 16 bytes
const APPLE = 'https://web.push.apple.com/QGuQyavXutnMH7-Z2zBdT9sBQd';
const sub = (endpoint = APPLE, auth = AUTH) => ({ endpoint, keys: { p256dh: P256, auth } });

describe('alert choices', () => {
  it('turns on 5 alerts by default, under the limit of 6', () => {
    expect(alertsPerWeekend(DEFAULT_PREFS)).toBe(5);
    expect(MAX_ALERTS_PER_WEEKEND).toBe(6);
    expect(ALERTS.map(a => a.key)).toEqual(['practice', 'sprint', 'qualifying', 'race15', 'race60', 'fastest', 'result', 'playlist']);
  });

  it('counts practice as 3 alerts and sprint as 2, and never lets the total pass 6', () => {
    expect(canTurnOn(DEFAULT_PREFS, 'race15')).toBe(true); // 6
    expect(canTurnOn(DEFAULT_PREFS, 'sprint')).toBe(false); // 7
    expect(canTurnOn(DEFAULT_PREFS, 'practice')).toBe(false); // 8
    const practiceFan: Prefs = { ...DEFAULT_PREFS, practice: true, fastest: false, playlist: false };
    expect(alertsPerWeekend(practiceFan)).toBe(6);
    expect(canTurnOn(practiceFan, 'qualifying')).toBe(true); // already on
  });

  it('accepts only complete, known, in-limit choices from a browser', () => {
    expect(parsePrefs(DEFAULT_PREFS)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs({ ...DEFAULT_PREFS, sprint: true, race15: true })).toBeNull(); // 8
    expect(parsePrefs({ ...DEFAULT_PREFS, news: true })).toBeNull();
    expect(parsePrefs({ ...DEFAULT_PREFS, result: 'yes' })).toBeNull();
    const missing: Record<string, boolean> = { ...DEFAULT_PREFS };
    delete missing.playlist;
    expect(parsePrefs(missing)).toBeNull();
    expect(parsePrefs(null)).toBeNull();
    expect(parsePrefs([])).toBeNull();
  });
});

describe('what browsers send', () => {
  it('accepts push addresses at Apple, Google, Mozilla and Microsoft only', () => {
    expect(isPushEndpoint(APPLE)).toBe(true);
    expect(isPushEndpoint('https://fcm.googleapis.com/fcm/send/abc:def')).toBe(true);
    expect(isPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/abc')).toBe(true);
    expect(isPushEndpoint('https://wns2-par02p.notify.windows.com/w/?token=abc')).toBe(true);
    expect(isPushEndpoint('http://web.push.apple.com/abc')).toBe(false);
    expect(isPushEndpoint('https://fcm.googleapis.com.evil.example/x')).toBe(false);
    expect(isPushEndpoint('https://evil.example/push.apple.com')).toBe(false);
    expect(isPushEndpoint('https://user:pw@web.push.apple.com/abc')).toBe(false);
    expect(isPushEndpoint('https://web.push.apple.com:8443/abc')).toBe(false);
  });

  it('checks the subscription keys are the right size', () => {
    expect(parseSubscription(sub())).toEqual(sub());
    expect(parseSubscription({ ...sub(), keys: { p256dh: P256.slice(1), auth: AUTH } })).toBeNull();
    expect(parseSubscription({ ...sub(), keys: { p256dh: P256, auth: `${AUTH}aa` } })).toBeNull();
    expect(parseSubscription({ endpoint: APPLE })).toBeNull();
    expect(parseOwner({ endpoint: APPLE, auth: AUTH })).toEqual({ endpoint: APPLE, auth: AUTH });
    expect(parseOwner({ endpoint: APPLE, auth: 'short' })).toBeNull();
  });

  it('knows real time zones', () => {
    expect(isTimeZone('Asia/Kolkata')).toBe(true);
    expect(isTimeZone('America/Los_Angeles')).toBe(true);
    expect(isTimeZone('Mars/Olympus_Mons')).toBe(false);
    expect(isTimeZone('')).toBe(false);
  });
});

describe('database keys', () => {
  it('keeps preview and live data apart, and allows only the commands the site uses', () => {
    expect(withPrefix('gp:preview:', ['SET', 'sub:1', 'x', 'NX', 'EX', 5])).toEqual(['SET', 'gp:preview:sub:1', 'x', 'NX', 'EX', 5]);
    expect(withPrefix('gp:prod:', ['MGET', 'a', 'b'])).toEqual(['MGET', 'gp:prod:a', 'gp:prod:b']);
    expect(() => withPrefix('gp:prod:', ['FLUSHALL'])).toThrow(/not allowed/);
    expect(() => withPrefix('gp:prod:', ['KEYS', '*'])).toThrow(/not allowed/);
  });
});

describe('alert wording', () => {
  const url = 'https://gpcountdown.com/';

  it('matches the agreed messages, with times in the fan\'s own time zone', () => {
    const start = new Date('2026-12-06T13:00:00Z');
    expect(shortRaceName('Abu Dhabi Grand Prix')).toBe('Abu Dhabi GP');
    expect(clock(start, 'Asia/Kolkata')).toBe('18:30');
    expect(clock(start, 'America/New_York')).toBe('08:00');

    const q = sessionReminder({ session: 'Qualifying', race: 'Abu Dhabi Grand Prix', start, minutes: 15, timeZone: 'Asia/Kolkata', url, tag: 't' });
    expect(q.title).toBe('Qualifying · Abu Dhabi GP starts in 15 min');
    expect(q.body).toBe('18:30 your time');
    expect(q.ttl).toBe(15 * 60); // useless once the session has started

    const r = raceDayReminder({ race: 'Abu Dhabi Grand Prix', start, timeZone: 'Europe/London', url, tag: 't' });
    expect(r.title).toBe('Lights out in 1 hour · Abu Dhabi GP');
    expect(r.body).toBe('The race starts at 13:00 your time');
  });

  it('says "fastest in qualifying", never "pole"', () => {
    const f = fastestNotice({ driver: 'Lando Norris', team: 'McLaren', lap: '1:22.207', race: 'Abu Dhabi Grand Prix', url, tag: 't' });
    expect(f.title).toBe('Fastest in qualifying: Lando Norris (McLaren), 1:22.207');
    expect(`${f.title} ${f.body}`).not.toMatch(/pole/i);
  });

  it('gives the winner and the podium, and the playlist size', () => {
    const w = resultNotice({ winner: 'Max Verstappen', second: 'Lando Norris', third: 'Charles Leclerc', race: 'Abu Dhabi Grand Prix', url, tag: 't' });
    expect(w.title).toBe('Max Verstappen wins the Abu Dhabi GP');
    expect(w.body).toBe('Lando Norris P2, Charles Leclerc P3');
    expect(playlistNotice({ tracks: 12, title: 'After The Flag', url, tag: 't' }).title).toBe("This week's race-week playlist is out · 12 tracks");
    expect(playlistNotice({ tracks: 1, title: 'x', url, tag: 't' }).title).toBe("This week's race-week playlist is out · 1 track");
  });

  it('marks every rehearsal alert as a test, with made-up names', () => {
    const notices = rehearsalNotices(new Date('2026-12-13T10:00:00Z'), 'Asia/Kolkata', url);
    expect(notices).toHaveLength(5);
    for (const n of notices) {
      expect(n.title.startsWith('Test · ')).toBe(true);
      expect(n.tag.startsWith('test-')).toBe(true);
    }
    expect(notices[0].title).toBe('Test · Qualifying · Test GP starts in 15 min');
    expect(asTest(notices[1]).title.startsWith('Test · Test · ')).toBe(true); // asTest only once in real use
  });

  it('is sent in the Declarative Web Push format', () => {
    const n: Notice = { title: 'T', body: 'B', url, tag: 'x', ttl: 60, urgency: 'normal' };
    expect(JSON.parse(payload(n))).toEqual({ web_push: 8030, notification: { title: 'T', body: 'B', navigate: url, tag: 'x', silent: false } });
  });
});

describe('the bell window, server side', () => {
  function setup(over: Partial<FanDeps> = {}, outcome: SendOutcome = 'sent') {
    const redis = fakeRedis();
    const sent: Array<{ device: Device; notice: Notice }> = [];
    const deps: FanDeps = {
      redis,
      send: async (device, notice) => {
        sent.push({ device, notice });
        return outcome;
      },
      now: () => new Date('2026-12-13T10:00:00Z'),
      deployment: 'preview',
      origin: 'https://preview.example',
      pause: async () => undefined,
      ...over,
    };
    const call = async (body: Record<string, unknown>) => {
      const resp = await fanAction(body, deps);
      return { status: resp.status, body: (await resp.json()) as Record<string, unknown> };
    };
    return { redis, sent, deps, call };
  }
  const id = subscriberId(APPLE);

  it('turns alerts on: a welcome alert first, then the record is kept', async () => {
    const { call, redis, sent } = setup();
    const res = await call({ action: 'save', subscription: sub(), prefs: DEFAULT_PREFS, tz: 'Asia/Kolkata' });
    expect(res).toEqual({ status: 200, body: { ok: true, created: true } });
    expect(sent.map(s => s.notice.title)).toEqual(['Alerts are on']);
    const record = JSON.parse(redis.data.get(`sub:${id}`)!);
    expect(record).toMatchObject({ id, endpoint: APPLE, prefs: DEFAULT_PREFS, tz: 'Asia/Kolkata' });
    expect(Object.keys(record).sort()).toEqual(['createdAt', 'endpoint', 'id', 'keys', 'prefs', 'tz', 'updatedAt']);
    expect(redis.sets.get('subs')?.has(id)).toBe(true);
  });

  it("doesn't keep an address the push service refuses", async () => {
    const { call, redis } = setup({}, 'gone');
    const res = await call({ action: 'save', subscription: sub(), prefs: DEFAULT_PREFS, tz: 'Asia/Kolkata' });
    expect(res.status).toBe(422);
    expect(redis.data.size).toBe(0);
  });

  it('changes choices without another welcome, and only with the right secret', async () => {
    const { call, sent } = setup();
    await call({ action: 'save', subscription: sub(), prefs: DEFAULT_PREFS, tz: 'Asia/Kolkata' });
    const changed = { ...DEFAULT_PREFS, playlist: false };
    expect((await call({ action: 'save', subscription: sub(), prefs: changed, tz: 'Europe/London' })).body).toEqual({ ok: true, created: false });
    expect(sent).toHaveLength(1);
    expect((await call({ action: 'get', endpoint: APPLE, auth: AUTH })).body).toEqual({ ok: true, prefs: changed, tz: 'Europe/London' });
    expect((await call({ action: 'save', subscription: sub(APPLE, 'z'.repeat(22)), prefs: DEFAULT_PREFS, tz: 'UTC' })).status).toBe(403);
    expect((await call({ action: 'get', endpoint: APPLE, auth: 'z'.repeat(22) })).status).toBe(403);
  });

  it('refuses more than 6 alerts and unknown time zones', async () => {
    const { call } = setup();
    expect((await call({ action: 'save', subscription: sub(), prefs: { ...DEFAULT_PREFS, practice: true }, tz: 'UTC' })).status).toBe(400);
    expect((await call({ action: 'save', subscription: sub(), prefs: DEFAULT_PREFS, tz: 'Nowhere/Land' })).status).toBe(400);
  });

  it('turns alerts off by deleting everything about the device', async () => {
    const { call, redis } = setup();
    await call({ action: 'save', subscription: sub(), prefs: DEFAULT_PREFS, tz: 'UTC' });
    expect((await call({ action: 'delete', endpoint: APPLE, auth: 'z'.repeat(22) })).status).toBe(403);
    expect((await call({ action: 'delete', endpoint: APPLE, auth: AUTH })).body).toEqual({ ok: true });
    expect(redis.data.has(`sub:${id}`)).toBe(false);
    expect(redis.sets.get('subs')?.has(id)).toBe(false);
    expect((await call({ action: 'delete', endpoint: APPLE, auth: AUTH })).status).toBe(200); // already off: fine
  });

  it('sends a test, but not twice in a row', async () => {
    const { call, sent } = setup();
    await call({ action: 'save', subscription: sub(), prefs: DEFAULT_PREFS, tz: 'UTC' });
    expect((await call({ action: 'test', endpoint: APPLE, auth: AUTH })).status).toBe(200);
    expect((await call({ action: 'test', endpoint: APPLE, auth: AUTH })).status).toBe(429);
    expect(sent.map(s => s.notice.title)).toEqual(['Alerts are on', 'Test alert']);
  });

  it('rehearses a race weekend on preview copies only', async () => {
    const preview = setup();
    await preview.call({ action: 'save', subscription: sub(), prefs: DEFAULT_PREFS, tz: 'UTC' });
    expect((await preview.call({ action: 'rehearse', endpoint: APPLE, auth: AUTH })).body).toEqual({ ok: true, sent: 5 });
    expect(preview.sent.slice(1).every(s => s.notice.title.startsWith('Test · '))).toBe(true);

    const live = setup({ deployment: 'production' });
    await live.call({ action: 'save', subscription: sub(), prefs: DEFAULT_PREFS, tz: 'UTC' });
    expect((await live.call({ action: 'rehearse', endpoint: APPLE, auth: AUTH })).status).toBe(404);
  });

  it('rejects anything else', async () => {
    const { call } = setup();
    expect((await call({ action: 'flushall' })).status).toBe(400);
    expect((await call({ action: 'test', endpoint: 'https://evil.example/x', auth: AUTH })).status).toBe(400);
  });
});
