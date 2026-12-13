# Race alerts and the installable app

_Written 13 Dec 2026, on `feature/pwa-notifications`._

GPCountdown can be added to a phone's Home Screen, where it opens full-screen like an app with the
red-dot icon. Fans can turn on race alerts (push notifications) from the bell at the top of the page.

## What fans get

The bell opens **Race alerts**. Fans pick from 8 alerts; 5 are on by default.

| Alert | When | Default |
|---|---|---|
| Practice | 15 min before each practice session | off |
| Sprint | 15 min before Sprint Qualifying and the Sprint | off |
| Qualifying | 15 min before | **on** |
| Race | 15 min before | off |
| Race day | "Lights out in 1 hour" | **on** |
| Fastest in qualifying | once Jolpica publishes qualifying | **on** |
| Race result | once Jolpica publishes the race | **on** |
| Friday playlist | when the race-week playlist drops, from 9:00 the fan's time | **on** |

- **At most 6 alerts per race weekend.** The picker counts practice as 3 and sprint as 2, and won't
  go past 6. Nothing else is ever sent: no news, rumours, promotions or lap-by-lap updates.
- **The fan's own time zone** (the one picked at the top of the page). If they change it, their alerts follow.
- **Quiet hours:** "Fastest in qualifying", the race result and the playlist never arrive between 22:00
  and 08:00 the fan's time; they wait until 08:00 (the playlist until 9:00). Session reminders the fan
  picked arrive at any hour, because they picked that session.
- **"Fastest in qualifying", not "pole":** Jolpica knows who was fastest, not who starts first (grid
  penalties move drivers), so the alert says what is true, the same as the site's qualifying card.
- On iPhone, the bell first shows how to add GPCountdown to the Home Screen (Share → Add to Home
  Screen). Alerts only work from the Home Screen app (iOS 16.4+). The permission question appears
  only after the fan taps **Turn on notifications**, never on page load.
- The first time a device turns alerts on, it gets one "Alerts are on" alert. This also proves the
  address works before we keep it.

## How it works

```
Fan's phone ── tap "Turn on notifications" ──▶ /api/push ──▶ Upstash Redis
                                                            (push address, keys, choices, time zone)
Upstash QStash (the alarm clock)
  • every hour, 7 past ──▶ /api/push "plan": loads the calendar with the site's own code
                           and books the next 26 hours of alerts at their exact minutes
  • at each booked minute ──▶ /api/push "send" / "check" / "deliver"
Vercel cron, once a day ──▶ /api/cron: keeps the hourly clock set, and plans too (a backup)
Apple / Google / Mozilla / Microsoft push services ──▶ the fan's lock screen
```

**Accuracy rules (same as the site):**
- Reminders only for races **Jolpica** lists. Session times come from **OpenF1**; a weekend whose times
  only come from Jolpica's own schedule ("provisional") gets no reminders. Cancelled sessions never.
  Races are matched by time, never by name (the site's own code does this).
- **Right before sending**, the session time is loaded again from both sources. If it moved, the
  reminder is re-booked for the new time. If Jolpica can't be reached at that moment, the clock is
  asked to retry a few minutes later; if the call comes at the wrong moment, nothing is sent. Never a guess.
- The server's requests carry a plain User-Agent (`server/fetchAgent.ts`): Jolpica's bot filter
  refuses Node's default one with a 403 (seen on the live site on 13 Dec, before this was added).
- **Results:** from 10 minutes after the session, Jolpica is checked every 10 minutes until it has
  published. "Fastest in qualifying" stops once the race has started.
- **Playlist:** read from `public/content/race-weeks.json` (race weeks only), checked again right before
  sending (still there, same drop time, already dropped).
- Every alert is marked "sent" in the database before it goes out, so nothing is sent twice.

**`/api/next-race`** returns the next race weekend as one small JSON (UTC times, `generatedAt`,
`status`), cached for 5 minutes. The alerts use the same data; future widgets and apps can read it. It
has no editorial content. A reader should label an old copy rather than show it as live. The site itself
still loads its data directly; switching it to this JSON is a separate task.

## One-time setup (Kiran)

1. **Upstash** (free, no card): sign up at console.upstash.com.
   - Redis → Create database → name `gpcountdown`, free plan, region **US-East-1**. Copy
     `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
   - QStash → copy `QSTASH_URL`, `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY`.
2. **Vercel** → f1-countdown → Settings → Environment Variables. Add each value below, ticking
   **Production** and **Preview**:

| Name | From |
|---|---|
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis |
| `QSTASH_URL`, `QSTASH_TOKEN`, `QSTASH_CURRENT_SIGNING_KEY`, `QSTASH_NEXT_SIGNING_KEY` | Upstash QStash |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | the push key pair Claude generated into a private file (never in the repo) |
| `CRON_SECRET` | same file; Vercel sends it with the daily cron call |

   Changes reach the site with the next deploy. Secrets are only ever in Vercel, never in the repo
   (`.env*.local` is git-ignored for local copies).
3. After the merge, the alarm clock sets itself: when the first fan turns alerts on, or at the next daily
   cron (around 04:17 UTC), whichever comes first. You can see it in Upstash → QStash → Schedules
   (`gpcountdown-planner`).

Preview copies of the site use the same database with separate keys (`gp:preview:…`), so tests never
touch real fans. The alarm clock only calls the live site.

## Testing on iPhone

**On a preview link (before merging):**
1. Vercel locks preview links behind a Vercel login, and the Home Screen app doesn't share Safari's
   login. In Vercel → f1-countdown → Settings → Deployment Protection, add an exception for the
   preview address you're testing. Remove it when you're done.
2. iPhone: Settings → General → About → iOS Version must be 16.4 or later (18.4+ is best).
3. Open the preview link in Safari → Share → **Add to Home Screen** → Add.
4. Open GPCountdown **from the Home Screen** (full-screen, red-dot icon).
5. Tap the bell → pick alerts → **Turn on notifications** → Allow. An "Alerts are on" alert arrives.
6. Tap **Send me a test** and lock the phone: "Test alert" should arrive within seconds.
7. Tap **Rehearse a race weekend** (preview only): 5 alerts marked "Test ·" arrive a few seconds apart.
8. Change a choice (it says "Saved"), then **Turn off notifications**. Nothing more should arrive;
   opening the bell again shows the choices with **Turn on notifications**.
9. Offline: turn on Airplane mode and open the app from the Home Screen. It opens, and the calendar is
   labelled "Offline · last updated …".

**On the live site (after merging):** the same steps on gpcountdown.com (no Vercel exception needed);
"Rehearse" isn't there. Real timed alerts start with the first race weekend of 2027.

## Turning it off

- **A fan:** bell → **Turn off notifications** (deletes their record at once), or iPhone Settings →
  Notifications → GPCountdown. Removing the Home Screen app also stops them.
- **Emergency stop (all alerts):** Upstash → QStash → Schedules → pause `gpcountdown-planner`, and
  delete any queued messages under QStash → Messages. To stop everything for good, also remove
  `VAPID_PRIVATE_KEY` in Vercel and redeploy (sending then fails, and the bell says alerts aren't available).
- **The installable app's offline part (service worker):** add `VITE_SERVICE_WORKER=off` to the
  Production environment variables and redeploy; visitors' browsers remove it on their next visit.

## Costs and free limits (₹0)

| Service | Free limit | Expected use |
|---|---|---|
| Upstash QStash | 1,000 messages a day, 10 schedules ([pricing](https://upstash.com/pricing/qstash)) | ~25 a day; up to ~100 on race days |
| Upstash Redis | 250 MB, 500,000 commands a month ([pricing](https://upstash.com/pricing/redis)) | a few thousand commands a month at launch |
| Vercel Functions | 1,000,000 calls a month ([Hobby plan](https://vercel.com/docs/plans/hobby)) | a few thousand |
| Apple / Google push | free | |

The number of fans barely changes the QStash count: one booked call sends to everyone. Note: Vercel's
free Hobby plan is for non-commercial use ([terms](https://vercel.com/legal/terms)). Once the store
sells things, Vercel expects the Pro plan (US$20/month). That is true with or without alerts.

## Where the code is

| What | Where |
|---|---|
| App manifest, icons | `public/manifest.webmanifest`, `public/icon-512.png` |
| Service worker (offline shell, showing alerts) | `src/sw/sw.js`, built by `vite.config.ts` → `dist/sw.js` |
| Bell and panel | `src/features/notifications/` |
| The 8 alerts, the limit of 6, quiet hours | `src/features/notifications/alerts.ts` (shared with the server) |
| Server: fan actions | `server/fanActions.ts` |
| Server: alarm clock (plan, send, check, deliver) | `server/clockActions.ts`, `server/schedule.ts` |
| Alert wording | `server/messages.ts` |
| Vercel Functions | `api/push.ts`, `api/cron.ts`, `api/next-race.ts` |
| Privacy page | `src/features/privacy/PrivacyPage.tsx` (`/privacy`) |
| Tests | `tests/pwa.test.ts`, `tests/notifications.test.ts`, `tests/alertClock.test.ts` |

Server code imports with `.js` endings (e.g. `./store.js`): Vercel runs it as plain Node modules, which need them.

## If alerts don't arrive

1. `https://gpcountdown.com/api/push` should say `"enabled":true`. If not, an environment variable is missing.
2. On the phone: Settings → Notifications → GPCountdown is allowed, and no Focus mode is silencing it.
3. Vercel → f1-countdown → Logs (filter `/api/push`) shows what the clock did; Upstash → QStash →
   Logs shows each booked call.
