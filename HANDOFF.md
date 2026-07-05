# Nebula Cruise — Session Handoff

> Read this top to bottom before touching anything. Updated after the v2
> modernization (Vite + React + TypeScript + Tailwind).

## What this is
An immersive hyperspace web toy: CSS 3D tunnel + canvas warp-streak starfield +
procedural Web Audio engine + galaxy backdrop picker (built-ins, NASA search,
bring-your-own).

- **Live:** https://nebula-cruise.vercel.app (auto-deploys from `main` on Vercel)
- **Repo:** `markusweldon/nebula-cruise`
- **Default branch:** `main` (this is what deploys)
- **Run locally:** `npm install && npm run dev`
- **Verify:** `npm run build && npm run test:e2e` (Playwright, NASA stubbed —
  29 checks covering engage, warp ramping, all themes, persistence, the picker
  end-to-end, mobile viewport, reduced-motion)

## v2 modernization (this session)
Full rewrite from the zero-dependency static page to **Vite 7 + React 19 +
TypeScript + Tailwind 4**, by owner request. The engines were ported 1:1 (same
algorithms): `src/engine/starfield.ts`, `src/engine/audio.ts`,
`src/engine/tunnel.ts` (WAAPI `playbackRate` speed control). UI redesigned as
glassmorphic components in `src/components/`. `vercel.json` points the
existing Vercel project at the Vite build (`npm run build` → `dist/`).

**Behavior preserved:** localStorage keys (`nebula.theme`, `nebula.sound`,
`nebula.galaxies` — old visitors keep their data), keyboard shortcuts, warp-25
jump whoosh w/ hysteresis, tab-hidden pause, reduced-motion gentle drift,
never-`~orig` NASA asset rule, 12-per-page galleries.

## The mobile picker saga (context for any regression)
1. **v1 crash:** opening the picker on a phone reloaded the tab — renderer OOM
   (NASA gallery decoding on top of the live 10-wall 3D scene + starfield).
   Fixed by freeing wall textures + stopping the starfield while the picker is
   open.
2. **v1 glitches after that fix:** hard texture pop (fix used `display:none` →
   cancelled animations → warp speed reset), keyboard shove (search autofocus
   on mobile), texture pop-in on apply, grid layout jumps, scroll chaining.
3. **v2 fixes (current):** the stage *fades* out (`.dimmed`), then frees
   textures + pauses animations (`.freed` — pause, never `display:none`, so
   `playbackRate` survives); textures are `decode()`d before they're applied or
   revealed; no autofocus on coarse pointers; skeleton tiles keep the grid
   height stable; native `<dialog>` + `overscroll-behavior: contain` + body
   scroll lock. All asserted in `tests/e2e.mjs`.

## Environment notes for future sessions
- This sandbox **cannot reach the live site** (egress proxy 403s it; the
  Vercel MCP fetch tool is approval-gated). Owner confirms live behavior.
- npm registry **is** reachable; headless Chromium lives at `/opt/pw-browsers`
  (`PLAYWRIGHT_BROWSERS_PATH` is preset) — `npm run test:e2e` just works.
- The NASA API is unreachable from the sandbox; the e2e suite stubs it. Real
  API behavior must be checked on live.

## Open items
- [ ] Owner to verify v2 on live after deploy (especially the picker on a real
      phone — the original crash report was mobile).
- [ ] Stale branch `origin/claude/project-review-plan-lp59ev` still exists;
      deleting it needs the GitHub UI or a push from the owner's machine
      (blocked from this environment).
