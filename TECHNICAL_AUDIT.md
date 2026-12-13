# Technical Audit — Stephen Obodai Portfolio

**Date:** 2026-12-11
**Scope:** Full repository audit (audit-only; no source changes made)
**Verification performed:** `npm run typecheck` ✅, `npm run lint` ✅, `npm run build` ✅ (fully static prerender), `npm audit` ✅ (0 vulnerabilities)

---

## 1. Architecture Summary

The codebase is small (~40 source files), well-organized, and shows genuine engineering care:

- **Layering is clean:** `data/` (content) → `components/` (UI) → `animations/` (GSAP orchestration) → `robot/` (Three.js/R3F) → `hooks/` + `lib/`. No circular dependencies.
- **The robot is driven by a singleton controller** (`src/robot/RobotController.ts`) that is completely decoupled from React. `RobotModel` reads controller state inside `useFrame` via refs — React never re-renders per frame. This is the correct architecture for this kind of scene.
- **Heavy dependencies are deferred:** Three.js/R3F load via `next/dynamic({ ssr: false })` gated behind `requestIdleCallback`, and GSAP/ScrollTrigger load via dynamic `import()` inside `Choreographer`. Neither blocks initial paint.
- **Progressive enhancement is well thought out:** the inline boot script in `layout.tsx` sets `js-anim`/`intro-seen`/`reduced-motion` classes before first paint; CSS fail-safe animations guarantee content is revealed even if the animation code never runs; `<noscript>` hides the intro overlay.
- **Cleanup is mostly correct:** `ScrollTrigger` work is wrapped in `gsap.context` and reverted; interaction listeners are all removed; `IntersectionObserver` and `matchMedia` listeners are disconnected; the intro timeline is killed on teardown.
- **WebGL fallback exists:** context probe → idle-gated mount → error boundary → `RobotFallback` SVG.

Overall this is above-average quality for a portfolio. The findings below are mostly edge cases and polish items rather than structural problems.

---

## 2. Findings

### CRITICAL

*None found.* Build, typecheck, lint, and audit all pass; there are no user-input attack surfaces (no API routes, no forms, no `dangerouslySetInnerHTML` with dynamic data).

### HIGH

#### H1 — Robot status readout goes stale (state machine transitions don't notify)

`RobotController.tick()` mutates `this.mode` directly in two places — `BOOT → sectionMode` when `eye >= 1`, and `CELEBRATE → sectionMode` when `idleTimer` hits 0 — **without calling `notify()`**.

`RobotStatus` subscribes via `useSyncExternalStore(robot.subscribe, robot.getMode)`. Since `getMode` is only re-read when `notify()` fires, the HUD can display `builder.state = boot` or `celebrate` indefinitely after the internal mode has already transitioned.

- Evidence: `src/robot/RobotController.ts` lines 128–129 (silent mutation) vs. `src/components/sections/RobotStatus.tsx` line 6.
- Fix: call `this.notify()` when `tick()` changes `this.mode` (track previous mode and compare), or move the transitions into a method that notifies.

#### H2 — `LOOK_AROUND` mode has no exit path

`look(seconds)` sets `mode = "LOOK_AROUND"` and bumps `idleTimer`, but `tick()` only checks `idleTimer` for the `CELEBRATE` exit. Nothing ever restores `LOOK_AROUND` to `sectionMode`. Today the only caller is the intro timeline (`IntroAnimation.ts:42`), which is immediately overridden by `applySection("hero", "BUILD")` at 2.3s — so it is latent, not live. Any future use (e.g., an idle-time "look around" feature) will wedge the robot in that pose permanently.

- Evidence: `src/robot/RobotController.ts` lines 98–102, 129.
- Fix: in `tick()`, treat `LOOK_AROUND` like `CELEBRATE`: `if ((this.mode === "CELEBRATE" || this.mode === "LOOK_AROUND") && this.idleTimer === 0) this.mode = this.sectionMode;`

#### H3 — Skip-intro clicks before the GSAP chunk loads are silently lost

`Choreographer` attaches the `SKIP_INTRO_EVENT` listener only **after** `await import("@/animations/IntroAnimation")` resolves. The Skip button is server-rendered and clickable immediately. On a slow connection the dynamic import can take hundreds of ms; a click in that window dispatches an event nobody hears, and the user must wait out (or endure) the full intro.

- Evidence: `src/components/intro/IntroHud.tsx` line 20 (button live at hydration) vs. `src/components/intro/Choreographer.tsx` lines 15–33 (listener attached post-import).
- Fix: have `IntroHud`'s click handler also set a `sessionStorage`/module flag or directly hide the overlay and set `INTRO_SEEN_KEY`, which `Choreographer` checks before playing; or attach the listener synchronously in a mount effect and queue the skip.

### MEDIUM

#### M1 — `Mode` type collapses to `string`

`POSES` is declared `Record<string, Pose>`, so `keyof typeof POSES` is `string`. `robot.mode`, `sectionMode`, `applySection(id, mode)`, and `setSection`'s mode parameter are all effectively untyped — a typo like `applySection("hero", "BUILDD")` compiles cleanly. `npm run typecheck` passing is therefore weaker evidence than it appears.

- Evidence: `src/robot/RobotState.ts` line 23 (`Record<string, Pose>`), `src/robot/RobotController.ts` line 3.
- Fix: type POSES as a const map (`{ BOOT: {...}, ... } satisfies Record<string, Pose>` or `as const`-style explicit keys) and derive `export type Mode = keyof typeof POSES` from a literal-keyed object, or define `export type Mode = "BOOT" | "IDLE" | ...` explicitly.

#### M2 — `Choreographer` re-runs the entire intro if the reduced-motion preference changes mid-session

The effect depends on `[reduced]`. Toggling the OS setting (or the `matchMedia` listener firing) tears down ScrollTriggers via `ctx.revert()`, kills the timeline, then calls `playIntro` again — re-hiding `[data-hero]`/`[data-chrome]` and replaying robot choreography on a page the user has already read. Rare, but the cleanup/re-init path was clearly not designed for re-entry.

- Evidence: `src/components/intro/Choreographer.tsx` lines 11–47.
- Fix: split into two effects — one that inits scroll animations once (reading `reduced` via ref), one for the intro — or guard re-entry (`if (introPlayed) skip playIntro`).

#### M3 — Reduced-motion "demand" frameloop freezes ambient animation between state changes

With `frameloop="demand"`, `useFrame` only runs when `Invalidator` calls `invalidate()` — which happens only on `robot.notify()`. Pose snaps are handled (`k = 1000`), but everything time-based — blink cycle, hover damping, the poke wave (`sin(t*18)`), flame flicker — requires consecutive frames. Between notifies the robot is effectively a still image; a `nudge()` fires one or two frames and the wave never visibly plays. This may be an acceptable interpretation of "reduced motion," but the poke interaction becomes a no-op visually, and `S.t` advances by clamped `dt` making blink timing erratic.

- Evidence: `src/robot/RobotScene.tsx` lines 26–36, 58; `src/robot/RobotModel.tsx` lines 35–36, 62, 101–104.
- Fix: either embrace it (document that reduced mode is static-between-events and remove the time-based terms under `rm`/`k`), or have `Invalidator` schedule a short burst of invalidates after each notify (e.g., invalidate for ~600ms via rAF) so transitions actually play out.

#### M4 — Device tier (DPR, particles, antialias) is captured once at mount

`tier` is a `useState` initializer reading `window.innerWidth` once. Rotating a tablet or resizing across the 640/1024 breakpoints leaves DPR, particle count, and `antialias` stale for the session. `setLayout` handles position clamping on resize but not render quality.

- Evidence: `src/robot/RobotScene.tsx` lines 39–42, 56–57; resize path in `src/animations/InteractionAnimation.ts` line 20 only calls `setLayout`.
- Fix: recompute tier in the resize handler and pass it as a prop, or derive DPR/particles from a `useThree` size subscription inside the Canvas.

#### M5 — WebGL support probe leaks a GL context

`hasWebGL()` creates a canvas and calls `getContext("webgl2")`/`getContext("webgl")` but never releases it via `WEBGL_lose_context.loseContext()`. The result is cached so it runs once per session, but on browsers with a low context cap (~8 in some mobile browsers) this permanently consumes one slot before the real scene requests its own.

- Evidence: `src/robot/RobotMount.tsx` lines 17–27.
- Fix: after the check, call `canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext()`.

#### M6 — `webglcontextlost` handler surrenders immediately and is never removed

`onCreated` adds a `webglcontextlost` listener that calls `onFail()` — unmounting to the fallback on the first context loss, with no attempt at `webglcontextrestored` recovery (which Three.js supports and which recovers from transient GPU pressure on mobile). The listener also lives on `gl.domElement` with no cleanup, though the element is discarded with the renderer so impact is minimal.

- Evidence: `src/robot/RobotScene.tsx` lines 59–61.
- Fix: attempt restore (`preventDefault` + listen for `webglcontextrestored` → `gl.setSize`/`invalidate`), fall back to `RobotFallback` only if restore doesn't arrive within a timeout.

#### M7 — Three variable font families loaded unconditionally

`@fontsource-variable/space-grotesk`, `inter`, and `jetbrains-mono` are all imported in the root layout. Each variable font ships a large woff2 (full unicode range); three families is roughly 300–500 KB of font data competing with the JS bundle on first load, for a page whose above-the-fold text is mostly Space Grotesk + Inter.

- Evidence: `src/app/layout.tsx` lines 2–4; `package.json` lines 13–15.
- Fix: verify actual transfer size in a production build (`next build` output / DevTools); consider `next/font` with `subsets`/`axes` trimming, or lazy-load JetBrains Mono (used only for small labels) — or accept it if Lighthouse shows fonts aren't the bottleneck.

#### M8 — No Open Graph image; `site.url` is still `https://example.com`

`openGraph` has no `images`, so link unfurls (Twitter/Slack/LinkedIn) render without a preview card. `metadataBase` points at the placeholder domain, so even if an image were added its absolute URL would be wrong until `site.url` is updated. `robots.ts`/`sitemap.ts` are absent (low impact for a one-pager, but OG image matters for a portfolio shared on social/professional networks).

- Evidence: `src/app/layout.tsx` lines 11–17; `src/data/site.ts` line 4.

### LOW

- **L1 — Dead data field:** `site.hero.headline` (`src/data/site.ts` line 9) is never read — `Hero.tsx` hardcodes the same sentence. Either use the field or delete it to prevent drift.
- **L2 — Module-level GPU resources never disposed:** shared geometries/materials in `RobotGeometry.tsx`/`RobotMaterials.ts` live for the app lifetime (fine in practice since `RobotMount` never unmounts), but `ParticleSystem.geometry` would leak GPU buffers if `count` ever changed (`useMemo` creates a new one without disposing the old).
- **L3 — Mobile menu lacks focus management:** Escape closes it, but focus isn't trapped or returned to the toggle button (`Navigation.tsx` lines 20–25, 57–67). WCAG 2.4.3-adjacent polish.
- **L4 — Intro overlay is not modal:** during the ~5.6s intro, keyboard/screen-reader users can tab into page content behind the overlay. The Skip button mitigates this; consider `inert` on `<main>` while `[data-intro-root]` is visible.
- **L5 — `document.fonts.ready.then(ScrollTrigger.refresh)`** in `ScrollAnimation.ts` line 73 has no cancellation — harmless, but a `cancelled` flag would match the cleanup discipline elsewhere.
- **L6 — Raw `<img>` for project screenshots** (`ProjectCard.tsx` line 44) bypasses `next/image` optimization. `width`/`height`/`loading="lazy"` are set (good — no CLS), so this is optimization-only.
- **L7 — Unvalidated link URLs:** `p.github`, `p.live`, `site.links.*` are interpolated into `href` with no scheme check. Data is local and trusted today; a `https?://`/`mailto:` allowlist would future-proof it.
- **L8 — `next.config.ts` is empty:** opportunities for `typedRoutes`, image `formats`, and `compress` defaults are unclaimed (all defaults are already reasonable).
- **L9 — `RobotFallback` is `hidden sm:block`** (`RobotFallback.tsx` line 4): sub-640px users with no WebGL get *no* robot at all rather than a smaller fallback. Probably intentional (space), but worth a conscious decision.
- **L10 — `useReducedMotion` initial state is `false`** (`useReducedMotion.ts` line 6): on first client render it disagrees with the boot script's `reduced-motion` class, so `RobotScene`/`Choreographer` briefly behave as if motion is allowed until the effect runs. Reading `matchMedia` lazily in the initializer would remove the flash-of-wrong-mode.

---

## 3. What Was Verified Working

- All interactive elements have real handlers: nav links (anchor + IntersectionObserver active state), mobile menu (toggle + Escape), Skip intro (custom event), Replay intro (localStorage + reload), project/contact links, robot poke (manual hit-test on a `pointer-events-none` canvas — clever and correct).
- GSAP/ScrollTrigger cleanup via `gsap.context().revert()`; all window listeners removed on unmount.
- No memory leaks found in the animation paths; per-frame work is allocation-free (refs + preallocated `Float32Array`s).
- Reduced-motion is respected at three layers: boot-script CSS class, CSS media query, and the `frameloop="demand"` + `k=1000` snap path.
- Draw calls are minimal (~25 meshes sharing 7 materials/8 geometries), no shadows, no post-processing — appropriate for mobile GPUs.
- SEO baseline is correct: semantic landmarks, `aria-label` on sections/nav, skip link, `aria-live` on intro status, `aria-current` on active nav, descriptive alt text pattern for screenshots.

## 4. Recommended Priority Order

1. H1 (stale status) + H2 (LOOK_AROUND exit) — small fixes in `RobotController.tick()`.
2. H3 (skip race) — small fix in `Choreographer`/`IntroHud`.
3. M1 (Mode typing) — mechanical, improves the whole codebase's type safety.
4. M4/M6 (tier on resize, context-loss recovery) — robustness on real devices.
5. M8 (OG image + real domain) — required before sharing the portfolio.
6. Everything else as bandwidth allows.
