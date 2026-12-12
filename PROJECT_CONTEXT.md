# GPCountdown — Project Context (handoff)

_Audit date: 12 Dec 2026, ~05:00 IST (11 Dec 23:30 UTC). Audited commit: `main` @ `e00e657`._
_Written for any future Claude session working on GPCountdown. Read this first, then `CLAUDE.md` and `PROJECT_STATUS.md` in the repo._

Key: **Verified** = checked directly in this audit (code, build, Vercel). **Reported** = taken from repo docs or earlier chats, not re-checked.

> **Update 12 Dec 2026 (`fix/housekeeping` merged to `main` as PR #1, `44c9e2c`, live on gpcountdown.com):**
> priority 1 and 2 below are done. Unused deps (39) and the Kimi plugins removed, lockfile
> on registry.npmjs.org, `npm audit` 0, `/favicon.ico` added, footer contrast fixed, unused template files
> deleted, broadcasters rechecked for 2027 with sources in `src/data/broadcasters.ts`. Bug 1 (share dialog
> motion) turned out not to exist: the dialog has no zoom or slide, only the overlay fades. Build, lint
> and 85 tests pass. Sections 6, 7 and 13 are kept as the audit found them, marked where now fixed.
> Jolpica still had 0 races for 2027 on 12 Dec.
>
> **Update 12 Dec 2026 (merged to `main` as PR #2, live):** priority 3, the lights-out reaction
> game, is built as `src/features/lightsOut/` with a new `reaction` share card (see PROJECT_STATUS.md).
>
> **Update 12 Dec 2026 (PR #3):** the app now has three pages: home, `/store` ("Coming soon.") and
> `/lights-out` (the reaction game, moved off the home page). `pageFor()` in `src/lib/routes.ts` picks
> the page by path, with no router library; `vercel.json` rewrites both paths to `index.html`. Any new
> page needs a rewrite there too. How to watch is compacted, and `/#section` links land correctly.

---

## 1. Purpose and vision

GPCountdown is an independent, premium Formula 1 fan site run by Kiran (solo founder, not a professional developer). Today it is a single-page F1 countdown, schedule, how-to-watch and standings site with a share-card engine and a race-week playlist.

Longer-term vision (reported, from Kiran's planning chats and the 21 Nov 2026 board memo):
- Grow from a countdown into a premium F1 fan destination and motorsport media brand (X @rayontrack, Instagram, YouTube).
- Phased plan: 0 fix the data → 1 public launch (domain, analytics, legal, SEO) → 2 posters and community (countdown poster by pre-season testing, 24 to 27 Feb 2027; prediction poster by round 1, Bahrain 14 Mar 2027) → 3 earning (affiliate links in How to Watch, ads only after ~10k monthly visitors, hosting on a commercial-allowed plan) → 4 installable web app (PWA, race-start reminders) → 5 store apps via Capacitor, only if phase 4 targets are hit.
- Soft launch Dec 2026, big launch at pre-season testing (24 Feb 2027).
- Low running costs: no paid services or new dependencies without Kiran's approval.

## 2. Production status (verified)

| Item | State |
|---|---|
| Live site | https://gpcountdown.com |
| Vercel team / project | `kirandandge5301s-projects` (`team_EkBZexEWJGvnQfqy6qgJpfGm`) / `f1-countdown` (`prj_6VNQIHitFs1hXukVFAeE9UjWic01`), framework Vite, Node 24.x |
| Current production deployment | `dpl_Et1czAogPujdHoMPeCAzVcqEg6t1`, READY, built from `main` @ `e00e657` |
| Domains | `gpcountdown.com` (primary); `www.gpcountdown.com` and `f1-countdown-pearl.vercel.app` 308-redirect to it; all verified |
| Deploys | Git-connected: every push to `main` deploys to production; feature branches get preview deployments |
| Deployment protection | Vercel login (SSO) protects every deployment except custom domains, so preview links need Kiran's Vercel login |
| Runtime errors | None in the last 7 days (it is a static site with no server functions) |
| Recent deploy history | Every deployment listed (12 most recent, 11 to 12 Dec) is READY; no failed builds |
| Search Console | Domain property verified by a DNS TXT record in Vercel (reported: keep that record) |

I could not open gpcountdown.com directly from this workspace (the network here blocks it), so the page itself was not visually checked in this audit.

## 3. Stack and architecture

### Stack (verified from `package.json` and build)
- **Vite 7** + **React 19** + **TypeScript 5.9**, single-page app, no router (sections on one page with `#` anchors).
- **Tailwind CSS 3.4** with CSS variables for theming (`src/index.css`), `tailwindcss-animate`.
- **Radix Dialog** (one shadcn component left: `src/components/ui/dialog.tsx`, used by the share dialog), `lucide-react` icons, `zod/mini` for validating the playlist content file, `clsx` + `tailwind-merge`.
- **Vitest** (dev only) for tests.
- No backend, no database, no server functions. All data is fetched in the browser from public APIs.
- Self-hosted font: Instrument Serif Italic (`public/fonts/`, OFL licence) for share cards. UI uses system fonts.

### Folder map
```
index.html                 Head: title, meta, Open Graph/Twitter tags, canonical, schema.org, inline SVG favicon
.env.production            VITE_SITE_URL only (public site address, not a secret; committed on purpose)
vite.config.ts             '@' alias, dev-only share-sample export endpoint, __SITE_URL__ injection, kimi inspect plugin (dev)
CLAUDE.md                  Rules for Claude Code (workflow, data, design, costs) — binding
PROJECT_STATUS.md          Running changelog: Done / Accepted / Later / Needs a decision / Known bugs
tech-spec.md               ORIGINAL design spec from the Kimi build — OUTDATED (see tech debt)
docs/share-cards/          Brief, research, plan, daily runbook (DAILY-UPDATE.md), API fixtures, sample PNGs
docs/link-preview/         Source pages + redraw command for og.png and apple-touch-icon
public/content/race-weeks.json   Editorial content: weekly playlists, taglines, off-week messages
public/playlists/          Playlist covers (same-origin so canvases can export)
public/og.png, apple-touch-icon.png, robots.txt, sitemap.xml
src/
  App.tsx                  Providers (Theme → Timezone → Data) + Header, sections, Footer; /?studio loads Card Studio lazily
  main.tsx                 Entry
  index.css                Theme tokens (dark/light), motion tokens (150/300/500ms, one ease-out, 60ms stagger), keyframes, reduced-motion rule
  context/
    DataContext.tsx        Loads calendar + standings, live/hero state, 15-min background refresh, refresh on tab return, season rollover, saved-calendar fallback
    TimezoneContext.tsx    Selected IANA zone, persisted; GMT fallback if the browser can't report one
    ThemeContext.tsx       Dark/light, persisted
  services/
    openf1.ts              OpenF1 + Jolpica fetching, matching by start time (never by name), round numbers, cancelled-session filtering, hero state, next race, standings
    qualifying.ts          Jolpica qualifying results for the share card
    calendarCache.ts       Last good calendar in localStorage (max 30 days), shown labelled "as of …"
  sections/                NextRaceSection (hero), ScheduleSection, HowToWatchSection, StandingsSection
  components/              Header, Footer, CountdownDisplay, SessionCard, ExpandableRaceCard, RaceInsight, BroadcastCard,
                           CalendarErrorCard, StaleCalendarNotice, SectionLabel, Reveal, ui/dialog
  features/share/          Share-card engine: cardModel, layouts (N8/N7/N3), render (canvas), ShareButton, ShareDialog, Studio, share (Web Share/X/etc.)
  features/playlist/       PlaylistSection, content schema + loader, playlist state machine, embeds, site clock
  data/                    circuitInfo.ts, gp-insights.ts (editorial facts per GP), broadcasters.ts, teamColors.ts, timezones.ts
  hooks/                   useCountdown, useIntersectionObserver, use-mobile (unused)
  lib/                     motion.ts, utils.ts (cn)
  pages/Home.tsx, App.css  Leftover Vite template files, unused
tests/                     5 vitest files, 85 tests (cards, content, playlistState, services, share)
```

### Data sources and how each is used (verified in code; rules in CLAUDE.md)
| Source | Used for | Notes |
|---|---|---|
| **Jolpica** (`https://api.jolpi.ca/ergast/f1`) | Race calendar, names, round numbers, dates, cancellations; driver and constructor standings; qualifying results for the share card | Source of truth. Answers 403 to Node's default client (bot filter), so Node scripts/tests use saved fixtures. Qualifying can lag ~10 min (cache). |
| **OpenF1** (`https://api.openf1.org/v1`) | Session times only (FP1 to Race), matched to Jolpica races by start time | If OpenF1 and Jolpica disagree by more than 1 hour, Jolpica's time wins. Retries on HTTP 429. |
| **OpenF1 as fallback calendar** | Only when Jolpica has no calendar for a season (2027 today) or is down; rounds numbered by date | Documented exception. Decision (11 Dec): keep until Jolpica publishes 2027, then remove. |
| **localStorage cache** | Last good calendar, shown labelled "as of <time>" with Retry if a load fails | Calendar only; standings show an error card instead. |
| **Editorial files** (`public/content/race-weeks.json`, `src/data/*.ts`) | Playlists, taglines, off-week messages, circuit facts, GP insights, broadcasters, team colours | Never contain live facts. Content-only edits to `race-weeks.json`/`public/playlists/` may go straight to `main` after tests + build + Kiran's OK. |
| **Spotify / Apple Music embeds** | Playlist players | Load only after a tap. |

Non-negotiable data rules: never show invented, hard-coded or stale data as live; skip `is_cancelled`; never match races across APIs by name; on failure show an honest error or clearly labelled cached data.

## 4. Design language (verified in code + CLAUDE.md)
- Deep black/charcoal (`#0A0A0A`, surfaces `#111111`), white editorial type, grey secondary text (`#888888`), one restrained red `#E10600` (hover `#F21B12`). Light theme exists and is supported.
- Rounded cards, hairline borders, generous space, large headlines; premium motorsport-editorial, not a SaaS dashboard.
- Static hero grid lines and a soft red glow behind the countdown (glow breathes; grid does not move).
- Motion: CSS only, transform/opacity only, tokens in `src/index.css`, everything under ~0.6s, played once; full `prefers-reduced-motion` support (fades only, nav jumps instead of scrolling). No animation library.
- Share cards: three layouts (N8, N7, N3), Story (9:16) and Post formats, `GPCOUNTDOWN` wordmark, Instrument Serif Italic accents, contrast rules for phone-size reading.
- Hard bans: no F1, FIA or team logos and no driver photos anywhere (including share cards); no music-service logos; no album art copied by us; footer says "Not affiliated with Formula 1". No redesigns.
- Qualifying card says "fastest in qualifying", never "pole" (grid penalties make Jolpica's P1 differ from the pole-sitter).

## 5. Features

### Completed and live (verified on `main`)
1. **Hero countdown** to the next race start ("to lights out"), with "Next: Practice 1 in …"; rolling digits; LIVE NOW state during sessions; RACE WEEKEND label while live; off-season and "season complete / calendar coming soon" states; page updates itself at session boundaries.
2. **Session cards** for the race weekend with mini countdowns and a NEXT badge.
3. **Schedule**: full season, expandable race cards with sessions in the visitor's time zone, sprint badges, circuit facts and GP insights for all 24 races of 2027.
4. **Time zones**: picker with IANA zones, per-race daylight-saving offsets, GMT fallback, persisted choice.
5. **How to Watch**: per-country primary and secondary broadcaster cards (10 countries; India secondary = FanCode).
6. **Standings**: drivers and constructors from Jolpica, "After Round N" capped to finished races, "Final <year> standings" before round 1, last-updated line, error card with Retry; car number in a team-colour ring (no photos); crossfade between tabs; P1 to P3 tint.
7. **Data resilience**: background refresh every 15 min and on tab return, season rollover, saved calendar labelled "as of", honest error cards, cancelled races and sessions skipped.
8. **Share-card engine**: countdown, fastest-in-qualifying and playlist-out-now cards drawn on canvas in the browser; Story and Post; phone share sheet; desktop copy image / X / Facebook / WhatsApp / download; "Post on X" with short caption; red "Share to Instagram & X" call to action; plain share links (no utm tags).
9. **Card Studio** at `/?studio` (unlisted, watermarked, no download/share, `noindex`, blocked in robots.txt).
10. **Race-week playlist section** driven by `race-weeks.json`: current entry "after the flag" (off-season, 7 Dec 2026 to 8 Mar 2027, 33 tracks, public Spotify playlist on the separate "gpcountdown" Spotify account), off-week "Next up" countdown and hype line, horizontal track columns, tap-to-load players.
11. **Motion polish phase 1**: shared motion tokens, rolling digits, hero entrance, red rule under the race title, NEXT badge pulse, breathing glow, nav hover/active underline, one shared scroll reveal, standings crossfade.
12. **Light/dark theme**, header that fits from 320px wide, accessible names on icon buttons.
13. **SEO and link previews**: title, description, canonical, schema.org WebSite, `og:image` (`public/og.png`, date-free so it never goes stale), `twitter:card=summary_large_image`, `robots.txt`, `sitemap.xml`, home-screen icon, Search Console verified.
14. **Custom domain** gpcountdown.com with redirects from www and the old vercel.app address.

### Partial / incomplete
- **Phone test of sharing**: Instagram Story and Spotify play confirmed on Kiran's phone (10 Dec); X and WhatsApp sharing not yet confirmed on a phone (reported).
- **Link preview check**: not yet checked in Facebook's Sharing Debugger and on a phone after merge (reported).
- **OpenF1 fallback calendar for 2027**: works, but is a temporary exception to the data rule; remove once Jolpica publishes 2027.
- **`race-weeks.json`** holds only the off-season entry; race-week entries for 2027 still to be written before Bahrain.

### Planned / under consideration (from planning docs; not started)
- **Lights-out reaction game** (Phase 2 of the 12 Dec motion plan): lazy-loaded, 5 lights, random hold, false-start detection, personal best in localStorage, shareable result card via the existing share engine.
- **Circuits** (Phase 3, data first): circuit outlines built once offline from real OpenF1 location data (never hand-drawn), then a draw-on animation, circuit explorer with verified stats, maybe a world map.
- **Five start lights** animation above the hero (suggested 12 Dec, not in phase 1).
- Visitor analytics (decided: turn on after launch / first days of the season; simplest is Vercel Web Analytics, free tier, no cookie banner).
- Per-race link-preview image (needs a server function), animated countdown video, playlist archive page, fan "my pick for pole" / prediction cards, privacy page (mentions Spotify and Apple Music embeds).
- Board-memo phases: countdown poster for testing, prediction poster for round 1, affiliate links in How to Watch, PWA with race-start reminders, store apps later.

### The 24-feature list
Kiran's message of 12 Dec says a 24-feature list was reviewed. **This audit could not find that list** in the repo, the older claude.ai project, or the Claude Code session messages it could read. Only the 12 Dec "Premium Motion Design" 16-item prompt is documented (in the older project's `MOTION-PLAN-2026-12-12.md`).

**Explicitly excluded by Kiran (12 Dec 2026), do not build:**
1. Tachometer / countdown gauge
2. Moving car marker around the circuit
3. Timezone transition animation
4. Spotify artwork and playlist interactions
5. Moving background grid and atmosphere
6. Magnetic 3D cards
7. Full-screen cockpit mode
8. Session-aware visual experience
9. Genuine live telemetry dashboard

**Also dropped earlier (12 Dec motion plan):** a second share-card generator (one is already live), sector colours (no sector/timing data, would look like fake live timing), cursor light reflection, page transitions (single page), standings count-up / fake position animations, the `motion` npm package.

**All other items on the 24-feature list remain under consideration.** To map them against what's built, the full list is needed (see "Open questions").

## 6. Known bugs and issues (verified unless marked)

PROJECT_STATUS.md says "None known right now". This audit found these (none break the live site):

| # | Issue | Severity | Notes |
|---|---|---|---|
| 1 | Share dialog ignores reduced motion | Not a bug | Checked 12 Dec: the dialog has no zoom or slide classes, only the overlay fades; the stale PROJECT_STATUS item was removed. The grey Share button's press shrink now respects reduced motion (`fix/housekeeping`) |
| 2 | `/favicon.ico` returns 404 (reported 11 Dec) | Low | Fixed on `fix/housekeeping`: `public/favicon.ico` (red dot, 16/32/48 px) |
| 3 | Footer text contrast | Low (a11y) | Footer uses `--text-tertiary` `#444444` on `#0A0A0A`, about 1.9:1, well below the 4.5:1 guideline; this is the "Not affiliated with Formula 1" line. Fixed on `fix/housekeeping` (secondary text colour, about 5.6:1) |
| 4 | Broadcaster data has no "checked on" date | Medium before 2027 | TV rights change by season; only India was re-checked (19 Nov 2026). Rechecked all 10 on 12 Dec (`fix/housekeeping`): US, Canada, Brazil, Japan and the UK second card corrected; F1 TV Pro in FR/DE/BR and India/Canada after 2026 still unconfirmed |
| 5 | Stale "needs action" in the Claude Code session "Motion polish (Phase 1) on feature/motion" asks to merge `feature/share-button` | Info | Already merged (`3ff3de8` is on main); ignore that prompt |

Accepted for v1 (won't fix; see PROJECT_STATUS): "Final" label timing, short "After Round N" lag after a race, next-season load can take up to 15 min after the final race, saved copy covers the calendar only, "Times shown in …" line uses today's offset, team colours are approximations (Audi, Cadillac picked by Claude), qualifying card can be ~10 min late.

## 7. Technical debt (verified)

1. **`tech-spec.md` is outdated**: describes Tailwind v4, static JSON data, no shadcn, old animation table. Either update or mark as historical.
2. **`README.md` is the Vite template**; `info.md` is Kimi's setup note (Tailwind 3.4 / Node 20). Package name is still `my-app`.
3. _(fixed on `fix/housekeeping`)_ **Unused files**: `src/pages/Home.tsx`, `src/App.css` (template), `src/hooks/use-mobile.ts`.
4. _(fixed on `fix/housekeeping`)_ **~40 unused dependencies** left from the deleted shadcn kit: most `@radix-ui/*` (only `react-dialog` is used), `react-router`, `recharts`, `react-hook-form`, `@hookform/resolvers`, `cmdk`, `date-fns`, `embla-carousel-react`, `input-otp`, `next-themes`, `react-day-picker`, `react-resizable-panels`, `sonner`, `vaul`, `class-variance-authority`. They don't ship to visitors (unused code is dropped from the bundle) but slow installs and add audit noise.
5. _(fixed on `fix/housekeeping`)_ **`npm audit`: 20 advisories** (1 critical, 14 high). Almost all are in build/dev tools (vite, rollup, postcss, eslint deps). Two direct runtime deps: `react-router` (unused, remove) and `zod` (used only to validate our own JSON file; upgrade). None is exploitable through the static live site as far as this audit can tell, but vite/postcss should be upgraded.
6. _(fixed on `fix/housekeeping`)_ **Lockfile mixes registries**: 119 of 549 packages resolve to `registry.npmmirror.com` (from the Kimi template). Installs from environments that block that mirror fail; this audit had to install with `--replace-registry-host=always`. Regenerating the lockfile against registry.npmjs.org fixes it.
7. _(fixed on `fix/housekeeping`)_ **`kimi-plugin-inspect-react`** Vite plugin still loaded (dev tooling from the Kimi build; nothing of it appears in the production bundle).
8. **Node versions differ**: Vercel builds on Node 24.x; `info.md` says Node 20; no `engines` field in `package.json`.
9. **Browserslist data 12 months old** (build warning).
10. **Vercel Hobby plan is non-commercial** (reported from the board memo): before affiliate links or ads, move to Pro or a host that allows commercial use.
11. **Main JS bundle 332.9 kB (100.4 kB gzipped)**, share dialog and canvas renderer already split out. Fine today; watch it when adding the game or circuits.

## 8. Build, lint, tests (verified in this audit on `e00e657`)
- `npm run build` (`tsc -b && vite build`): passes, no TypeScript errors.
- `npm run lint`: clean, 0 errors, 0 warnings.
- `npm test`: 5 files, **85/85 tests pass**.
- Dev server: `npm run dev` → http://localhost:3000.

## 9. Branches and recent history (verified)
- `main` @ `e00e657` = production. Tag `v1.0-launch-candidate` @ `c265439` (3 Jun 2026).
- Remote branches `feature/circuit-facts` (`9b926e4`), `feature/link-previews` (`8bcfcc5`), `feature/motion` (`04a4fa0`) are **fully merged** into main (0 commits ahead). Safe to delete when Kiran agrees.
- 154 commits total. Timeline:
  - **31 May to 3 Jun 2026**: Kimi-generated site uploaded and edited through GitHub's web editor; OpenF1 calendar, insights, expandable schedule.
  - **19 Nov 2026**: first audit; standings moved to Jolpica; India broadcaster → FanCode; PROJECT_STATUS.md added.
  - **21 to 25 Nov 2026**: CLAUDE.md; five-step data fix (round numbers, season rollover, honest errors instead of the static fallback, time-zone display, live state); Jolpica as calendar source; cancelled sessions; auto-refresh; saved calendar; driver photos removed; v1 polish and closeout.
  - **25 Nov to 8 Dec 2026**: share cards stages 0 to 5, playlist section, launch of share cards.
  - **10 to 11 Dec 2026**: Spotify player fixes, playlist moved to the gpcountdown Spotify account, Post on X, hero counts to lights out, shadcn kit deleted, link previews, circuit facts for all 2027 races.
  - **12 Dec 2026**: domain gpcountdown.com, playlist re-sort, search basics + Search Console, motion polish phase 1, red share button, PROJECT_STATUS update.

## 10. Deployment and environment variables
- Only env var in the repo: `VITE_SITE_URL` (in `.env.production`, public value, intentionally committed). Used for share links, X captions, link-preview tags (`__SITE_URL__` placeholder in `index.html`) and the address on share cards. Default in `vite.config.ts` is the same domain.
- No API keys are used: Jolpica and OpenF1 are public, keyless APIs.
- Vercel project env vars were **not** read in this audit (values must never be printed or copied; list names only if needed).
- Deploy = push to `main`. Preview = push a branch (preview URL is behind Vercel login).

## 11. Working rules (Kiran's, combined)
From `CLAUDE.md` (binding for Claude Code) and Kiran's 12 Dec brief:
- Existing codebase is the source of truth. Don't rebuild working features. Don't overwrite work without understanding why it exists. Preserve existing design decisions; no redesigns.
- One task per session; new branch per task (`feature/<name>` or `fix/<name>`) off the latest `main`.
- **Never commit, push or merge without Kiran's approval.** Show the diff first.
- Run `npm run build` (and `npm test`, `npm run lint`) before showing a diff. No new TypeScript errors. Test before committing.
- After each approved task, update PROJECT_STATUS.md.
- Don't touch files outside the task; mention other needed changes instead.
- No paid services, no new libraries without asking. Avoid unnecessary dependencies.
- Never fabricate or present stale data as live. Protect env vars and keys.
- Explain significant architectural decisions in plain language.
- End replies with `npm run dev` → http://localhost:3000, the live site https://gpcountdown.com, and any preview link.
- Race-weekend code freeze (reported): no code changes during race weekends; content-only updates excepted.
- Rhythm from the board memo: at most one feature a month in season.

## 12. Where the work happens
- **This channel ("gpcountdown")** is now the permanent planning workspace. It can read the public GitHub repo and Vercel (read-only), but has **no GitHub write access**; commits go through Kiran's Claude Code sessions on his laptop, or GitHub connected here.
- Kiran's Claude Code sessions (on his laptop): "Switch the Drivers and Constructors standings to the Jolpica API…" (main session, largest context, last action: share button merged and live), "Motion polish (Phase 1) on feature/motion", "Circuit facts for all 2027 races", "Link previews (og:image) for shared links". Two sessions share the standings title.
- Older planning lives in the claude.ai project "Build and improve my F1 website…" (AUDIT, NEXT-STEPS, BOARD-MEMO, CEO-PLAYBOOK, SITE-V1-FINISH-LINE, SHARE-CARDS-BRIEF, MOTION-PLAN).

## 13. Recommended next priorities

**Now (off-season, before testing on 24 Feb 2027):**
1. **Housekeeping pass (one small branch, no visible change)**: regenerate the lockfile on registry.npmjs.org; remove unused deps and template files; upgrade vite/postcss/zod; add a real `/favicon.ico`; fix footer contrast; respect reduced motion in the share dialog; update or archive `tech-spec.md` and README; delete the three merged branches. Lowers risk before every later feature.
2. **Pre-season data readiness**: recheck all 10 broadcaster entries for 2027 (dated); write 2027 race-week entries in `race-weeks.json`; watch for Jolpica publishing 2027 and then remove the OpenF1 fallback calendar (already decided); confirm X and WhatsApp sharing on a phone; Facebook Sharing Debugger check.
3. **Lights-out reaction game** (the agreed Phase 2): self-contained, lazy-loaded, no live data needed, reuses the share engine, gives fans a reason to visit in the off-season.

**Next (Feb to Mar 2027):** analytics switched on around launch (Vercel Web Analytics, free); privacy page; countdown poster for testing and prediction/pick cards for round 1 (share-engine card types).

**Later:** circuit outlines from real OpenF1 data → circuit explorer; per-race preview images (needs a server function, check costs); playlist archive; PWA with reminders; affiliate links only after moving to a commercial-allowed plan.

Excluded features (section 5) stay out unless Kiran reverses that decision.

## 14. Open questions for Kiran
1. **The full 24-feature list**: please paste it into this channel so the 15 items still under consideration can be mapped to what's built and prioritised.
2. Should the merged branches (`feature/circuit-facts`, `feature/link-previews`, `feature/motion`) be deleted?
3. Committed to the repo root on `fix/housekeeping` (12 Dec); goes to `main` with that branch.
