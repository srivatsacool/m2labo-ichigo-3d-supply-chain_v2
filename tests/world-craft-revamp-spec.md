# M²Labo Bharat 3D Digital Twin — World Craft, Unified Visuals & Smooth Motion Spec

## Scope & Guardrails (Ponytail-Reviewed)
- **Write Scope:** `src/scene/**`, `src/components/hud/GlassHUD.tsx`, `src/styles/**`, `public/models/ast66..68*.opt.glb`, `scripts/generate-voxel-assets-batch10.mjs`, `scripts/verify-world-revamp.mjs`, `tests/**`, `exports/qa-revamp/**`, `recordings/**`.
- **SSOT Immutable:** `config/process-flow.generated.json`, `M2Labo/02_MASTER_PROCESS/**`, `src/data/**`, `worker/`, `public/models/ast01..65*.opt.glb`, `public/models/ast69..76*.opt.glb`.
- **Anti-Bloat:** Extend existing modules (`Splines.ts`, `AnimatedVehicleRig.tsx`, `DiegeticFlows.tsx`, `CameraAndPlayerRig.tsx`, `ContinuousTerrain.tsx`, `BackdropWorld360.tsx`) rather than introducing parallel duplicate managers or unused wrappers. Zero `setState` and zero `new THREE.*` allocations inside `useFrame`.

---

## 1. Unified Voxel Art Bible
- **Stepped Voxel Silhouette Unity:** Every natural prop (Igatpuri & Sahyadri trees, distant mountain ridges, rock ledges) uses stepped rectangular voxel tiers (`boxGeometry` / extruded blocks with crisp `#1D4F06` or dark granite ink accents) rather than smooth 4–7 sided cones/pyramids.
- **Continuous Value-Noise Biome Terrain:** Replace periodic checkerboard turf (`sin(x)*sin(z)`) in `ContinuousTerrain.tsx` with multi-octave 2D value noise blending mossy Kasara greens, highland stone, and dry soil shoulders without artificial square tiling.
- **Architectural Richness (`AST-66`, `AST-67`, `AST-68`):** Add deeper recessed sun-shaded balconies, window mullions, side-facade apertures, striped lobby awnings, and courtyard planters while keeping every `.opt.glb <= 80 KB`.
- **Atmospheric Layer Separation:** Lock `AST-45` clouds strictly to `y = 47..53` so clouds never intersect `AST-30` Gateway of India or mountain peaks. Upgrade `SahyadriWaterfall.tsx` with 3 cascading foam ribbons, wet rock ledges, and denser basal mist.
- **Grounded Contact Anchors:** Add crisp `opacity: 0.26–0.34` contact shadow quads/discs beneath active vehicles, articulated NPCs, and hero structures, and tighten `PCFSoftShadowMap` bias (`-0.0003`) to kill peter-panning.

---

## 2. Master G1 Arc-Length Kinematics & Headway Spec
- **Unified Master Corridor (`getMasterCorridorCurve()`):** Merge `HIGHWAY_CENTER_POINTS` (Igatpuri -> MIDC) and the MIDC -> Mumbai Marine Drive connector into a single centripetal `CatmullRomCurve3` divided at `getConnectorStartU()` and ended at `getConnectorEndU()` so `SplineRoadNetwork`, `MidcMumbaiConnector`, `ContinuousTerrain`, and `DiegeticFlows` evaluate identical arc-length (`getPointAt` / `getTangentAt`) coordinates with zero seam jumps.
- **Non-Overlapping Lane Offsets:**
  - `b2bTruck` / `reefer` / `normalVan` forward express lane: `+1.85m`
  - `fwdScooter` dedicated outer 2-wheeler lane: `+3.35m` (zero scooter-van clipping)
  - Reverse empty-crate Flow A/B return lane: `-1.85m`
- **Minimum Headway & QR-04 Braking:** Enforce `>= 9.5m` arc-length headway between same-lane vehicles and smooth braking deceleration approaching `QR-04` (`fastag_hold`) before resuming smoothly on gate clear.
- **Quaternions & Vehicle Physics (`AnimatedVehicleRig.tsx`):**
  - Replace sudden Euler `rotation.set` snapping with shortest-path `quaternion.slerp` orientation.
  - Drive wheel rotation directly from instantaneous linear speed `v`, add braking nose-dive, curvature-proportional lateral body roll, and subtle road suspension bounce via `kinematicsRef`.
  - Apply smooth ease-in/out `portalScale` transitions over `[0..0.04]` and `[0.96..1.0]` inside `useFrame` to eliminate visible loop-reset teleports.
- **Softened ERP Telemetry Filaments (`ErpInfoFilaments`):** Reduce filament tube radius to `0.022` and alpha to `0.14 + pulse * 0.42` so telemetry arcs stay crisp without overpowering the diorama.

---

## 3. Articulated Characters, Spring Camera & HUD Framing
- **Velocity-Matched NPCs & Player (`LivingNpcSystem.tsx`, `PlayerController.tsx`):** Drive gait cycle phase from actual frame displacement `ds` (`phase += ds * freq`), damp yaw exponentially, add grounded contact shadows to `ArticulatedVoxelNpc`, and add `easeInOutCubic` phone-scan arm choreography + boot dust motes in `PlayerController.tsx`.
- **Critically-Damped Spring Camera (`CameraAndPlayerRig.tsx`):** Replace raw exponential lerp with a 2nd-order critically-damped `springDampVec3` for `camera.position` and `controls.target`.
- **Zone 04 MIDC Framing Override (Read-Only `src/data/` Safe):** When `activeMilestone === 3` and `!cameraFocusOverride`, override Zone 04 camera to `pos: [10.5, 14.8, 13.8]`, `target: [21.5, 4.8, -2.8]` in `CameraAndPlayerRig.tsx` to clear foreground occlusion from `AST-53`.
- **Metro Dwell & HUD Polish:** Add realistic station deceleration + `2.5s` dwell stops + MIDC station canopy in `BackdropWorld360.tsx`. Hide non-active floating `<Html>` pins during active QR scan or `firstPerson` mode, remove distance-inflating scaling issues, and run an `impeccable` (`critique` -> `polish` -> `detect`) polish pass on `GlassHUD.tsx` and `glassmorphism.css`.
