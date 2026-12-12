# Link preview image and home-screen icon

When someone pastes the site's link into WhatsApp, X, iMessage or Facebook, those apps read the
`og:` tags in `index.html` and show `public/og.png` (1200×630) as the picture.
`public/apple-touch-icon.png` (180×180) is the icon a phone uses when the site is added to the home screen.
`public/icon-192.png` (192×192) is the site icon search engines can show next to results; `public/favicon.svg`
and `public/favicon.ico` are the tab icons. All are the same red dot.

The PNG pictures are drawn from the HTML files in this folder. The preview image holds no dates, numbers or race
names on purpose: it never changes, so it can never go out of date.

The link in the tags comes from `VITE_SITE_URL`, set to `https://gpcountdown.com` in
`.env.production` (and the same default in `siteUrl` in `vite.config.ts`). The old
`f1-countdown-pearl.vercel.app` and `www.gpcountdown.com` forward to it (308, set in Vercel → project
→ Settings → Domains).

## Redrawing (Windows, Microsoft Edge, from the project folder)

```powershell
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$dir = (Resolve-Path docs\link-preview).Path
& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --virtual-time-budget=8000 --window-size=1200,630 --screenshot="$PWD\public\og.png" "file:///$dir\og-image.html" | Out-Null
& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=180,180 --screenshot="$PWD\public\apple-touch-icon.png" "file:///$dir\apple-touch-icon.html" | Out-Null
& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=192,192 --screenshot="$PWD\public\icon-192.png" "file:///$dir\icon-192.html" | Out-Null
```

(`| Out-Null` makes PowerShell wait for each picture to finish before starting the next. Close Edge
first if a picture doesn't appear.)

The preview uses Inter Tight from Google Fonts, so redraw while online. Keep `og.png` under 300 KB.

After the change is live, apps keep their old copy of a preview for a while. To refresh it:
Facebook Sharing Debugger (https://developers.facebook.com/tools/debug/) → "Scrape Again".
