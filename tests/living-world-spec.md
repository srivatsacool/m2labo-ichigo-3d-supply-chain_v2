# M²Labo Bharat 3D Digital Twin — Game-Grade Living World Spec

## 1. Architecture & Ponytail Reuse
- **Reusable Choreography (`src/scene/choreography/FactoryChoreography.tsx`):** Single `ConveyorBelt` (animated rollers + moving crates/bags), `WorkerActor` (stride-matched walk/carry/sort/probe), `PalletJackActor` (`AST-38` dock feeder) used across Igatpuri & MIDC with zero `setState`/allocations in `useFrame`.
- **Event-Driven Unhurried Cinema (`WorldExperience.tsx` + `useWorldStore.ts`):** Zero hardcoded 4.8s timers; Cinema Auto-Play waits for `QR-04` scan/wave -> tracks `LIVE_REEFER_POSE.u` down Kasara Ghat -> holds unhurried 15–16s MIDC & Mumbai acts -> transitions into 12s dark-slate Thermal X-Ray (`0.5× / 1× / 2×`). Inspector Drawer auto-closes during Auto-Play.

## 2. Cinema Visual Fixes & 4-Biome Expansion
- **Fluffy Multi-Puff Intro Clouds (`IntroCloudVeil.tsx`):** 16 layered cumulus clusters (`72` instanced voxel sub-puffs) framing a clear central aperture (`ring >= 13.5`) and fading completely before camera descends past `y = 48`.
- **Obstacle-Free `QR-04` & `AST-28` Cutaway (`ZoneMicroDetails.tsx`, `SupplyChainWorld.tsx`, `CameraAndPlayerRig.tsx`):** Move `[-31, yIgt, 6.2]` lamppost north (`[-28.5, yIgt, -8.2]`) and clear `[21, yMidc, 7.6]`; relocate `AST-53` to `[7.6, yMidc+0.05, -3.4]`; mount resized `AST-37` `4.5°C` display on roof fascia (`[24.8, yMidc+5.7, 0.2]`, `scale=0.62`); elevate Zone 04 cutaway camera (`[21.0, 14.8, 12.6]`).

## 3. Unhurried Factory & Rebuilt Mumbai Precinct
- **Igatpuri Line:** Polyhouse crate carry -> intake conveyor (`AST-26`) -> QC probe -> `AST-38` pallet-jack loading bay -> `QR-04` scan/wave/boom lift.
- **MIDC Cutaway Line:** Receiving conveyor (`BAY 01 -> AST-32`), 4-Bucket sorting (`B1` racks vs `B3` side conveyor into `-18°C` `AST-53`), Vegibus bag packing conveyor (`AST-34 -> BAY 02`).
- **Rebuilt Mumbai Precinct:** Dedicated Colaba B2B loading bay (`x = 58.5, z = -5.6`), boulevard crosswalks & bougainvillea planters, spacious Bandra B2C residential gardens & service loop (`z = +9.8..+11.4`), `ZERO DROP · COLD RTO` overhead gantry sign at `AST-68`, and dedicated non-overlapping lanes.

## 4. Dark-Slate Thermal X-Ray & Guided UX
- **Thermal X-Ray (`WorldLighting.tsx`, `ReverseFirewallXRay.tsx`):** Smoothly cools world sky/fog to deep slate twilight (`#09131F` / `#0C1A2B`) while illuminating thermal shells (`4.2°C`, `2.5°C`, `-18.0°C`), Emerald Forward, Cyan Flow A, Amber Flow B, crystalline Firewall (`x = 13.5`), and ERP arcs.
- **UX (`MilestoneBoards3D.tsx`, `MilestoneAtlasDrawer.tsx`, `WorldGuideModal.tsx`, `GlassHUD.tsx`):** Diegetic 3D zone signboards, expandable Milestone Atlas, smart hover Help Tooltips, and `? World Guide` modal.
