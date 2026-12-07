# 06 — 3D WASD Moving World & Complete 48-Asset Production Bible

> **Purpose:** Complete blueprint & one-by-one build checklist for every 3D voxel asset required to make the **M²Labo Bharat 3D Character WASD Moving World** (`Igatpuri Farm → Kasara Ghat / Samruddhi → Andheri MIDC Cutaway Hub → Mumbai & Gateway → Dual Reverse Loops`).
> **Asset Toolchain:** **`froxel-voxel-craft` skill** (`Froxel v0.4.0 CLI` → `.vox` + greedy-meshed `.glb` w/ baked hemisphere AO → `gltf-transform optimize --compress meshopt --texture-compress webp`).
> **Build Status:** **48 / 48 COMPLETE!** (`355,983` voxels · `1.30 MB` total `.opt.glb` · see `assets-pipeline/froxel/manifest.json`)
> **Visual Reference Sheets:** Stored in `design/asset-sheets/` (`map_00` + `sheet_01` through `sheet_06`).

---

## 1. WASD Playable Character & World Scale Contract

To make walking, exploring cutaway rooms, riding/following vehicles, and triggering QR gates feel silky smooth at **60 FPS** in React Three Fiber:

| Parameter | Locked Value | Why |
|---|---|---|
| **Character Height** | `1.70 m` (`18×18×34` voxels @ `0.05 m`) | Fits comfortably through `2.4 m` MIDC doors & `3.2 m` loading bays |
| **Collision Capsule** | Radius `0.35 m`, Height `1.70 m` | Smooth sliding along AABB rack/wall colliders (`octree` or simple 2D grid AABB) |
| **Movement Speeds** | Walk `4.5 m/s` · Sprint (`Shift`) `8.5 m/s` · Fast-Travel Teleport (`1–6` keys) | Fast enough to enjoy walking inside Igatpuri & MIDC, plus instant hop across the `120 km` stylized highway! |
| **Camera Modes** | **3rd-Person Follow** (default WASD — over-the-shoulder sunlit view) · **1st-Person POV** (`V` toggle) · **Hero Panorama Overview** (`Tab`) | Lets users walk *inside* the MIDC cutaway, inspect `250g` punnets up close, or pull back to the hero panorama |
| **Interaction Trigger** | Proximity halo (`≤ 2.2 m`) + `[E]` key / Click / Phone QR Scan | Walks up to any `QR-01..10` pedestal, opens SOP checklist, or triggers live camera photo pin |
| **World Bounds** | `240 m × 120 m` stylized continuous corridor (`X: -120..+120 m`, `Z: -60..+60 m`) | Compressed scenic scale keeping all 6 zones visually connected with zero empty dead space |
| **Total Triangle Budget** | `≤ 110,000` visible tris desktop / `≤ 50,000` mobile (`≤ 75` draw calls) | Achievable easily with Froxel greedy color-atlas + `InstancedMesh` + `meshopt` |

---

## 2. World Coordinate Map (Zones 0–5 & Walkable Corridors)

```text
X = -115m                 -70m                 -15m                   +45m                  +105m
┌─────────────────────────┬────────────────────┬──────────────────────┬─────────────────────┬──────────────────┐
│ ZONE 0: HIMEDIA FARM    │ ZONE 1: IGATPURI   │ ZONE 2: CORRIDOR     │ ZONE 3: ANDHERI     │ ZONE 4: MUMBAI   │
│ [OUTSIDE CUSTODY FENCE] │ HANDOVER DOCK      │ ROUTE A & ROUTE B    │ MIDC COLD HUB       │ & BEYOND         │
│                         │                    │                      │ (WALKABLE CUTAWAY!) │                  │
│ • Glass Polyhouses x3   │ • Custody Gate     │ • North: Kasara Ghat │ • Loading Bay (QR05)│ • Patisserie B2B │
│ • Vertical Hydro Towers │ • Dock + Scale     │   NH-160 Switchbacks │ • Size Racks 2L-S   │ • B2C Home Gate  │
│ • Red Robot Harvester   │ • Pre-Cool <=4.5C  │   + Fog/Jam Chaos    │ • 4-Bucket QC Bench │ • Ghatkopar Pin  │
│ • Stepped Sahyadri Hill │ • Pack Bench L1-L3 │ • South: Samruddhi   │ • -18C Freezer +    │ • Matunga Pin    │
│                         │ • QR-L1, QR-01..03 │   FASTag Gantry QR04 │   Ichigo Pops Box   │ • Gateway India  │
│                         │                    │ • Nashik Spur (~45km)│ • Vegibus Pack QR08 │ • Skyline + Sea  │
└─────────────────────────┴────────────────────┴──────────────────────┴─────────────────────┴──────────────────┘
                               ▲                                           │ ▲                   │
                               │    FLOW B (TEAL): EPS / Crates / Loggers  │ │ FLOW A (AMBER):   │
                               └───────────────────────────────────────────┘ │ Bags / ColdCube   │
                                     ZONE 5: DUAL REVERSE FIREWALL (QR-10)   └───────────────────┘
```

---

## 3. Complete 48-Asset Master Production Catalog (7 Batches — Build One by One!)

Track your progress right here as you build each model with the `froxel-voxel-craft` skill!

### Batch 1 — Playable WASD Characters & Animated Operators (`sheet_01_characters_and_robots.jpg`)
| Done | ID | Asset Name | Voxel Grid | Scale (`m/vox`) | Animation / Rig | Tri Budget | World Zone |
|---|---|---|---:|---:|---|---:|---|
| `[x]` | `AST-01` | **Playable WASD M²Labo Field Operator** *(forest jacket, red M2 cap, handheld QR scanner)* | `18×18×34` | `0.05` | 4-frame walk + scan idle (split limbs / bones) | `1,600` | Global WASD Player |
| `[x]` | `AST-02` | **Igatpuri Farm Dispatch Lead** *(clipboard + probe)* | `18×18×34` | `0.05` | Idle wave / inspect | `1,400` | Zone 1 Dock |
| `[x]` | `AST-03` | **Line-Haul Driver** *(hi-vis vest + FASTag phone)* | `18×18×34` | `0.05` | Cab seat + dock check | `1,300` | Zone 2 Corridor |
| `[x]` | `AST-04` | **MIDC Cold-Room QC Specialist** *(insulated white/cyan coat + nitrile gloves)* | `18×18×34` | `0.05` | QC sort / reshuffle idle | `1,500` | Zone 3 MIDC |
| `[x]` | `AST-05` | **Last-Mile Rider** *(red helmet + matte-black M2 backpack)* | `18×18×34` | `0.05` | Scooter ride + POD handover | `1,400` | Zone 4 Mumbai |
| `[x]` | `AST-06` | **HiMedia Red Robotic Harvester Arm** *(vertical rail + dual picker claws — from notebook!)* | `22×20×36` | `0.05` | Rail slide + claw articulated pick | `1,800` | Zone 0 (Outside Fence) |

### Batch 2 — Hero Packaging, Berries & Cold-Chain Equipment (`sheet_02_packaging_and_coldchain.jpg`)
| Done | ID | Asset Name | Voxel Grid | Scale (`m/vox`) | Animation / Variants | Tri Budget | World Zone |
|---|---|---|---:|---:|---|---:|---|
| `[x]` | `AST-07` | **ICHIGO® Hero Voxel Strawberry (in Matte-Black Punnet + `QR-L1`)** | `18×18×23` | `0.05` | **DONE!** (`ichigo_hero_strawberry.opt.glb`, `21.6 KB`, `1,460` tris) | `1,460` | Hero / Inspect |
| `[x]` | `AST-08` | **250g Matte-Black Window Punnet (`S / M / L / 2L` + `QR-L1`)** | `24×18×8` | `0.02` | 4 Rhai variants (20 / 15 / 11 / 9 berries) + hinged lid | `1,200` | Zones 1, 3, 4 |
| `[x]` | `AST-09` | **30×22 cm Flat Cardboard Inner Box (`2 × 250g` Punnets, `QR-02`)** | `30×22×10` | `0.015` | Animated top flaps | `900` | Zones 1, 3 |
| `[x]` | `AST-10` | **46×33 cm EPS Master Box (`35 mm` Wall + Cutaway Toggle, `QR-03`)** | `36×26×24` | `0.015` | Removable lid + cutaway wall; blue `0–2°C` ice packs below baffle + blinking `EN 12830` LED logger | `2,200` | Zones 1, 2, 3, 5B |
| `[x]` | `AST-11` | **High-Harvest Ventilated Cold-Van Crate** *(Dec 6 notebook `DISC-01`)* | `34×24×18` | `0.015` | Stackable `InstancedMesh` | `1,100` | Zones 1, 2, 3, 5B |
| `[x]` | `AST-12` | **HiMedia Extra Reshuffle Tray** *(amber ribbon tag, loose spare berries)* | `28×20×8` | `0.015` | Static + swaps berries at `QR-07` | `1,000` | Zones 1, 3 |
| `[x]` | `AST-13` | **`ICHIGO POPS` 3-Piece Split-Lid Pedestal Box (`220×150×48 mm`)** | `32×22×14` | `0.01` | Animated 70/30 folding wings + `2×50 ml` dark/white choco dip cups + 30 small berries | `1,900` | Zone 3 Freezer/Showcase |
| `[x]` | `AST-14` | **Matte-Black Insulated Last-Mile Bags (`3L / 10L / 35L / 50L / 100L`)** | `22×18×20` | `0.025` | 5 Rhai scale variants + external digital temp meter + coolant bottle | `1,100` | Zones 3, 4, 5A |
| `[x]` | `AST-15` | **`ColdCube 35L` Active Chiller** *(white/blue insulated body, temp screen — ZERO yellow ICBOX!)* | `28×22×24` | `0.025` | Hinged lid + glowing `4.2°C` panel | `1,300` | Zones 3, 4, 5A |
| `[x]` | `AST-16` | **Digital Pulp Probe, Bench Scale & °Brix Refractometer Kit** | `20×16×14` | `0.02` | Static dock inspect props | `800` | Zone 1 Dock |

### Batch 3 — Vehicles & Fleet (`sheet_03_vehicles_and_fleet.jpg`)
| Done | ID | Asset Name | Voxel Grid | Scale (`m/vox`) | Animation / Parts | Tri Budget | World Zone |
|---|---|---|---:|---:|---|---:|---|
| `[x]` | `AST-17` | **`M2` Reefer Cold Van (`HIGH` Harvest)** *(red cab, white insulated box w/ `M2` leaf logo, roof condenser)* | `26×62×30` | `0.10` | Spinning wheels, spinning roof chiller fan, hinged rear doors | `3,200` | Zones 1, 2, 3 |
| `[x]` | `AST-18` | **Closed Normal Van (`LOW` Harvest)** *(white cab w/ blue lower stripe, EPS cargo interior)* | `24×54×26` | `0.10` | Spinning wheels, rear doors | `2,600` | Zones 1, 2, 3 |
| `[x]` | `AST-19` | **Standby Rescue Reefer (`OED-06B` Ghat Jam)** *(amber strobe roof light + cyan stripes)* | `26×60×30` | `0.10` | Flashing amber beacon during `EXC-15` | `2,800` | Zone 2 Chaos |
| `[x]` | `AST-20` | **Red `M2` Last-Mile Delivery Scooter** *(rear red/black insulated `M2` box)* | `16×30×22` | `0.07` | Spinning wheels, tilt lean on corners | `1,800` | Zones 3, 4, 5A |
| `[x]` | `AST-21` | **B2B Urban Chilled Mini-Truck (`>12 kg` `OED-02`)** | `22×46×24` | `0.10` | Spinning wheels, rear roll door | `2,400` | Zones 3, 4 |
| `[x]` | `AST-22` | **Mumbai Public-Transit / 2 km Rider Hub Kiosk (`DISC-02`)** *(stylized Mumbai suburban rail shelter + micro-hub sign)* | `32×24×28` | `0.15` | Static landmark for local transit mode | `1,900` | Zone 4 Mumbai |

### Batch 4 — Walkable Facilities & Architectural Heroes (`sheet_04_buildings_and_landmarks.jpg`)
| Done | ID | Asset Name | Voxel Grid | Scale (`m/vox`) | Walkable / Cutaway Behavior | Tri Budget | World Zone |
|---|---|---|---:|---:|---|---:|---|
| `[x]` | `AST-23` | **HiMedia Glass Hydroponic Polyhouse** *(3-bay arched glass roof + steel trusses)* | `64×48×32` | `0.20` | Visible *outside* custody fence; translucent glass | `3,800` | Zone 0 |
| `[x]` | `AST-24` | **Vertical Hydroponic Strawberry Tower** *(planted `ICHIGO` & `SAKURA` pockets)* | `14×14×36` | `0.08` | `InstancedMesh` inside polyhouse (`×18`) | `1,200` | Zone 0 |
| `[x]` | `AST-25` | **Igatpuri Handover Timber/Concrete Dock + HiMedia Custody Fence** | `64×40×22` | `0.20` | Walkable ramp + stairs + boundary sign `M²Labo Starts Here (QR-01)` | `2,900` | Zone 1 |
| `[x]` | `AST-26` | **Forced-Air Pre-Cool Chamber (`≤ 4.5°C`)** *(insulated steel room + sliding door + exterior LED)* | `36×32×26` | `0.15` | Walkable interior + animated sliding cold door | `2,400` | Zone 1 |
| `[x]` | `AST-27` | **Samruddhi Expressway FASTag Toll Gantry (`QR-04`)** *(overhead sign + animated red/green boom arm)* | `68×16×34` | `0.20` | Boom lifts green when FASTag `> ₹1,000`; locks red on `EXC-09` | `2,200` | Zone 2 |
| `[x]` | `AST-28` | **Walkable Cutaway Andheri MIDC Cold Hub** *(solar roof, 3 rooftop fans, loading leveler, cutaway front/roof toggle)* | `96×72×42` | `0.20` | **Hero Walkable Interior!** Roof/front wall fades cleanly as WASD player walks inside | `7,500` | Zone 3 |
| `[x]` | `AST-29` | **Mumbai Corner Patisserie (B2B Chef Kitchen)** *(warm cream stucco, red-white striped awning, rooftop plants)* | `48×44×48` | `0.20` | Walkable storefront drop-off (`QR-09`) | `4,200` | Zone 4 |
| `[x]` | `AST-30` | **Voxel Gateway of India + Mumbai Skyline Silhouette** *(honey sandstone triple arch + sunlit glass towers)* | `84×36×56` | `0.25` | Iconic waterfront hero backdrop | `5,800` | Zone 4 |

### Batch 5 — Interior Operational Props & Interactive Stations (`sheet_05_interior_props_and_stations.jpg`)
| Done | ID | Asset Name | Voxel Grid | Scale (`m/vox`) | Interactivity / Details | Tri Budget | World Zone |
|---|---|---|---:|---:|---|---:|---|
| `[x]` | `AST-31` | **Stainless Size-Separated Cold Racks (`2L / L / M / S`)** | `36×16×32` | `0.08` | `InstancedMesh` (`×4` racks inside MIDC) | `1,400` | Zone 3 MIDC |
| `[x]` | `AST-32` | **4-Bucket QC & Reshuffle Stainless Bench** *(4 color bins: Emerald B1, Cyan B2, Crimson B3 w/ FSSAI divider, Amber B4)* | `44×20×20` | `0.08` | Interactive `[E]` triggers `QR-07` QC modal | `2,100` | Zone 3 MIDC |
| `[x]` | `AST-33` | **`-18°C` Deep-Freeze Chest + Digital Temp Display** | `28×20×22` | `0.08` | Opens lid on `QR-06`, frost mist emitter | `1,200` | Zone 3 MIDC |
| `[x]` | `AST-34` | **Vegibus Order Packing & GST Invoice Desk** *(monitor, barcode printer, bag rack)* | `36×20×24` | `0.08` | Interactive `[E]` triggers `QR-08` dispatch | `1,500` | Zone 3 MIDC |
| `[x]` | `AST-35` | **Dual Reverse Zero-Mixing Firewall Barrier (`QR-10`)** *(Amber Flow A bay | physical divider | Teal Flow B bay)* | `52×20×22` | `0.10` | Flashes red sparks on `EXC-26` cross-mix | `1,900` | Zone 5 Reverse |
| `[x]` | `AST-36` | **Interactive QR Station Pedestal (`QR-01`..`QR-10`)** *(sleek forest-green kiosk w/ glowing QR top plate)* | `14×14×26` | `0.06` | Placed at every walkable stop; pulses mint when active | `700` | All Zones |
| `[x]` | `AST-37` | **Wall-Mounted Cold-Chain Digital LED Thermometer** | `20×4×10` | `0.06` | Dynamic canvas readout (`4.5°C / 5.0°C / -18°C`) | `300` | Zones 1, 3 |
| `[x]` | `AST-38` | **Stainless Pallet Jack & Folding Hand Trolley** | `16×28×22` | `0.06` | Ambient MIDC unloading prop | `900` | Zones 1, 3 |

### Batch 6 — Terrain, Roads & Modular World Tiles (`sheet_06_terrain_nature_and_chaos.jpg`)
| Done | ID | Asset Name | Voxel Grid | Scale (`m/vox`) | Usage | Tri Budget | World Zone |
|---|---|---|---:|---:|---|---:|---|
| `[x]` | `AST-39` | **Stepped Coriander/Garlic Sahyadri Hill Terrace Chunks** | `64×64×36` | `0.25` | 3 modular hill tiles framing Igatpuri & Kasara Ghat | `4,200` | Zones 0, 1, 2 |
| `[x]` | `AST-40` | **Kasara Ghat Winding Road & Rock-Cut Barrier Tile** | `48×48×18` | `0.25` | Route A mountain curve | `2,000` | Zone 2 |
| `[x]` | `AST-41` | **Samruddhi Expressway Dual-Lane Highway Tile** *(center barrier + white road stripes)* | `48×32×8` | `0.25` | Route B straight expressway + glowing shader ribbon | `1,100` | Zone 2 |
| `[x]` | `AST-42` | **Arabian Sea Shimmer Water & Marine Promenade Tile** | `48×48×6` | `0.25` | Waterfront edge beside Gateway of India | `800` | Zone 4 |
| `[x]` | `AST-43` | **Ghatkopar & Matunga Satellite Hub Markers (`DISC-02`)** | `20×20×28` | `0.10` | Floating interactive hub totems | `700` | Zone 4 |
| `[x]` | `AST-44` | **Chaos Props Pack** *(traffic cones, roadblock barrier, red thermal alarm beacon, Ghat fog block)* | `16×16×18` | `0.08` | Spawned dynamically by `Live Run` Chaos Menu | `900` | Zones 1–5 |

### Batch 7 — Nature, Sky & Ambient Life (`sheet_06_terrain_nature_and_chaos.jpg`)
| Done | ID | Asset Name | Voxel Grid | Scale (`m/vox`) | Usage | Tri Budget | World Zone |
|---|---|---|---:|---:|---|---:|---|
| `[x]` | `AST-45` | **Stepped Voxel Daylight Clouds (3 Variants)** | `36×20×14` | `0.35` | `InstancedMesh` gently drifting overhead | `600` | Sky |
| `[x]` | `AST-46` | **Sahyadri Voxel Trees & Strawberry Bush Clusters (4 Variants)** | `20×20×30` | `0.15` | `InstancedMesh` across hillsides & roadsides | `1,100` | Zones 0–4 |
| `[x]` | `AST-47` | **Giant Hero Foreground Voxel Strawberries & White Blossoms** | `24×24×24` | `0.05` | Camera-anchored hero corner cluster (fades out when WASD starts!) | `1,800` | Hero View |
| `[x]` | `AST-48` | **Mumbai Street Details** *(lampposts, terracotta planter pots, vintage red postbox, road bollards)* | `14×14×32` | `0.08` | `InstancedMesh` bringing Mumbai streets to life | `900` | Zone 4 |

---

## 4. Recommended One-By-One Build Order (Fastest Playable Milestone First!)

1. **Vertical Slice 1 (Walkable Core — 6 Assets):** `AST-01` (WASD Player) → `AST-36` (QR Pedestal) → `AST-28` (MIDC Cutaway Hub) → `AST-32` (4-Bucket QC Bench) → `AST-10` (EPS Cutaway Box) → `AST-17` (`M2` Reefer Van).
2. **Vertical Slice 2 (Igatpuri Origin — 6 Assets):** `AST-23` (Polyhouse) → `AST-24` (Hydro Tower) → `AST-06` (Red Robot) → `AST-25` (Handover Dock) → `AST-26` (Pre-Cool) → `AST-08` (250g Punnets).
3. **Vertical Slice 3 (Highway + Mumbai + Reverse — 7 Assets):** `AST-27` (FASTag Gantry) → `AST-29` (Patisserie) → `AST-30` (Gateway of India) → `AST-20` (`M2` Scooter) → `AST-13` (Ichigo Pops Box) → `AST-14/15` (Bags & ColdCube) → `AST-35` (Reverse Firewall).
4. **Polish Pass:** Remaining terrain chunks, NPCs, Chaos props, and ambient life (`AST-39`–`AST-48`).
