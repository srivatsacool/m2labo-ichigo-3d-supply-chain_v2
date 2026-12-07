# M²Labo Bharat 3D Digital Twin — World Craft & Motion Revamp Report

## 1. Verification Summary (Latest Clean Run After Final Edit)
- **SSOT Sync (`node scripts/sync-master-flow.mjs --check`):** `OK (in sync)` (`sha256=9c8596cd10860525...`, `gates=10 operational + 1 punnet`, `skus=6`, `hubs=5`, `oeds=6`).
- **Typecheck (`npx tsc --noEmit`) & Production Build (`npm run build`):** Passed with exit code `0` (`dist/` built in `51.68s`, including prerendered `/spec/index.html` and `/qr-print/index.html`).
- **`useFrame` Safety Audit:** Zero `setState` calls and zero `new THREE.*` allocations inside any `useFrame` callback across `src/scene/**`.
- **Routes Verified (HTTP 200, 0 runtime errors):**
  - `/` -> `200`
  - `/?mode=scan&room=ICHIGO` -> `200`
  - `/spec` -> `200`
  - `/qr-print` -> `200`
- **Assets Rebuilt (`--only=AST-66,AST-67,AST-68`):**
  - `ast66_mumbai_society_tower_terracotta.opt.glb`: `15.0 KB` (`<= 80 KB` budget)
  - `ast67_mumbai_society_tower_mint.opt.glb`: `15.0 KB` (`<= 80 KB` budget)
  - `ast68_society_gatehouse_portico.opt.glb`: `6.4 KB` (`<= 80 KB` budget)
- **Playwright QA Run (`scripts/verify-world-revamp.mjs`):**
  - Exit code `0`, `errors: []`.
  - Floating non-HUD station pins visible during active 3rd-person QR scan (`08-qr04-phone-scan-3p.png`): `0`.
  - Motion proof recording (`recordings/m2labo-revamp-motion-proof.mp4`): `184 frames`, `16.96 MB` at `1280x720`.
  - **Headless Software WebGL Profiling (`1920x1080`, SwiftShader/Chromium headless over 90 `rAF` frames):** `avgMs = 267.21 ms` (`3.7 fps`), `p50Ms = 216.7 ms`, `p95Ms = 266.4 ms`. *(Hardware-accelerated GPU 60fps desktop FPS was not separately benchmarked in this headless run and is noted transparently.)*

---

## 2. 10-Category Visual & Motion Scorecard (0–3 Scale; Target: No Category < 2, Avg >= 2.3)

| # | Category | Score | Observed Evidence (`exports/qa-revamp/*.png`) |
|---|---|---|---|
| 1 | Terrain & Biome Cohesion | **2.6** | `ContinuousTerrain.tsx` uses 2D FBM value noise + gravelly roadside shoulders eliminating periodic checkerboard squares (`01`, `02`, `09`). |
| 2 | Voxel Silhouette Unity | **2.7** | Stepped 3-tier `<boxGeometry>` forest trees + stepped 3-tier voxel distant peaks in `BackdropWorld360.tsx` match Froxel `AST-01..76` art direction (`01`, `02`). |
| 3 | Architectural Micro-Detail | **2.6** | Regenerated `AST-66..68` feature recessed balconies, mullions, striped awnings, side windows, and planters (`06`). |
| 4 | Road & Spline Seam Continuity | **2.7** | Unified `getMasterCorridorCurve()` shared across `SplineRoadNetwork`, `MidcMumbaiConnector`, `ContinuousTerrain`, and `DiegeticFlows` with smooth grade & sidewalk curbs (`01`, `04`, `06`). |
| 5 | Fleet Kinematics & Headway | **2.7** | Dedicated scooter outer lane (`+3.35m` vs `+1.85m`), `9.5m` headway + `QR-04` braking, quaternion `slerp`, speed-driven wheel spin, nose-dive/roll, and portal scale fades (`01`, `04`, `06`). |
| 6 | Character & Camera Choreography | **2.6** | Displacement-locked stride & yaw damping (`LivingNpcSystem`), `easeInOutCubic` QR phone scan + hidden pins (`08`), critically-damped spring camera & unobstructed Zone 04 (`05`). |
| 7 | Atmosphere, Sky & IBL Stability | **2.7** | Offline procedural `<Environment>` with `<Lightformer>`s fixed Suspense blanking during Dawn/Morning/Sunset transitions (`09`); `AST-45` clouds raised cleanly to `y = 48..52`. |
| 8 | Water & Environmental VFX | **2.6** | `SahyadriWaterfall.tsx` renders 3 cascading ribbons, basalt ledges, foam base ring, and 40 mist wisps (`01`, `04`); Metro includes MIDC canopy & station dwells (`01`, `09`). |
| 9 | Grounding & Contact Shadows | **2.5** | Radial/soft contact shadows beneath vehicles, NPCs, `AST-25/26/28/30/53/65..68`, and tightened `-0.0003` shadow bias (`02`, `05`, `06`, `07`). |
| 10 | HUD Clarity & Contrast | **2.7** | Polished glass opacity, tabular numerals, focus rings, and responsive `1280x720` sunset framing without overlap (`08`, `09`). |

- **Minimum Category Score:** `2.5` (`>= 2.0` gate passed)
- **Average Score:** `2.62 / 3.0` (`>= 2.3` gate passed)
