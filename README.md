# Mohamed & Aliaa — "A Story Written in the Stars"

Wedding invitation site for **January 28, 2027 · Marseille Hall, Teachers Club (Nady El Moalemeen)**.
Vanilla HTML/CSS/JS + Three.js + GSAP/ScrollTrigger + Lenis. No build step, no framework.

## Run it

Any static server works (ES modules need http://, not file://):

```bash
python3 -m http.server 8099 --directory /Users/macx/Work/mohamed-aliaa-wedding
```

Then open http://localhost:8099. To publish, upload the whole folder to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages).

## Structure

```
index.html
src/css/main.css          visual system, layout, components
src/css/animations.css    ambient keyframes + reduced-motion rules
src/css/responsive.css    phone / tablet compositions
src/js/config.js          ← everything you'll want to edit
src/js/main.js            boot: quality tier, intro, Lenis, wiring
src/js/three-scene.js     WebGL: glass heart, rings, star dust, petals, constellation
src/js/animations.js      GSAP timelines + per-section scroll scenes
src/js/countdown.js       live countdown in Africa/Cairo time
src/js/interactions.js    cursor + sparkle trail, magnetic hovers, sound toggles, .ics calendar
src/js/audio.js           optional sound (synthesized by default)
src/vendor/               three r160, gsap 3.12.5 + ScrollTrigger, lenis 1.1.13 (served locally)
```

## The experience

1. **Opening** — a tiny golden light, star dust emerging, a rotating glass heart with two gold rings, then *"Some stories are written in the stars…"* and **Enter our story**. On click the stars burst outward in slow motion, the heart dissolves and the hero photograph opens.
2. **Hero** — names revealed letter by letter over a floral aisle photograph, then the letters float gently; a rotating "Save the date" badge; rose petals drift down in 3D.
3. **Story** — pinned three-chapter sequence with arched photo windows (clip-path image reveals, masked text, parallax).
4. **Save the date** — oversized editorial "28" with a moving gold shine and cursor tilt + live countdown (Cairo time) with gold progress dials. At zero it shows a celebration message.
5. **Venue** — Marseille Hall in an arched frame + Google Maps "Get directions" search link (no invented address or coordinates).
6. **A Little Note For You** — a wax-sealed envelope that opens as you scroll (pinned): the seal breaks, the flap lifts, the letter rises and unfolds, gold sparks.
7. **Will You Celebrate With Us?** — *Add to calendar* (an .ics file built in the browser) and *Get directions*. **No form and no guest data is collected**, as requested.
8. **Finale** — the star dust slowly writes a heart around *"The best is yet to come"*.

## Things to edit (src/js/config.js)

- `wedding.localTime` — no ceremony time was given, so the countdown targets **00:00 on Jan 28 (Cairo)**. Set e.g. `'19:00'` once confirmed.
- `audio.ambient / enter / chime` — leave `null` to use the built-in synthesized pad and chimes, or point to files in `assets/audio/`. Sound never starts before the visitor clicks, and the toggle is always visible.

## Photos

The photos are free-licensed Unsplash images loaded from `images.unsplash.com` (responsive `srcset`, lazy-loaded). They were chosen to avoid strangers' faces (hands, rings, flowers, venues) so no one mistakes models for the couple. **Swap in your own photos** by replacing the `src`/`srcset` URLs in `index.html`:

| Where | Unsplash image |
|---|---|
| Hero | https://images.unsplash.com/photo-1779308936221-89739e035a53 |
| Story 01 | https://images.unsplash.com/photo-1529634597503-139d3726fed5 |
| Story 02 | https://images.unsplash.com/photo-1529519195486-16945f0fb37f |
| Story 03 | https://images.unsplash.com/photo-1558929992-f57215da003e |
| Venue (illustrative, not the real hall) | https://images.unsplash.com/photo-1780593116478-c46838f86523 |
| Letter background | https://images.unsplash.com/photo-1570112008549-e4181988109f |
| Celebrate | https://images.unsplash.com/photo-1684244276932-6ae853774c4d |
| Finale | https://images.unsplash.com/photo-1592125661285-79820f2fdf7a |

The venue photo is a generic ballroom, not Marseille Hall. Replace it with a real photo of the hall if you have one.

## Performance & accessibility

- Pixel ratio capped (1.5 phone / 1.75 desktop) and lowered automatically if the first frames run slow; fewer particles on phones.
- Render loop and audio pause when the tab is hidden.
- `prefers-reduced-motion`: no pinning, no burst, no petals; content stays readable at rest.
- No WebGL: a CSS starfield fallback is used and the site works fully.
- If the JS libraries fail to load, the content is shown statically rather than a blank page.
