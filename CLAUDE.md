# Karthik Periasamy — portfolio site

Personal single-page portfolio for Karthik Periasamy. Live at https://karthikperiasamy.com (www and
karthikperiasamy.vercel.app both 308 to it: www in Vercel's domain settings, vercel.app in `vercel.json`),
deployed by Vercel from `main` of github.com/kp7thebest/Karthik_Periasamy_portfolio.
Background and design history: `docs/HISTORY.md` (read it before proposing big redesigns).

## Build — never hand-edit index.html
- `index.html` at the repo root is a **generated**, fully self-contained file (~2 MB): CSS, JS, the
  Rafale GLB and the five photos are all inlined as text/base64. Only three.js r128 comes from cdnjs,
  and fonts from Google Fonts.
- Edit files in `src/`, then run `python3 build.py` (writes `./index.html`). Commit both.
- `build.py` fills placeholders in `src/page.html`: `<!--STYLE-->`, `<!--SCRIPTS-->`, `<!--ICON_*-->`,
  `<!--INTERESTS-->` (rows defined in build.py's `INT` list), `<!--PHOTOS-->` (`PH` list, captions),
  `<!--SVG0..3-->` (project figures, from `src/svgs.txt`, split on `\n=====\n`).
- Script order in the page: `app.js`, `text.js`, GLTFLoader, `window.RAFALE_B64=…`, `intro.js`.

## Files
- `src/page.html` — markup: loader, rail (sidebar), mobile pill + drawer, intro `#top` (sticky
  `#stage`, canvas `#jet`, HUD, 4 `.phase` text blocks with `data-in`/`data-out`), then `main.site`
  sections `#about #interests #experience #projects #skills #education #contact`, footer with CC BY credit.
- `src/style.css` — four sky themes as token sets: `:root` (midday, the no-JS default) and
  `[data-sky="morning"|"golden"|"night"]`. Token names are kept from the old dark theme: `--ember` is the
  text-safe accent, `--hi` its bright form for large type, `--ice` the data colour, `--sky1..3` the gradient.
  No literal colours outside the token blocks (tints use `color-mix`). Fonts Anybody (display, variable
  wdth+wght), Archivo (text), IBM Plex Mono. Rail 248px ≥1024px.
- `src/app.js` — loader (honest milestones via `window.BOOT.mark`), glyph-field loader canvas,
  intro copy/HUD, the intro **hold**, rail/active section, reveals, count-ups, tabs, experience
  timeline, photo strip drag, wafer die-map drawing, IST clock.
- `src/intro.js` — three.js scene: camera path `KEYS` (CatmullRom, eased), afterburners, airflow
  streaks, fly-by. Smoothed progress `pS`, speed-capped so the full flight takes ≥ ~3.2 s.
- `src/text.js` — pretext-style features: About copy reflowed line-by-line (canvas `measureText`)
  around a draggable wafer; Contact headline letters change weight/width under the pointer (desktop).
- `assets/` — `rafale.glb`, `vendor/GLTFLoader.js` (three r128), `photos/1–5.jpg`.
- `og.jpg` (link preview, made by `node tools/og.mjs` after a build) and `apple-touch-icon.png` sit at the root,
  so they are deployed. So do `favicon.svg`/`favicon.ico` (Google Search can't use a data: favicon; it needs a crawlable
  file, SVG or a multiple of 48px), `robots.txt`, `sitemap.xml` and `karthik-periasamy.jpg` (copy of photos/3, the
  Person `image` in the JSON-LD).
- **Search**: canonical, `og:url`, `og:image`, sitemap and JSON-LD (`@graph`: WebSite + ProfilePage + Person with
  `sameAs` LinkedIn/GitHub) all use https://karthikperiasamy.com/ with no www. Keep the name first in `<title>`,
  the `<h1>` and photo alts. All page text sits in the first ~80 KB of index.html (the base64 comes after), well
  inside Googlebot's fetch limit; keep big inlined blobs below the content.
- **Analytics**: Vercel Web Analytics (Hobby, cookieless, no consent banner needed), enabled in the project's Analytics
  tab; `page.html` loads `/_vercel/insights/script.js` only on https. Apollo/Factors/GA were considered and skipped
  for now (cookies → consent banner; company-from-IP data is thin for a student portfolio).
- `tools/check.mjs` — Playwright check (rush-scroll test, every section, overflow, project-figure fit at
  1024px, console errors, then every sky: intro, two flight stops, About/Projects/Skills).

## How the tricky parts work (don't break these)
- **Sky follows IST**: a head script in `page.html` sets `<html data-sky>` before first paint from UTC+5:30
  (night <05:30, morning <10:00, midday <16:30, golden <19:00, then night) and fires `sky:change`; the IST clock
  re-checks every 30 s. `?sky=morning|midday|golden|night` forces one (previews, check.mjs). Canvases read
  tokens: the loader glyphs, the wafer (redrawn on `sky:change`) and `intro.js` (fog, lights, streaks; the
  afterburner glow is additive only at night, because additive vanishes on a pale sky). The three.js canvas
  is transparent, so the sky itself is CSS on `#stage`.
- **Sky details**: clouds are three CSS layers per `.clouds` (stage + fixed in `.site`), drifting with a CSS
  animation and moved by `translate` from JS (scroll on the page, flight progress in the intro). Contrail
  dividers are `.sec + .sec::before/::after`, started by `.flown`. The rail altimeter descends FL400 → touchdown
  with page progress. Boarding-pass cards cut their notches with a mask at `var(--pad) + 44px` — keep `.bp` 44px tall.
- **Loader**: progress only advances on real milestones: dom .12 → fonts .32 → three .52 →
  model .9 → first rendered frame 1.0. Min 1.3 s, 7 s failsafe, then a clip-path wipe and a
  `boot:done` event. `html.loading` blocks scrolling (plus wheel/touchmove `preventDefault`, because iOS
  ignores overflow:hidden). The loader canvas types the Rafale planform in monospace glyphs, tail→nose,
  checklist type/renderer/airframe/afterburner, afterburner plume at 100%, dissolves on exit.
- **Intro hold (first visit)**: after `boot:done`, `html.held` turns native scroll off; wheel, touch
  and keys move a virtual progress `vT` (`nudge()`), and the page is `scrollTo`'d to match. It releases when
  `vT ≥ .999` **and** the jet's own progress ≥ .985. Rail/link clicks (`jumpTo`) release immediately;
  deep links (`/#projects`) and prefers-reduced-motion skip the hold. Why: Safari momentum ignores
  `scrollTo` pull-backs, so a "gate" approach failed.
- **`body{overflow-x:clip}` — must stay `clip`, never `hidden`.** With `hidden`, whenever `html` is
  overflow:hidden (loader/hold) the body becomes its own scroll container, the sticky stage stops
  sticking and the intro scrolls away → blank screen. This was the "blank area" bug.
- Phase copy and HUD follow the jet's smoothed progress (`window.setIntroAnim(pS)`), not raw scroll.
  FL readout climbs 000 → 400 (Rafale cruise) across the intro.
- **About reflow**: `text.js` measures words once with canvas (font string from computed style), then
  lays out lines around the circle each frame. Lede must stay plain `font-weight:480`, no
  letter-spacing/variation settings, or canvas widths won't match the DOM. Text uses only the wider side of
  the circle unless both sides are ≥ max(200px, 30% of the width). Wafer is **still by default**; a tap toggles
  drift, letting go after a drag starts the drift. Phones keep the wafer inside the column.
  Originals stay as `.sr-only` paragraphs for screen readers.
- **Stats**: figures sized from the row (`.stats{container-type:inline-size}`, `5.9cqi - 11.5px`,
  `11.8cqi` under 860px) so "99.78%" fits; `%`/`+` are small top-aligned ice marks.
- Mobile: no horizontal overflow (the turning wafer canvas needs `contain:paint`); h2 descenders need the
  `padding-bottom:.16em` reveal-mask fix; photo strip uses `scroll-padding-inline`.

## Verify before saying something is fixed
1. `python3 build.py`
2. `node tools/check.mjs` (desktop + mobile). Expect: `held` true during the rush, scroll pinned at
   the intro end until FL reads 400, then released; `scrollWidth == innerWidth`; no errors.
3. **Open the screenshots and look at them** — especially `*-rush*.png` (jet must be visible, not a
   blank screen). A past "fix" passed every numeric check while the screen was blank.
4. Test in Safari too when touching scroll/loader code (trackpad momentum behaves differently).

## Deploy (push only as kp7thebest — never the NuCurrent account)
```bash
git config user.name "kp7thebest"
git config user.email "karthik.lal.periasamy@gmail.com"
git remote set-url origin https://kp7thebest@github.com/kp7thebest/Karthik_Periasamy_portfolio.git
python3 build.py && git add -A && git commit -m "…" && git push
```
- Check `git log -1 --format='%an <%ae>'` before pushing. If a push asks for credentials, use username
  `kp7thebest` and a kp7thebest fine-grained token (Contents: read/write on this repo).
- Vercel project `karthik-periasamy-portfolio` (team "KP's team"). Domain karthikperiasamy.com was bought
  through Vercel (Nov 2026), DNS on Vercel. The bare domain is the primary; `www` redirects to it (set in Settings → Domains). If the domain shows "No Deployment"
  or an old version after a push, promote the newest Production deployment (Deployments → ⋯ → Promote to
  Production); the domain was once attached by hand and may not follow pushes automatically.
- `.vercelignore` keeps `src/`, `assets/`, `tools/`, `docs/` and this file off the live site.
- `vercel.json` rewrites `/about.html` to the page: Karthik shares that address (it was the old multipage
  About page). Keep the rewrite; it must keep working. The other old pages redirect to their sections
  (`/work.html` → `/#experience`, `/projects.html` → `/#projects`).

## Content rules
- Keep the actual content (experience, projects, education text) unless Karthik asks to change it.
- Current facts: wireless power engineering intern at NuCurrent (GenA platform), Bengaluru, Karnataka;
  B.E. (Hons.) ECE + M.Sc. (Hons.) Mathematics, BITS Pilani 2022–2027; interests end "…aviation,
  music, football and cricket."; personal email karthik.lal.periasamy@gmail.com.
- Keep the Rafale CC BY credit (model by ALI1388 on Sketchfab) in the footer.
