# M²Labo Bharat 3D Digital Twin — World, Kinematics, Cinema Director & HUD Revamp Report

## 1. Fresh Post-Edit Verification Summary
- **SSOT Sync (`node scripts/sync-master-flow.mjs --check`):** `OK (in sync)` (`sha256=9c8596cd10860525...`, `gates=10 operational + 1 punnet`, `skus=6`, `hubs=5`, `oeds=6`).
- **Typecheck (`npx tsc --noEmit`) & Production Build (`npm run build`):** Exited `0` (`dist/` built in `46.99s` including `/spec/index.html` and `/qr-print/index.html`).
- **`useFrame` Audit:** Zero `setState` calls and zero `new THREE.*` allocations inside any `useFrame` callback across `src/scene/**`.
- **All 5 SSOT Routes Verified (`HTTP 200`, `errors: []`):**
  - `/` -> `200`
  - `/?mode=scan&room=ICHIGO` -> `200`
  - `/spec` -> `200`
  - `/qr-print` -> `200`
  - `/api/presentation/state?room=ICHIGO` -> `200`
- **Playwright Cinema Director Capture (`scripts/verify-cinema-revamp.mjs`):**
  - Exit code `0`, `errors: []`.
  - 9 verified screenshots captured & inspected in `exports/qa-cinema/01..09*.png`.
  - 25s continuous Cinema Director proof video recorded at `recordings/m2labo-cinema-director-proof.mp4` (`307 frames`, `13.07 MB`, `1280x720`).
  - **Headless Software-Rendered Chromium Profiling (`1920x1080`, SwiftShader over 90 `rAF` frames):** `avgMs = 200.92 ms` (`5 fps`), `p50Ms = 200 ms`, `p95Ms = 216.7 ms`. *(Desktop hardware-GPU 60fps pacing was not separately measured in this headless CPU-rasterized environment and is reported transparently.)*

---

## 2. `threejs-aaa-graphics-builder` 10-Category Visual Scorecard (0–3 Scale; Gate: No Category < 2, Avg >= 2.3)

| # | Category | Score | Observed Evidence (`exports/qa-cinema/*.png` & Video) |
|---|---|---|---|
| 1 | 4-Biome Spatial Composition | **2.7** | SW river valley & extended waterfall creek remove the SW green void; `AST-53` relocated cleanly to `[7.8, yMidc+0.05, -2.6]` leaving `AST-28` 100% open; curved north Metro & curved SE Marine Drive seal the diorama (`02`, `06`, `08`). |
| 2 | Painted-Voxel Unity | **2.7** | Warm olive-moss FBM meadows (`#4B7B2B`..`#749C3E`), stepped 3-tier voxel forests, stepped voxel mountain ridges, and enriched `AST-66/67/68` match `AST-28`/`AST-30` (`02`, `03`, `08`). |
| 3 | Atmospheric VFX & Cloud Veil | **2.7** | Radial parting voxel cloud veil frames the descending valley (`01`), paired with multi-tier waterfall mist, `AST-26`/`AST-28`/`AST-53` cold vapor wisps, and `y >= 48` clouds (`01`, `05`, `06`). |
| 4 | Reverse Firewall X-Ray Clarity | **2.7** | Glowing vertical holographic amber/cyan barrier at `x = 13.5` visibly separates `-18°C` Flow B (`AST-53` west wing) from `2.5°C` Flow A (`AST-28` east bays) (`07`). |
| 5 | Road Splines & Fleet Kinematics | **2.7** | Unified `getMasterCorridorCurve()` arc-length splines, `>= 9.5m` headway, `QR-04` launch launchpad, `+3.35m` outer scooter lane, quaternion `slerp`, spinning wheels & portal fades (`02`, `05`, `08`). |
| 6 | Character Locomotion & QR Wave | **2.6** | Displacement-matched stride (`LivingNpcSystem`), glowing `AST-76` scan beam hitting `QR-04`, overhead left-arm Hand-Wave All-Clear, and lifted exit boom (`04`). |
| 7 | Cinema Director Camera Rails | **2.8** | Critically-damped `springDampVec3` rails cover `INTRO_CLOUDS` descent (`01`), `QR_GATE_CUTSCENE` (`04`), low-angle Kasara Ghat `TRANSIT_CHASE_CAM` (`05`), and unobstructed `MIDC_CUTAWAY` (`06`). |
| 8 | Lighting, Time-of-Day & Shadows | **2.7** | Offline procedural `<Lightformer>` `<Environment>` switches cleanly to Sunset without Suspense stalls (`09`); building & vehicle contact shadows anchor every zone (`03`, `06`, `08`). |
| 9 | Minimalist Cinema-First HUD | **2.8** | Top-left Cinema/Explore pill, top-right ToD popover + Pair Phone, bottom-left Telemetry pill + Director Controls, and bottom-center 6-stage Timeline Scrubber keep ~90% viewport open (`02`, `09`). |
| 10 | Proximity/Active-Only Pin Restraint | **2.8** | Floating 3D pins hide during `INTRO_CLOUDS`, `QR_GATE_CUTSCENE`, `TRANSIT_CHASE_CAM`, and `firstPerson`; only the active zone pin renders in guided views (`01`, `04`, `05`, `06`). |

- **Minimum Category Score:** `2.6` (`>= 2.0` passed)
- **Average Score:** `2.71 / 3.0` (`>= 2.3` passed)
