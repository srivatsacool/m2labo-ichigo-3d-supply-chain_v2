# 01 — 3D Voxel-Pixel Digital Twin Engineering Plan

> **Visual References:**
> - Composition, golden-hour depth, glowing route & HUD: [HERO_Homepage_Journey_Dashboard.png](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/design/references/HERO_Homepage_Journey_Dashboard.png)
> - Painted-pixel voxel craft & daylight palette: [WORLD_Locked_Voxel_Style.png](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/design/references/WORLD_Locked_Voxel_Style.png)
> - Procedural voxel packaging starter kit: [assets-pipeline/voxel-batch1/](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/assets-pipeline/voxel-batch1/README.md)

---

## 1. Visual Direction — Golden-Hour Panorama × Painted-Pixel Voxel Craft

We deliberately fuse the best of both references so the app feels simultaneously **delightful like a handcrafted voxel diorama** and **credible as an enterprise cold-chain portfolio product**:

- **Geometry Language:** Crisp blocky voxel silhouettes built on a strict **`VOXEL_UNIT = 0.05 m`** micro-grid for hero props (berries, punnets, EPS boxes, logger LEDs, robotic arm) and **`0.25 m`** macro-grid for architecture and Sahyadri terrain terraces. Zero melted clay blobs, zero flat featureless grey planes, zero generic spheres for trees.
- **Painted-Pixel Texture Standard:** Every surface uses procedural `CanvasTexture` or PhotoCraft-authored pixel art textures (`16×16` to `256×256`) sampled with **`THREE.NearestFilter`** (`generateMipmaps = false` for hero decals/edges) and subtle `#1D4F06` dark-ink edge bevels so every voxel reads razor-sharp at 1080p and 4K.
- **Bright Farm Color Harmony:** Lush coriander/garlic-green stepped Sahyadri terraces (`#488A0F`, `#869F39`, `#AACF90`), warm sunlit pale-cream plaster (`#EBE8D2`), vibrant `ICHIGO®` crimson (`#D92D42` / `#D63333`), glacier cold-room cyan (`#7FE3F5`), matte charcoal last-mile gear (`#1A1D1F`), and warm golden-hour sunlight (`#FFF2D6`) casting grounded crisp shadows.

---

## 2. ArtCraft CLI 3D Audit & Custom From-Scratch Voxel Pipeline

### Honest Audit Result (`C:\Program Files\ArtCraft\`)
Inspecting all 11 installed ArtCraft CLIs (`anicraft`, `deckcraft`, `designcraft`, `effectcraft`, `figcraft`, `filmcraft`, `gridcraft`, `lightcraft`, `pdfcraft`, `photocraft`, `vectorcraft` + `craft-ai-mcp.exe`) confirmed:
- **None of the 11 installed CLIs author or export `.glb`/`.gltf` voxel meshes.** (`effectcraft-cli` only *imports* existing `.glb/.gltf/.obj` models for 2D/3D video compositing and creates basic primitives inside EffectCraft comps.)
- **Where ArtCraft CLIs DO shine in our pipeline:**
  - `photocraft-cli.exe` → batch-process & dither painted-pixel texture atlases (`512×512` UV sheets) to `.webp`.
  - `vectorcraft-cli.exe` → generate crisp SVG decals (`M2Labo` leaf logo, `ICHIGO®` punnet badges, `5.0°C` / `-18°C` dock signage).
  - `figcraft-cli.exe` → glassmorphism HUD frame specs.
  - `effectcraft-cli.exe` & `filmcraft-cli.exe` → hero motion graphics and `0:45` `Watch the Flow` video editing.

### How Every 3D Voxel Model Is Built From Scratch (Deterministic & Lightweight)

```mermaid
flowchart LR
    VJS["Modular Voxel Builders (TS/Three.js, VOXEL_UNIT=0.05m)"]
    GREEDY["Face-Culling & Greedy Mesher + Baked Vertex AO"]
    TEX["PhotoCraft / Canvas NearestFilter Pixel Atlas (.webp)"]
    EXP["Three.js GLTFExporter (.glb)"]
    OPT["gltf-transform optimize (--compress meshopt)"]
    R3F["React Three Fiber Scene (InstancedMesh + LOD)"]

    VJS --> GREEDY
    TEX --> EXP
    GREEDY --> EXP
    EXP --> OPT
    OPT --> R3F
```

1. **Extend `assets-pipeline/voxel-batch1/`:** Port `voxelEngine.js`, `batch1Assets.js`, and `physicsKit.js` into TypeScript build scripts (`scripts/build-voxel-assets.mjs`).
2. **Greedy Face-Culling + Baked Vertex AO:** Internal hidden voxel faces between touching blocks are stripped at build time (cutting triangle count by `65–80%`), and corner ambient occlusion is baked directly into vertex colors (`vColor`) so stacked punnets, racks, and stepped hills look deeply sculpted at **zero runtime SSAO cost**!
3. **Export & Compress via `gltf-transform` (Already Installed Globally):**
   ```powershell
   gltf-transform optimize input.glb public/models/output.glb --compress meshopt --texture-compress webp
   ```
   Target total compressed `.glb` payload across the entire world: **`≤ 4.0 MB` gzipped**.
4. **Optional Sculpted Hero Landmarks:** If hand-sculpted organic voxel art (e.g., ornate Gateway of India arch or detailed harvesting robot) is desired later, author `.vox` in **MagicaVoxel** (or Blender headless Python), export `.glb`, and pass through the exact same `gltf-transform` pipeline.

---

## 3. Lighting, Shadows, Sky & Cold-Room Atmosphere Rig

| Light / Effect | Type & Settings | Purpose |
|---|---|---|
| **Key Sunlight** | `DirectionalLight`, color `#FFF3DA`, intensity `2.6`, position `[-32, 42, 26]` | Warm golden-hour diagonal sunlight from Igatpuri hills toward Mumbai; casts **ONLY** shadow map (`PCFSoftShadowMap`, `2048×2048` desktop / `1024×1024` mobile, tight orthographic shadow frustum, `bias = -0.0004`, `normalBias = 0.03` to kill shadow acne on voxel faces). |
| **Sky / Soil Bounce** | `HemisphereLight`, sky `#9BBBF3`, ground `#6A7F3A`, intensity `0.95` | Keeps shaded voxel undersides vibrant (never muddy black). |
| **Cold-Room Interior Glow** | Localized non-shadow `PointLight`s (`#7FE3F5`, decay `2`, distance `8`) inside Pre-Cool chamber & Andheri MIDC cutaway + deep-ice `#38BDF8` inside `-18°C` freezer | Instant visual temperature separation between warm sunny outdoors and chilled `4.5°C / 5.0°C / -18°C` interiors. |
| **Sky Dome & Horizon Haze** | Custom vertical gradient shader (`#9BBBF3` zenith → `#D8E4FA` mid → `#FFE8C8` golden horizon) + `FogExp2('#E8EEF8', 0.0045)` + drifting stepped voxel clouds (`InstancedMesh`) | Recreates the warm panoramic Sahyadri-to-Mumbai atmospheric depth from `HERO_Homepage_Journey_Dashboard.png`. |
| **Tone Mapping & Selective Bloom** | `ACESFilmicToneMapping` (`exposure = 1.05`) + lightweight selective emissive glow (`luminanceThreshold = 1.15`) | Glows **strictly** on: (1) animated golden highway light ribbon, (2) active QR gate beacon ring, (3) green/red `EN 12830` box logger LEDs, and (4) `SEV-1` thermal/FASTag hold flashes. |

---

## 4. Complete 6-Zone Voxel World & Asset Catalog

Continuous curved corridor layout (`X: -52` to `+56`, `Z: -24` to `+24`) so the hero establishing camera captures **all 4 major landmarks simultaneously** just like `HERO_Homepage_Journey_Dashboard.png`, while smoothly zooming into cutaway interiors for every QR stop.

### Zone 0 — Upstream HiMedia Farm (Outside M²Labo Custody Fence)
- **Visual Boundary:** Wooden/steel **Custody Fence** with crisp pixel sign `HiMedia / Higronics Upstream — M²Labo Custody Starts at Dock (QR-01)`.
- **Assets:**
  - Translucent stepped-glass **Hydroponic Polyhouses** (3 bays) with visible **vertical hydroponic towers** studded with red `ICHIGO` (`HARUHI`) and blush-pink `SAKURA` berries.
  - **Animated Red Voxel Harvesting Robot Arm** (directly honoring the user's Dec 6 notebook sketch!) gently articulating along a vertical tower rail.
  - Stepped coriander/garlic-green Igatpuri hillside terraces + voxel mango/berry shrubs (`InstancedMesh`).

### Zone 1 — Igatpuri Handover & Packing Dock (`QR-L1`, `QR-01`, `QR-02`, `QR-03`)
- **Assets (Ported from `voxel-batch1` + New):**
  - Elevated timber/concrete handover dock with digital bench scale & refractometer (`11.0–12.3 °Brix`) prop.
  - **Forced-Air Pre-Cool Chamber** with animated sliding door, mist shimmer particles, and glowing external LED gauge (`≤ 4.5°C`, turns red on `EXC-07`).
  - **`L1` 250g Single-Layer Calyx-Up Matte-Black Window Punnets** (`S=20, M=15, L=11, 2L=9` variants) with tiny white `QR-L1` HiMedia tag on corner.
  - **`L2` `30×22 cm` Flat Cardboard Inner Box** holding `2 × 250g` punnets (hinged lid with `SpringJoint` animation).
  - **`L3` `46×33 cm` EPS Master Box (`35 mm` wall):** Interactive **toggleable cutaway** showing conditioned blue `0–2°C` ice packs *below* perforated baffle tray, desiccant packet, dividers, inner boxes, and blinking **green/red `EN 12830` logger LED**.
  - **High-Harvest Ventilated Crates** (`[NOTEBOOK NEW]`) spawned automatically when `QR-01` harvest triage = `HIGH_REEFER_CRATES`.
  - **HiMedia Extra Reshuffle Tray** (`[NOTEBOOK NEW]`) visually tagged with amber ribbon traveling alongside the lot to MIDC.
  - *Hero Foreground Cluster (Camera-Anchored at Resting Hero View):* Stylized giant luminous voxel strawberries + white blossoms + leaves framing the bottom-left edge (gliding smoothly out of view when `Explore the Journey` is clicked!).

### Zone 2 — Sahyadri Corridor & Route Split (`QR-04`)
- **Dual Spline Highways (with Animated Golden Light Ribbon Shader):**
  - **Route A — Kasara Ghat (`NH-160`, `~120 km`):** Winding switchback climb around towering stepped Sahyadri voxel peaks (warm sunlit crests, cool violet-blue shadow faces), roadside rock cuts, and chaos weather toggle (fog bank + stopped traffic cone barrier for `EXC-15` / `OED-06B` `>3h` jam + standby rescue reefer arrival!).
  - **Route B — Samruddhi Mahamarg Expressway (`76 km`):** Straight elevated dual carriageway with pixel-art **FASTag Toll Gantry** (green boom lifts when FASTag `> ₹1,000`; red flash + lowered arm on `EXC-09` `HOLD DISPATCH`).
  - **Nashik Mobilization Stub:** Side spur signposted `Nashik Fleet (~45 km)`.
- **Line-Haul Vehicles (Custom Voxel):**
  - **Closed Normal Van (`LOW` harvest):** White/blue-trim box van (`8×5×6 ft` bay) with floating per-box logger status pills above cargo bay.
  - **Reefer Cold Van (`HIGH` harvest):** White insulated trailer with bold red `M2` + green-leaf pixel decal, red cab, roof-mounted reefer condenser unit with spinning voxel fan blades, and single green cabin-probe readout (`5.0°C`).

### Zone 3 — Andheri MIDC Cold Hub (`QR-05`, `QR-06`, `QR-07`, `QR-08`)
- **Signature Architectural Hero (Matching Both Reference Images):**
  - Solar-panel-roofed industrial cold warehouse with 3 rooftop condenser fans, warm glowing central loading bay, dock levelers, and **animated roof/front cutaway toggle** (auto-opens whenever camera focuses on `QR-05..08`!).
- **Cutaway Interior Stations:**
  - **Unloading Bay:** 2–5 animated voxel workers dynamically scaled by box count (`OED-05`).
  - **Size-Separated Cold Storage Racks (`2L / L / M / S`):** Color-coded rack headers + digital wall LED (`5.0°C`).
  - **4-Bucket QC & Reshuffle Bench:** Stainless table with 4 distinct bins: **`B1 Prime` (emerald)**, **`B2 Frozen Secondary` (cyan)**, **`B3 Bio-Waste` (crimson, physically partitioned)**, and **`B4 Reshuffle` (amber)** fed by the HiMedia extra tray.
  - **`-18°C` Frozen Cabinet & `ICHIGO POPS` Showcase:** Frosted deep-freeze chest + interactive voxel **Ichigo Pops 3-piece split-lid pedestal box** (`220×150×48 mm`, folded-down black wings + `2×50 ml` dark/white chocolate dip cups + 30 berries!).
  - **Vegibus Fulfilment Bench:** Matte-black insulated bags (`3L` to `100L` scaled accurately) + **`ColdCube 35L`** active chiller (white/blue-lid box with temp screen) — **zero legacy yellow ICBOX!**

### Zone 4 — Mumbai Hubs & Last-Mile Delivery (`QR-09`)
- **Iconic Landmarks:**
  - Voxel **Gateway of India** waterfront monument (warm honey sandstone blocks) + stylized Mumbai glass-tower skyline with gentle blue atmospheric fade + Arabian Sea shimmer tiles.
  - Satellite hub pins for **Ghatkopar Hub** & **Matunga Hub** (`[NOTEBOOK NEW]`, subtly badged as satellite nodes).
- **Drop Destinations & Fleet:**
  - **B2B Patisserie / Chef Kitchen:** Warm cream Mumbai corner building with red-and-white striped awning (from `WORLD_Locked_Voxel_Style.png`).
  - **B2C Residential Doorstep:** Cozy planter-lined apartment gate (triggers Cold RTO U-turn animation back to MIDC if `EXC-18` no-show is active!).
  - **Last-Mile Vehicles:**
    - Red **Delivery Scooter Rider** with matte-black / red `M2` insulated thermal box (foreground hero right!).
    - **B2B Reefer Truck** (spawns automatically when `OED-02` weight `> 12 kg` or multi-drop).
    - **Local Public-Transit / `≤2 km` Rider Badge** (`[NOTEBOOK NEW]` toggleable via `QR-08`).

### Zone 5 — Dual Reverse Return Lanes (`QR-10` — Zero-Mixing Firewall)
- Two visually separated, non-intersecting colored return conduits with directional chevron pulses:
  - **Flow A (Amber Conduit — Mumbai → Andheri MIDC):** Animated returning matte-black insulated bags, `ColdCube 35L`, and last-mile loggers.
  - **Flow B (Glacier Teal Conduit — Andheri MIDC → Igatpuri):** Animated returning `46×33 cm` EPS boxes, conditioned ice packs, high-harvest crates, and box loggers.
- **Physical Firewall Gate (`MIDC`):** Glowing divider barrier between Flow A & Flow B docks; injecting `EXC-26` (Cross-Mix) locks both lanes with red pulsing warning beacons until quarantined.

---

## 5. Camera Modes & Smooth Transitions

| Camera Mode | Trigger | Behavior |
|---|---|---|
| **1. Hero Panorama (Default)** | Landing on Tab 1 | Matches `HERO_Homepage_Journey_Dashboard.png` framing; gentle idle mouse parallax (`±1.5°`), drifting clouds, moving highway traffic, foreground voxel berries visible. |
| **2. Guided Journey (`Follow Shipment`)** | Click `▶ Explore the Journey` or `Live Run` active | Smooth `damp3` / GSAP camera tracks active shipment spline across all 6 stages (`QR-01` → `QR-10`); foreground hero berries fade cleanly out; one-click `Snap Back to Shipment` pill if user orbits manually. |
| **3. Station Cutaway / Asset Inspect** | Click any landmark pin, building, truck, or EPS box | Flies smoothly (`0.9s`, `power3.inOut`) to pre-authored camera preset; auto-opens MIDC cutaway or EPS box cutaway so user inspects interior props directly. |
| **4. 1st-Person Walk (Optional Power Mode)** | Toggle in `Live Run` / World toolbar | WASD + pointer-look ground walk inside Igatpuri Dock & Andheri MIDC Hub with simple AABB collision boxes. |

---

## 6. Performance Budgets & Accessibility Fallbacks

| Metric | Desktop Target | Mobile Target (390px) | Enforcement Strategy |
|---|---|---|---|
| **Frame Rate** | `60 FPS` (`≥55 FPS` min) | `30–60 FPS` stable | Adaptive `PerformanceMonitor` (drei) scales `dpr` `[1, 2]` desktop / `[1, 1.5]` mobile |
| **Draw Calls** | **`≤ 80`** | **`≤ 55`** | `InstancedMesh` for trees, clouds, terrace grass, strawberry punnets, storage racks, EPS stacks; merge static building geometry by material atlas |
| **Visible Triangles** | `≤ 120,000` | `≤ 55,000` | Greedy face-culling strips interior voxel faces; LOD swaps detailed 20-berry punnets to textured blocks beyond `18 m` |
| **GLB + Texture Payload** | `≤ 4.0 MB` gzipped | `≤ 2.5 MB` initial | Lazy-load Station Cutaway hero props (Ichigo Pops box, robotic arm detail) via `React.Suspense` |
| **Shadow Casters** | `1` directional light | `1` directional (`1024px`) | Interior cold lights never cast shadows; clouds & distant skyline disable `castShadow` |
| **WebGL Lost / Low-Power Fallback** | Automatic | Automatic | `webglcontextlost` listener gracefully falls back to the interactive 2D **`Map View`** & **`Process Flow`** SVG without crashing |
| **Reduced Motion** | Instant camera cuts | Instant camera cuts | Respects `prefers-reduced-motion: reduce`: disables idle parallax, cloud drift, pulsing ribbons, and uses instant camera snaps |
