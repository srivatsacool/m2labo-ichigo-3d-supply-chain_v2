# M²Labo Bharat 3D Digital Twin — Cinema Director, 4-Biome Diorama & Minimalist HUD Spec

## Scope & Ponytail Guardrails
- **Write Scope:** `src/scene/**`, `src/stores/useWorldStore.ts`, `src/components/hud/GlassHUD.tsx`, `src/styles/**`, `tests/**`, `scripts/**`, `exports/qa-cinema/**`, `recordings/m2labo-cinema-director-proof.mp4`.
- **Read-Only Immutable:** `config/process-flow.generated.json`, `M2Labo/02_MASTER_PROCESS/**`, `src/data/**`, `src/pages/**`, `src/components/WorldExperience.tsx`, `public/models/ast01..65*.opt.glb`, `worker/`.
- **Performance Invariant:** Zero `setState` inside `useFrame`, zero `new THREE.*` allocations inside `useFrame`, reuse existing instancing pipelines.

---

## 1. 4-Biome Diorama Sculpt & Coordinate Upgrades
- **Olive-Moss Highlands + Southern River Gorge (`ContinuousTerrain.tsx`, `SahyadriWaterfall.tsx`):**
  - Tune FBM meadow colors to warm olive-moss (`#4B7B2B`, `#5C8D32`, `#6E9D3E`, `#7C8C48`) matching reference Plates 03/05/09.
  - Extend the Sahyadri monsoon creek south from the plunge pool (`-14.5, -15`) through `-12 -> +30` in carved terraced canyon banks, adding a lower stone weir cascade around `z = +10` so the SW/South foreground is lush and purposeful.
- **Unobstructed MIDC Cutaway + Side-Wing Annex (`SupplyChainWorld.tsx`, `WorldLighting.tsx`):**
  - Relocate `AST-53` Frozen & Reverse Firewall Annex from `[21.5, yMidc+0.05, 12.2]` to **`[7.8, yMidc+0.05, -2.6]`** (West wing beside `AST-28` at `[21, yMidc+0.05, -3.2]`, opening `AST-28`'s entire cutaway bay & loading yard).
  - Relocate `QR-10` pedestal to `[6.2, yMidc+0.08, 3.6]` (`standPos: [6.2, 3.08, 5.1]`).
  - Route `ColdMistWisps` plumes from `AST-26`, `AST-28` dock, and relocated `AST-53` (`[7.8, 3.4, -0.2]`).
- **Curved North Metro Viaduct (`BackdropWorld360.tsx`) & SE Promenade (`MarineDrivePromenade.tsx`):**
  - Curve the elevated `AST-71` Metro viaduct smoothly across the north hillside (`[-8, 8.4, -22] -> [12, 8.4, -25] -> [34, 8.4, -22] -> [56, 8.4, -26] -> [70, 8.4, -31]`).
  - Curve the SE Marine Drive seawall, pavers, palms, and tetrapods along `z = +24..+35` to seal the SE coastline cleanly into the Arabian Sea.

---

## 2. Cinema Director State Machine (`DirectorState`)
- **States:** `INTRO_CLOUDS`, `OVERVIEW_SWEEP`, `ZONE_IDLE`, `QR_GATE_CUTSCENE`, `TRANSIT_CHASE_CAM`, `MIDC_CUTAWAY`, `DUAL_CHANNEL_DELIVERY`, `REVERSE_FIREWALL_XRAY`, `CHAOS_INTERRUPT`.
- **Cloud-Descent Intro (`IntroCloudVeil.tsx` + `CameraAndPlayerRig.tsx`):**
  - Opens in `INTRO_CLOUDS` with 28 painted-voxel cloud puffs parting radially as the camera descends from `[8, 66, 36]` toward `[14, 34, 48]`, then settles into `OVERVIEW_SWEEP`. Includes a HUD `Skip Intro` pill.
- **QR-04 Scan + Hand-Wave + Reefer Launch + Ghat Chase-Cam:**
  - `PlayerController.tsx` runs `0..0.45s` phone raise -> `0.45..1.55s` emerald scan beam + `completeQrScan` -> `1.55..2.65s` overhead **Hand-Wave All-Clear** (`leftUpperArmRef`) -> `reeferLaunchSeq++` launches `AST-17` down Kasara Ghat -> Cinema mode smoothly switches to `TRANSIT_CHASE_CAM` tracking `LIVE_REEFER_POSE`.
- **Reverse Firewall X-Ray (`ReverseFirewallXRay.tsx`):**
  - Renders glowing vertical Zero-Mixing Firewall barrier (`x = 13.6`) between `AST-53` (`-18.0°C`) and `AST-28` (`2.5°C`), plus luminous Flow A (Cyan) and Flow B (Amber) return flow ribbons.

---

## 3. Minimalist Cinema-First HUD (Plate `09`)
- **90% Viewport Open:** Top-left slim pill (`M²Labo Bharat · ICHIGO` + `Cinema | Explore` toggle), top-right circular Time-of-Day mood popover + `Pair Phone`, bottom-center sleek **6-stage Cinema Timeline Scrubber**, bottom-left **Live Telemetry Pill** + collapsible **Director Controls** popover.
- **Clutter-Free 3D Pins:** Hidden during `INTRO_CLOUDS`, `QR_GATE_CUTSCENE`, `TRANSIT_CHASE_CAM`, and `firstPerson`; only the active zone pin shows in guided/cinema views.
