# 🚀 Nebula Cruise

Dive into the vastness of space with Nebula Cruise — an immersive hyperspace-jump journey through the cosmos. Take the captain's seat, throttle up, and watch the galaxy streak past.

🛰️ **Live demo:** https://nebula-cruise.vercel.app

![Nebula Cruise](./public/images/nebula-cruise-screenshot.jpg)

## ⚠️ Warning

If you have a history of epilepsy, light sensitivity, or motion sickness, please be cautious. The animation contains fast-moving, flashing visuals. Nebula Cruise starts paused behind a "press to engage" screen and honours your system's reduced-motion setting — but always view in a safe environment.

## 🌌 What it is

A CSS 3D "hyperspace tunnel" wrapped in a canvas warp-streak starfield, with a
fully procedural Web Audio engine and swappable galaxy backdrops — pick a
built-in, search NASA's public-domain library, or bring your own image.

## 🚀 Features

- 🌀 3D CSS hyperspace tunnel with a seamless loop; speed scales live via the
  Web Animations API `playbackRate`, so the warp slider ramps with zero snaps
- ✨ Canvas **warp-streak starfield** — gentle dots at low warp, full
  light-lines at high warp, tinted to match the selected galaxy
- 🔊 **Procedural engine** (Web Audio): a deep roar that scales with speed,
  plus a **hyperspace jump whoosh** when you punch past ~warp 25
- 🎨 **Galaxy picker** — 9 built-in backdrops, a NASA **Discover** gallery
  (search + pages, no API key), add-by-URL, or add-by-file; custom galaxies
  persist in your browser
- 🎛️ Speed via slider or keyboard (↑ ↓ speed · M sound · F fullscreen)
- 📱 Mobile-friendly, fullscreen, `prefers-reduced-motion` aware, and pauses
  itself when the tab is hidden

## 🛠 Stack & development

Vite · React 19 · TypeScript · Tailwind CSS 4 · Playwright (e2e) — deployed on
Vercel from `main`.

```bash
npm install
npm run dev        # local dev server
npm run build      # typecheck + production build (dist/)
npm run preview    # serve the production build
npm run test:e2e   # headless end-to-end suite (NASA API stubbed)
```

## 🗺 Layout

| Path | Role |
|------|------|
| `src/App.tsx` | Controller: speed, themes, sound, picker handoff, shortcuts |
| `src/engine/` | Imperative cores: tunnel rate (WAAPI), starfield, audio synth |
| `src/components/` | Overlay, controls bar, galaxy picker dialog, tunnel walls |
| `src/lib/` | Galaxy catalog, NASA API client, storage, URL sanitizing |
| `public/images/` | Built-in galaxy textures |
| `tools/gen-galaxies.js` | Node generator that renders the built-in nebula PNGs |
| `tests/e2e.mjs` | Playwright suite run by `npm run test:e2e` |

To add a built-in galaxy: drop an image in `public/images/`, add an entry to
`src/lib/galaxies.ts` (id, name, texture path, accent + track colours), done.
Or skip the code entirely and use the ＋ button in the app.

## 🙌 Credits

- 🌌 Classic galaxy texture ("Blue and purple space galaxy") by **sololos**
- 🛰 Discover gallery imagery courtesy of the
  [NASA Image and Video Library](https://images.nasa.gov) (public domain)

## 📜 License

Open source under the [MIT License](LICENSE).
