# Design history and decisions

Carried over from the original Claude chat where the site was built (Sept–Oct 2026).

## How the site got here
1. Started as a single page, then went through several redesigns.
2. Became multipage (Home / Work / Projects / About) with a graphite/steel palette and three 3D
   models: a Rafale jet (Home), a copper wireless-charging coil (Work), a wind turbine (Projects).
   Deployed through GitHub + Vercel.
3. Feedback from a friend led to: no purple "vibe-coded" look, better mobile layout, icons instead of
   text for contact, tabs for skills, a better way to show interests, a timeline with true proportions,
   "Know more" expanders, an education timeline, and a progress bar instead of a side rail.
4. **Current version (Oct 2026): back to a single page.** Coil and turbine models removed. Karthik
   asked for a "fancier" UI inspired by abatable.com, landonorris.com, igloo.inc and
   theothersideoftruth.com: an igloo-style opening (using the jet), then a calmer, informative,
   user-experience-focused page with a sidebar to pick sections once the intro is over. Content kept the same.
5. Inspiration from pretextjs.dev ("but do not overdo it"), then "use some more of the text features":
   `// section` mono tags, the About text reflowing around a draggable wafer with a live
   "reflowed in X ms · 0 DOM reads" line, and the Contact headline reacting to the pointer.
6. Fancier loader: the Rafale typed out in glyphs, a milestone checklist, an afterburner and a
   dissolving exit.
7. Fixes in the last round: wafer still by default; FL climbs to 400; stat numbers sized to fit;
   first-visit intro hold so fast scrolling can't skip the flight; `overflow-x:clip` blank-screen fix.
8. **Oct 2026: pastel sky.** The graphite theme read as drab. After rejecting darker/bolder palettes
   (navy, international orange, PCB green, roundel blue), Karthik picked a tropical pastel sky with the jet
   flying in it, and asked for the theme to follow the time of day in Bengaluru, with golden hour "more
   golden". Added: clouds, contrail section dividers, a rail altimeter that descends to touchdown at Contact,
   boarding-pass project cards, luggage-tag skill chips (all groups at once, tabs removed), postcard photos,
   accent words in headings. He declined the pointer "sun glare" idea. Also fixed the RV32I figures that
   overlapped at 1024px.

## Things Karthik cares about
- It must work well on **both desktop and phone**; he checks on a Mac (Safari and Chrome) and a phone.
- He notices polish: clipped descenders, a misaligned `%`, text overlapping, things cut off on mobile.
- He wants the intro to be *seen* — don't let it be skippable by a fast scroll.
- He wants restraint: fancy but not overdone.
- Keep the jet; the coil and turbine are gone on purpose.
- No purple. The sky palettes avoid it on purpose (the old blue/purple afterburner is now warm).

## Earlier bugs worth remembering
- Rotating square wafer canvas caused mobile horizontal overflow → `.wafer{overflow:hidden;contain:paint}`.
- "My Interests" descender clipped by the reveal mask → `padding-bottom:.16em;margin-bottom:-.1em` on h2.
- Loader note said "cleared for takeoff" at 46% → the note follows the *displayed* progress.
- Afterburner plume crossed the copy in the side profile → profile/fly-by moved to port side (camera −x),
  burn reduced in profile.
- Jet cropped on phones → portrait zoom `clamp(0.84/aspect, 1.12, 2.2)`.
- Decimating the GLB damaged the nozzle (see-through) → keep the nacelle at full resolution.
- Git: Karthik's machine was once set to his NuCurrent work identity (karthikperiasamy-nc) →
  commits must be kp7thebest / karthik.lal.periasamy@gmail.com.
- Vercel: the domain kept pointing at an old deployment → promote the newest production deployment.

## Testing notes
- Headless Chromium with SwiftShader does **not** repaint variable-font changes (font-variation-settings);
  test the Contact headline with `--disable-gpu` or in a real browser.
- Timing in headless runs is slow; the intro flight takes longer than on real hardware.
