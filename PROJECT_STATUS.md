# Project Status

_Last updated: 2026-12-14 · live at https://gpcountdown.com from `main` · installable app and race alerts_

## Done

- **Installable app and race alerts (13-14 Dec 2026, live)**
  - Kiran asked for GPCountdown to feel like an app on phones and send push notifications. Full guide:
    `docs/notifications/README.md` (what fans get, how it works, setup, testing, turning it off, costs).
  - **Installable:** `public/manifest.webmanifest` (standalone, black/red, icons 192 and 512, maskable),
    `public/icon-512.png` (same red dot). A service worker (`src/sw/sw.js`, filled in by the build)
    keeps only the app's own files so the Home Screen app opens offline; it never stores race data.
    Offline, the saved calendar reads "Offline · last updated …". Off switch: `VITE_SERVICE_WORKER=off`.
  - **Bell in the header** opens "Race alerts": 8 choices, 5 on by default (qualifying 15 min, lights out
    in 1 hour, fastest in qualifying, race result, Friday playlist), at most 6 per race weekend, the
    site's time zone, quiet hours 22:00-08:00 for results and the playlist. iPhone Safari gets an Add to
    Home Screen guide; permission is asked only from the "Turn on notifications" tap. "Fastest in
    qualifying", never "pole".
  - **Server** (`api/`, `server/`): Upstash Redis (subscriptions; no names, emails or IPs) and Upstash
    QStash (the clock: hourly planner, exact-minute sends), plus a daily Vercel cron as backup. Session
    times re-checked from Jolpica and OpenF1 just before sending; only races Jolpica lists. New
    dependency: `web-push` (server only, approved). `/api/next-race` gives the next weekend as JSON.
  - **Privacy page** at `/privacy` (noindex), linked from the footer and the bell. No contact email
    (Kiran's choice).
  - **Fix after release:** Jolpica refused the server's requests (403, Node's default User-Agent);
    server requests now send a plain one, and a reminder retries if Jolpica can't be reached.
  - Keys: 9 values in Vercel (Production and Preview), Upstash account on the GPCountdown Google account,
    Redis `gpcountdown` (free, us-east-1), QStash US region (free). `/favicon.ico` was already fine.
  - Not tested on a real iPhone (Kiran chose not to). Tests 104 → 153.

- **SEO quick wins (12 Dec 2026, PR #6)**
  - Kiran asked for the quick wins from the SEO audit (marketing channel, 12 Dec).
  - `/lights-out` now gets its own served HTML: the build writes `dist/lights-out.html` (plugin in
    `vite.config.ts`, tag values in `src/lib/pageHead.ts`) with the game's title ("F1 Reaction Time
    Test: Lights Out Start"), description, canonical, og tags and WebApplication data, and
    `vercel.json` serves it at `/lights-out` (`/lights-out.html` redirects there). Link previews and
    crawlers that don't run JavaScript now see the game page, not the home page. The page's own code
    sets the same title and description. The build fails if `index.html`'s tags change shape.
  - `/store` is served with an `X-Robots-Tag: noindex` header (the JavaScript tag stays).
  - Icons: `public/favicon.svg` and `public/icon-192.png` (red dot, same as before), linked with
    `/favicon.ico` in `index.html` instead of the inline data icon. Source in `docs/link-preview/`.
  - Home description (meta, og and WebSite data): "A live countdown to the next F1 race, every
    session time in your own time zone, the full race calendar, standings and where to watch."
  - Not done from the audit: dropping font weight 800 (the share cards draw with Inter Tight 800,
    so it is used); Organization data (waits for GPCountdown's own social accounts); Bing Webmaster
    Tools (Kiran's own sign-in, import from Search Console). Tests 95 → 103.

- **Full Send share cards (13 Dec 2026, live)**
  - Kiran found the old cards plain and picked concept 3 ("Full Send") from four mock-ups.
    One design for every card type, Story and Post: full red (#E10600) with faint speed streaks,
    a giant slanted black number with an outline echo, the caption shouted in stacked words
    ("DAYS. / TO. / LIGHTS. OUT.", last line white), race name in the italic serif, kerb stripe at
    the bottom. Small text is black for contrast; "As of …" and "time to be confirmed" lines kept.
  - The number fills the room the words leave; a one-digit day count shows as "03".
  - Same font (Inter Tight, slanted and narrowed in drawing); no new files or libraries.
    `src/features/share/layouts.ts` (design data, `shoutLines`), `render.ts` (drawing).
    The week's `layout` (N8/N7/N3) now only decides how the countdown is written (days vs
    days-hours-minutes); Card Studio's labels say so. Tests 103 → 104.

- **Phone share window offers Instagram (13 Dec 2026, live)**
  - On iPhone, sharing a picture with text can leave Instagram out of the share menu. The red phone
    button is now "Instagram Story or post" (picture only); new "WhatsApp & more" sends the card with
    its caption and link; Post on X, Download and Copy caption unchanged. Kiran tested
    it on iPhone on 13 Dec: working.

- **Web Analytics switched on (12 Dec 2026)**
  - Kiran turned on Web Analytics for `f1-countdown` in the Vercel dashboard (free tier, cookieless).
    Results: Vercel → f1-countdown → Analytics. To stop it: the "…" menu there → Disable Web Analytics.
  - Cleanup the same day: removed the three leftover side-chat folders and deleted 9 merged branches on
    GitHub; only `main` remains.

- **Vercel Web Analytics (12 Dec 2026, PR #5)**
  - Kiran approved it (via the marketing plan) to measure the launch. Added Vercel's own script tag
    `/_vercel/insights/script.js` to `index.html`: free tier, cookieless, no new dependency. It only
    collects data once Web Analytics is enabled for the project in the Vercel dashboard.

- **Header year (12 Dec 2026)**
  - Kiran asked for the header to read "GPCountdown 2026" until the year ends. After the last race
    of a season the site moves to next season, so the header used to say 2027 in December. It now
    shows the visitor's calendar year (`src/components/Header.tsx`); the countdown, calendar and
    standings still follow the active season.

- **Game on its own page (12 Dec 2026, merged as PR #3)**
  - Kiran asked for the game to leave the home page. It's now at `/lights-out`, with "game" in the
    header nav (desktop and phone) before "store", and a link back to the countdown. The page has its
    own title, description and canonical address, and is in the sitemap.
  - The result card's share link is now `gpcountdown.com/lights-out`. Old `/#lights-out` links open
    the game page without a reload (`movedAddress` in `src/lib/routes.ts`). `vercel.json` rewrites
    `/lights-out` and sends `/lights-out/` to it. Tests 93 → 95.

- **Store page, smaller How to watch, game link fix (12 Dec 2026, merged as PR #3)**
  - Store: its own page at `/store` (same tab), linked as "store" in the header nav on desktop and
    phone. It only says "Coming soon." with a link back; no products, prices or links out. Kept out of
    search (`noindex`) and not in the sitemap. `vercel.json` sends `/store` to the app so a direct
    visit or refresh works. On the store page, the other nav links go back to their home-page section.
  - How to watch takes about half the height: the region picker comes first, then the chosen region's
    two services side by side as smaller cards. The two fixed cards above it (F1 TV Pro, Sky Sports)
    are gone, since both already appear under their regions; F1 TV Pro is now one line under the
    cards ("Not in the list?"). Broadcaster data unchanged.
  - Links like `/#lights-out` (the game's share link) now land on their section: the page waits for
    the section, scrolls to it and keeps it in place while the data above loads, unless the visitor
    scrolls first (`src/hooks/useLandOnHash.ts`). Tests 90 → 93.

- **Lights-out reaction game (12 Dec 2026, merged as PR #2, live)**
  - New section after Standings (`src/features/lightsOut/`): five red lights come on one per second,
    then go out after a random 0.2 to 3 s hold. Tap, click, Space or Enter as fast as you can.
    Pressing before lights out is a jump start. The section loads only when it's needed (4.5 kB).
  - Best time stays on this device only (localStorage `gpcountdown.lightsOut.best`). The page says
    plainly it is just for fun and not an official measure, since screens and browsers add delay.
  - "Share my time" opens the share dialog with a new **reaction** card (N8 layout, story and post),
    with "New personal best" or the earlier best on it. Link goes to `#lights-out`.
  - Card Studio (`/?studio`) has a "Lights-out reaction" card with time and earlier-best inputs.
  - No nav link yet, no new libraries. Tests 85 → 90.

- **Housekeeping and 2027 broadcaster check (12 Dec 2026, merged as PR #1, live)**
  - Removed 39 packages nothing imported and the 2 Kimi build plugins (`kimi-plugin-inspect-react`,
    `tw-animate-css`); dependencies 46 → 7. `package-lock.json` now installs from
    registry.npmjs.org (it pointed at a mirror); `npm audit`: 20 issues → 0, without `--force`.
    Main bundle 332.9 → 318.2 kB.
  - `public/favicon.ico` added (red dot), so browsers stop asking for a missing file.
  - Footer text now uses the secondary text colour: about 5.6:1 contrast (was about 1.9:1 in dark).
  - Grey "Share the countdown" button no longer shrinks on press when "reduce motion" is on.
  - Deleted unused template files: `src/pages/Home.tsx`, `src/App.css`, `src/hooks/use-mobile.ts`.
  - Broadcasters rechecked for 2027 (`src/data/broadcasters.ts`, sources and date at the top):
    US ESPN → Apple TV with F1 TV Premium; Canada DAZN → TSN (RDS stays); Brazil BandSports →
    Globo; Japan DAZN → Fuji TV with F1 TV Pro; UK second card F1 TV Pro → Channel 4.
  - Added `PROJECT_CONTEXT.md` (full project handoff for new Claude sessions).
  - Jolpica still has 0 races for 2027 (checked 12 Dec), so the OpenF1 fallback calendar stays.

- **Share button as a red call to action (12 Dec 2026, live)**
  - Hero and playlist: "Share to Instagram & X" in red (#E10600, hover #F21B12) with a soft glow and
    one light sweep after the hero entrance; a short grey line underneath says what you get
    ("A countdown card for your Story or feed, ready in one tap").
  - After qualifying, the red button shares the qualifying card and a quiet grey "Share the countdown"
    sits beside it. This fixes a bug: both old buttons opened the qualifying card.
  - Reduced motion: no sweep, no hover lift.
  - On a computer, Instagram can't take a post from a website, so people use Download, then post.

- **Motion polish, phase 1 (12 Dec 2026, live)**
  - All timings in one place (`src/index.css`): 150/300/500ms, one ease-out curve, 60ms stagger.
    With "reduce motion" on, everything fades but nothing moves, and nav clicks jump instead of scrolling.
  - Countdown digits roll up when they change (same width as before, nothing around them moves);
    screen readers aren't told every second.
  - Hero entrance on first load only (title, tagline, "to lights out", next session; under 0.6s); a
    short red rule under the race title draws in; both NEXT badges pulse 3 times once on screen; the
    red glow now sits behind the countdown and slowly breathes.
  - Nav: underline on hover and keyboard focus; the section being read keeps a red underline (also in
    the phone menu), now also for the tall Schedule and Standings sections, where it used to get stuck.
  - One shared scroll reveal for all sections, played once (the playlist gets only this);
    standings crossfade between Drivers and Constructors, with a faint medal tint for P1 to P3.
  - Main bundle 330.6 → 332.6 kB (gzip 99.4 → 100.2 kB). No new libraries.

- **Search basics and Google Search Console (12 Dec 2026)**
  - `public/robots.txt`, `public/sitemap.xml`, search title "F1 Countdown, Race Schedule & Standings ·
    GPCountdown", canonical link and schema.org WebSite data in `index.html`.
  - Search Console: domain property gpcountdown.com on the GPCountdown Google account
    (rayf1business@gmail.com), verified by a DNS TXT record in Vercel (keep it, or verification is lost);
    sitemap submitted; indexing of the home page requested.
  - The Vercel plugin in Claude now has lasting access to the team, so Vercel jobs no longer need a
    browser login.

- **Domain gpcountdown.com (bought and connected 12 Dec 2026)**
  - Bought by Kiran on Vercel ($11.90/yr, renews at the same price), connected to the
    f1-countdown project. `www.gpcountdown.com` and the old `f1-countdown-pearl.vercel.app`
    forward to it with a permanent (308) redirect, so links shared before still work.
  - `.env.production` sets `VITE_SITE_URL=https://gpcountdown.com`: share links, X posts, link
    previews (`og:url`, `og:image`) and the small address on share cards now say gpcountdown.com.
  - Kiran turned on two-factor login for the Vercel account the same day.

- **Circuit facts for every 2027 race (merged 11 Dec 2026)**
  - All 24 races on the 2027 calendar now have circuit facts and insights
    (`src/data/circuitInfo.ts`, `src/data/gp-insights.ts`); several older insights had wrong
    facts and were corrected. Sources are listed in that session's notes to Kiran.
- **Link previews (merged 11 Dec 2026)**
  - Pasting the site link (or `/#playlist`) into WhatsApp, X, iMessage or Facebook shows one
    site-wide picture, `public/og.png` (1200×630, 49 KB). It holds no dates, numbers or race names, so it
    can't go out of date.
  - `index.html`: `og:url`, `og:image` (with size, type and alt text) and `twitter:card` =
    `summary_large_image`. The full address comes from `VITE_SITE_URL` (`.env.production`:
    https://gpcountdown.com).
  - Home-screen icon: `public/apple-touch-icon.png` (the red dot on black, 180×180).
  - Source pages and the redraw command: `docs/link-preview/`.
  - Still open: check the live link in Facebook's Sharing Debugger and on a phone after merging.

- **Off-season batch (merged 11 Dec 2026)**
  - **Post on X:** phone opens the share menu with the card and a short X post (pick X: both go
    into the draft); desktop copies the card and opens a short X draft to paste it into. Short X
    text from `xCaption`, e.g. "96 days to lights out 🏁 #BahrainGP". X can't take an image
    from a link, so a fully automatic image attach on desktop is not possible.
  - **Hero counts to lights out** (the race start), labelled "to lights out", with "Next:
    Practice 1 in ..." underneath (`src/sections/NextRaceSection.tsx`).
  - **Deleted:** the unused shadcn/ui kit (52 files; `src/components/ui/dialog.tsx` stays, the
    share dialog uses it), the 48 local sample images (the 6 in git stay), and the GitHub
    branches `experimental`, `feature/premium-social-sharing` (10 old June commits each, never
    merged; tip `85db920` if ever needed) and `feature/share-cards` (fully merged).
  - **Playlist:** after the flag plays from the separate "gpcountdown" Spotify account (owner name
    no longer Kiran's), full Spotify player with the song list, tyre cover on Spotify too.
  - **2027 calendar:** checked against F1's announcement (24 races, Bahrain 14 Mar, Abu Dhabi
    12 Dec). Still served from OpenF1 until Jolpica publishes 2027 (see Needs a decision).

- **Share cards and race-week playlist (merged 8 Dec 2026)**
  - Share cards drawn in the browser: countdown, fastest in qualifying, playlist out now; Story and
    Post; three layouts (N8, N7, N3). The hero's "Share" button replaces "Share Countdown on X".
  - The qualifying card says "fastest in qualifying", never "pole": Jolpica's qualifying P1 is not
    the pole-sitter when there is a grid penalty (Las Vegas 2026).
  - Share dialog: phone share sheet; on desktop copy image, X, Facebook, WhatsApp, download.
  - Shared links are the plain site address (`/`, or `/#playlist` for playlist cards), with no
    `utm_` tags (8 Dec): nothing on the site reads them and they made links long in WhatsApp.
  - Playlist section after the hero, driven by `public/content/race-weeks.json` (empty for now).
    Music players load only after a tap. Hidden if the content file can't be loaded.
  - First playlist live: **"after the flag"**, an off-season entry (7 Dec 2026 - 8 Mar 2027),
    33 tracks matching the public Spotify playlist as Kiran edited it on 8 Dec, a public Spotify playlist
    (`open.spotify.com/playlist/7fOkZgO4V16kEfvoBGfjJs`, owned by the separate "gpcountdown" Spotify account
    since 10 Dec so Kiran's personal name is not shown; Kiran's personal copy can be made private) and
    the cover `public/playlists/after-the-flag-tyre.jpg`. When the Spotify playlist changes, the track list in `race-weeks.json` must be updated to match.
  - Off weeks: the heading reads "Off-week playlist." ("Off-season playlist." when the next race is
    a round 1), with a "Next up" card that counts down to the next playlist by the second. The card also shows the off week's `offWeekMessage` from `race-weeks.json` (the hype line).
  - Track lists are columns of five that run sideways (no long vertical list). Players: a Spotify
    playlist uses the full player with its song list (352 px), a single Spotify song the one-line
    player (80 px; 152 px hides the play button at phone width), Apple Music its compact one (175 px).
  - Card Studio at `/?studio` (unlisted, watermarked, no download or share).
  - The hero tagline comes from the week's entry; otherwise it stays "The roar is coming.", which is
    written in `src/sections/NextRaceSection.tsx`.
  - Tests: `npm test` (vitest, dev only, 84 tests). Main bundle +14.4 KB gzipped (limit about 15).
  - Brief, plan and research: `docs/share-cards/`. Daily steps: `docs/share-cards/DAILY-UPDATE.md`.
- **V1 polish (merged)**
  - Light theme: the "NEXT" session card follows the theme tokens (a dark card on the light
    page; it was white on white), and the 1/2/3 rank numbers are darker in light mode.
  - Phone standings: ranks stay in a column, the car-number circles line up, long names wrap
    and there is a gap before the points.
  - Header fits at every width from 320px up; the icon-only buttons (time zone, theme, menu)
    have accessible names.
  - Tab icon: a red dot, like the logo's (inline SVG in `index.html`).
  - The countdown hook (`useCountdown.ts`) no longer restarts its timer on every redraw;
    verified it still ticks one second at a time.
  - Lint is clean (0 errors): the data context is typed (no `any`), and two style-only rules
    are off for the unused shadcn kit and the context files (`eslint.config.js`).
  - Files: `src/components/SessionCard.tsx`, `src/sections/StandingsSection.tsx`,
    `src/components/Header.tsx`, `src/hooks/useCountdown.ts`, `src/context/DataContext.tsx`,
    `src/index.css`, `index.html`, `eslint.config.js`.
- **V1 closeout (merged)**
  - Page head: title "GPCountdown · F1 race countdown, schedule and standings", meta
    description, Open Graph (title, description, type, site name), twitter:card=summary and
    theme-color #0A0A0A. No og:image / og:url yet. File: `index.html`.
  - The hero label reads "RACE WEEKEND" while a session is live (else "NEXT RACE WEEKEND").
  - Races with no circuit fact or insights (Barcelona, Las Vegas, Qatar, Bahrain GP in
    Malaysia) already look clean: no empty box, no extra gap. Nothing changed.
  - Phone header: the time zone button no longer has a fixed 140px minimum on phones, so the
    header fits at 360, 375, 390 and 430px wide (it was 18-33px too wide, cutting off the
    menu icon). File: `src/components/Header.tsx`.
  - Removed the 4 lint errors added during this session (`any` types in `DataContext.tsx`
    and `calendarCache.ts`).
- **Jolpica wins when the two services disagree on a session time** - merged
  - If OpenF1 puts a session more than 1 hour away from Jolpica's time for the same
    session, Jolpica's start is used (the session keeps its OpenF1 length). Only the
    2026 Miami race differed (OpenF1 17:00, Jolpica 20:00); it now shows 20:00.
  - File: `src/services/openf1.ts` (`preferJolpicaTimes`).
- **Calendar and live-state batch (7 branches, merged)**
  - **Jolpica is the calendar source** (`3decf76`): race list, names, rounds, dates and
    cancellations come from Jolpica; OpenF1 adds session times, matched by start time
    (never by name). Where OpenF1 has no sessions for a weekend, Jolpica's own schedule
    is used and the hero says times are confirmed closer to the date. Jolpica's names
    fix Brazil's missing circuit insights, and the Sepang race no longer shows Bahrain's facts.
  - **Cancelled sessions** (`ddc6f52`): skipped everywhere; removed the unused
    `fetchSessionsForMeeting` that did not filter them.
  - **"After Round N"** (`597f546`): capped at the last race that has really finished
    (Jolpica reports round N once qualifying is in, with round N-1 points).
  - **LIVE state** (`6bad8eb`): while a session is under way the hero says "LIVE NOW" and
    the session, with "Next: ... in ..."; no more skipping ahead or 00:00:00:00.
  - **The page updates itself** (`22a9e1b`): the hero changes when a session starts or ends,
    the next season loads in the background after the final race, and data refreshes every
    15 min and when the tab returns. A failed background refresh keeps data on screen.
  - **Last known calendar** (`00a2bfb`): every good load is saved in the browser; if a load
    fails the page shows it labelled "as of <time>" with Retry (max 30 days old, season
    not over). With nothing usable: the error card.
  - **Team colours** (`953e800`): own documented file `src/data/teamColors.ts`; an unknown
    team gets a grey ring and a console warning.
  - Files: `src/services/openf1.ts`, `src/services/calendarCache.ts` (new),
    `src/context/DataContext.tsx`, `src/data/teamColors.ts` (new),
    `src/components/StaleCalendarNotice.tsx` (new), `SessionCard.tsx`,
    `ExpandableRaceCard.tsx`, `NextRaceSection.tsx`, `ScheduleSection.tsx`.
- **How to watch badges fixed** - merged
  - The two default cards showed raw escape text (\u00b7) instead of a dot, because
    JSX string attributes do not process JS escapes. Now a real "·":
    "WORLDWIDE · OFFICIAL", "UNITED KINGDOM · IRELAND".
  - File: `src/sections/HowToWatchSection.tsx`.
- **Driver photos removed** - `fix/remove-driver-photos`, `496d1df`
  - Standings no longer hotlink official F1 headshots (design rule: no driver photos).
    The Drivers tab shows the car number (initials if none) in a team-colour ring.
  - The OpenF1 `/drivers` request, `fetchDrivers`, `DriverInfo` and `headshotUrl` are
    gone: standings come entirely from Jolpica; OpenF1 is only used for the calendar
    and session times.
  - Files: `src/sections/StandingsSection.tsx`, `src/services/openf1.ts`.
  - `CLAUDE.md` data rule updated: OpenF1 is for session times only.
- **Time zone fallback** - `fix/timezone-fallback`, `c83eddb`
  - If the browser can't report its zone, the site now falls back to GMT (neutral),
    not India. Before: a failed lookup showed India times as the visitor's own, an
    empty result crashed the page, an invalid id showed "--:--".
  - Only a valid zone is accepted; a corrupted saved choice is ignored.
  - Files: `src/data/timezones.ts`, `src/context/TimezoneContext.tsx`.
- **Time zone display (step 4/5)** - merged
  - Race cards showed the first practice time as the race time (code looked for
    session type `'race'`, OpenF1 uses `'Race'`). Now uses the session named "Race";
    if no start time is published the card shows "TBC" plus the race date.
  - Session rows use the selected time zone (were hard-coded UTC).
  - Labels use the picker's names ("India", not "Calcutta"); old zone ids such as
    `Asia/Calcutta` map to the picker's; no wrong default label on first paint.
  - Each card's offset label uses that race's date (daylight saving).
  - Picker also lists the visitor's own zone (and the active one) if missing.
  - Files: `src/data/timezones.ts`, `src/context/TimezoneContext.tsx`,
    `src/components/ExpandableRaceCard.tsx`, `src/components/Header.tsx`,
    `src/sections/ScheduleSection.tsx`.
- **Unused code deleted** - merged
  - Removed 5 files nothing imported: `src/f1api.ts`, `src/hooks/useF1Schedule.ts`,
    `src/data/standings.ts`, `src/data/races.ts` (hard-coded 2026 calendar) and
    `src/data/raceLogic.ts` (old next-race logic that only used `races.ts`).
    Build passes. Restorable from git history if ever needed.
- **Static fallback removed (step 3/5)** - merged in `4ef06b8`
  - If the calendar can't be loaded, the hero and schedule show an error card with
    Retry ("Couldn't load the race calendar right now."). The hard-coded `races.ts`
    calendar is no longer used anywhere; old data is cleared, never shown as live.
  - Retry reloads only the calendar (standings and calendar retry separately).
  - OpenF1 meetings/sessions now return `null` on failure (not `[]`) and failures are
    never cached, so Retry gets fresh data.
  - "calendar coming soon" only when both APIs answered; OpenF1 down reads as an error.
  - Files: `src/services/openf1.ts`, `src/context/DataContext.tsx`,
    `src/sections/NextRaceSection.tsx`, `src/sections/ScheduleSection.tsx`, new
    `src/components/CalendarErrorCard.tsx`.
- **Season rollover (step 2/5)** - merged in `0fb7fad`
  - No year typed in code: `getActiveSeason` shows this year while a race is
    unfinished, otherwise next year. Header, schedule heading and footer follow it.
  - Off-season hero: next season's first race weekend (OpenF1); if only Jolpica has
    dates, a race-start countdown labelled "times confirmed closer to the date" (date
    only, no countdown, if Jolpica has no time); if neither has a calendar, the card
    "<year> season complete · <next year> calendar coming soon".
  - Standings: before round 1 of a new season, the previous season's final table,
    labelled "Final <year> standings" (not an error).
  - OpenF1 requests retry briefly on HTTP 429 (rate limit). Meetings without sessions
    no longer count as a loaded calendar.
  - (`races.ts` guard added here was superseded: the fallback is gone in step 3.)
- **Round numbers (step 1/5)** - merged in `da119aa`
  - Cancelled meetings (`is_cancelled`, e.g. Bahrain and Saudi Arabia 2026) are dropped
    at load, so they never reach the hero, schedule or next-race logic.
  - Rounds come from the Jolpica calendar, matched by race start time (within 24 h;
    or last day vs race date within 2 days if no Race session yet). Never by name.
  - If Jolpica fails or any weekend can't be matched, ALL weekends use sequential
    numbering by date, with one console warning (never a mix of the two).
  - "/ 24" and "24 ROUNDS" replaced by `totalRounds` (Jolpica count, else weekend count).
  - Season year constant `SEASON_YEAR` (removed again in step 2).
  - Files: `src/services/openf1.ts`, `src/context/DataContext.tsx`,
    `src/sections/NextRaceSection.tsx`, `src/sections/ScheduleSection.tsx`.
- **Standings on Jolpica** (`ab77165`): live points and wins, "Last updated" line,
  honest error card. Retry reloads standings only.
- **India broadcaster** (`6534024`): secondary card is now FanCode.

_Drafted from the open-items list. Reconcile with `claude/SITE-V1-FINISH-LINE-2026-11-25.md`
once its contents are available: that file was not accessible when this was written._

## Accepted for v1 (won't fix)

- **"Final" label timing:** from the last race until Jolpica switches season, standings read
  "After Round N", not "Final <year> standings".
- **"After Round N" just after a race:** it is capped to races that have finished, but between
  the end of a race and Jolpica adding its results it can say Round N with points after N-1.
- **Next season fails to load after the final race:** the hero shows "<year> season complete ·
  <next year> calendar coming soon" until a background refresh (every 15 min) succeeds.
- **Saved calendar covers the calendar only.** Standings keep their error card + Retry; a failed
  background refresh keeps old standings with their "Last updated" time.
- **"Times shown in ..." line** under the Schedule heading uses today's offset, which can differ
  from a race's offset in another month for daylight-saving zones (the race cards themselves
  are correct per race date).
- **Team colours are approximations** (`src/data/teamColors.ts`); the Audi and Cadillac values
  were picked by Claude, not taken from an official source.
- **Testing note:** Jolpica answers 403 to Node's default client (a bot filter; browsers are
  fine), so scripts that call Jolpica from Node need saved data.
- **Share cards:** qualifying can appear about 10 minutes late (Jolpica's cache), and the count of
  "times fastest" comes from Jolpica's list. Signed-out listeners may hear only previews.

## Later

- **Organization structured data** once GPCountdown's own social accounts exist (SEO audit fix 6).
- **Bing Webmaster Tools:** Kiran signs in at bing.com/webmasters, imports from Search Console and
  submits the sitemap (SEO audit fix 7).

- **Per-race preview image** for link previews (og:image from a server function).
- **Animated countdown video.**
- **Playlist archive page.**
- **Fan "my pick for pole" cards.**
- **Race alerts follow-ups:** first real alerts wait for Jolpica's 2027 calendar (no reminders or results
  until it lists the races; playlist alerts don't depend on it). Test on a phone when convenient (checklist
  in `docs/notifications/README.md`). Later: switch the site itself to `/api/next-race`; widgets/apps.
- **`tech-spec.md` animation table** still describes the animations from before the motion polish.
- **Broadcaster cards not confirmed by a source:** whether F1 TV Pro is sold in France, Germany and
  Brazil, the India (FanCode) and Canada (TSN, RDS) deals after 2026, and the always-shown
  "F1 TV Pro · WORLDWIDE" card (F1 TV is part of Apple TV in the US). Recheck before Bahrain.

## Needs a decision

- **Phone test of sharing:** Instagram Story and Spotify Play confirmed on Kiran's phone (10 Dec).
  X (new Post on X) and WhatsApp not yet confirmed on a phone.
- **Playlist cover rights.** The cover is a Pirelli tyre photo found online and shows the Pirelli
  and P ZERO logos (Kiran's call, 8 Dec); it is also the cover of the gpcountdown Spotify
  playlist. If a takedown request comes, swap `cover` in `public/content/race-weeks.json` and
  the Spotify cover.
- **OpenF1 as a fallback calendar.** Jolpica is the source of the race list. Only when Jolpica
  has no calendar for a season (2027 today, until it publishes) or is down, the page falls back
  to OpenF1's own list, with rounds numbered by date. This keeps the off-season countdown
  working, but it is an exception to "OpenF1 is for session times only". Removing it means the
  page says "2027 calendar coming soon" from 7 Dec until Jolpica has the season.
  Decided (11 Dec): keep it until Jolpica publishes 2027, then remove it. Checked 11 Dec: Jolpica
  has 0 races for 2027; the OpenF1 list matches F1's announced 2027 calendar. Checked again 12 Dec:
  still 0.

## Known open bugs

- None known right now.
