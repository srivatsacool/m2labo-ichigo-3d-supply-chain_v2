# M²Labo Bharat — 3D Voxel Digital Twin, Demo ERP & Live QR Sync Platform

> **Portfolio Product for M²Labo Bharat (`ICHIGO®` Maharashtra & `Vegibus India`)**
> **100% Hosted on Cloudflare:** `https://m2labo.buildsrivatsa.qzz.io` & `https://ichigo.buildsrivatsa.qzz.io` (Worker: `m2labo-ichigo`, Zone: `buildsrivatsa.qzz.io`)
> **Connected Master Operations HQ:** [M2Labo/01_START_HERE/DASHBOARD.md](file:///D:/Brain/03_Projects/M2Labo/01_START_HERE/DASHBOARD.md)

![M²Labo Bharat 3D Voxel Digital Twin — Golden Morning Overview](docs/screenshots/01-overview-morning.jpg)

---

## Visual Showcase

| | |
|---|---|
| **Zone 01 — Igatpuri Hydroponic Farm (Outside Custody Fence)**<br>![Zone 01 — Igatpuri Farm](docs/screenshots/02-zone01-igatpuri-farm.jpg) | **Zone 02 — Farm Handover, Pre-Cool (`<= 4.5°C`) & `QR-04` FASTag Gate**<br>![Zone 02 — Pre-Cool & QR-04](docs/screenshots/03-zone02-precool-qr04.jpg) |
| **Zone 03 — Kasara Ghat Corridor, Stepped Voxel Forest & Sahyadri Waterfall**<br>![Zone 03 — Kasara Waterfall](docs/screenshots/04-zone03-kasara-waterfall.jpg) | **Zone 04 — Unobstructed Andheri MIDC Cold Hub Cutaway (`2.5°C`)**<br>![Zone 04 — MIDC Hub](docs/screenshots/05-zone04-midc-unobstructed.jpg) |
| **Zone 05 — Mumbai Coastal City (`AST-30` Apollo Bunder, B2B Colaba & B2C Bandra)**<br>![Zone 05 — Mumbai B2B & B2C](docs/screenshots/06-zone05-mumbai-b2b-b2c.jpg) | **Zone 06 — `AST-53` Frozen Annex (`<= -18.0°C`) & Dual Reverse Firewall (`Flow A / B`)**<br>![Zone 06 — Annex & Firewall](docs/screenshots/07-zone06-annex-firewall.jpg) |
| **3rd-Person Avatar Walking to Scan `QR-04` (Clutter-Free HUD)**<br>![3rd-Person QR-04 Phone Scan](docs/screenshots/08-qr04-phone-scan-3p.jpg) | **Mumbai Sunset Mood & `1280×720` VisionOS Glassmorphism HUD**<br>![Golden Sunset Overview](docs/screenshots/09-overview-sunset.jpg) |

---

## What This Product Is (3 Unified Tabs, 1 Shared Data Model)
1. **Tab 1 — `Supply Chain World`:** Bright farm-palette, painted-pixel **3D Voxel Digital Twin** recreating the golden-hour homepage panorama (`Igatpuri Farms → Kasara Ghat / Samruddhi → Andheri MIDC Hub → Mumbai & Beyond`) with smooth switching between `3D Journey`, `Map View`, and `Process Flow` (7 swimlanes).
2. **Tab 2 — `ERP Dashboard`:** Full interactive **Demo ERP** backed by **Cloudflare D1** (+ **R2** evidence photos & **KV** OED rules): 4-Bucket QC Mass Balance, Strict FIFO Allocator, FASTag Hard Gate, Ichigo Pops value-add tracker, OED-01..06 Simulator, Dual Reverse Firewall, 1-Click FSSAI Recall Trace, and Printable A4 QR Kit.
3. **Tab 3 — `Live Run`:** Playable hybrid multiplayer mode with its own menu. Open the big display on a laptop/TV, scan the Pairing QR with **1 or 2+ mobile phones** (or use the built-in solo Virtual Phone Drawer), execute per-gate **SOP checklists**, snap **real camera photos** into R2, and watch the 3D Voxel Digital Twin animate in real time over **Cloudflare Durable Objects WebSockets**.

---

## Single Source of Truth (SSOT) Sync
This repo never drifts from daily operations. Whenever you edit [MASTER_PROCESS_FLOW.md](file:///D:/Brain/03_Projects/M2Labo/02_MASTER_PROCESS/MASTER_PROCESS_FLOW.md), run:

```powershell
node scripts/sync-master-flow.mjs
```

Verify sync before building or deploying:
```powershell
node scripts/sync-master-flow.mjs --check
```

Generated artifacts:
- [config/process-flow.generated.json](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/config/process-flow.generated.json) — consumed by 3D station labels, mobile SOP checklists, QR gate validators, and ERP KPIs.
- [config/d1-seed.generated.sql](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/config/d1-seed.generated.sql) — idempotent Cloudflare D1 / DO SQLite seed statements (zero raw `BEGIN`/`COMMIT`).

---

## Deep Engineering Blueprints (`docs/`)

| # | Document | Covers |
|---|---|---|
| **00** | [00_MASTER_ARCHITECTURE.md](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/docs/00_MASTER_ARCHITECTURE.md) | System architecture, 3-tab model, SSOT sync pipeline, legacy reuse audit, 6-phase build roadmap |
| **01** | [01_3D_VOXEL_WORLD_PLAN.md](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/docs/01_3D_VOXEL_WORLD_PLAN.md) | Painted-pixel voxel art direction, lighting/shadows, ArtCraft CLI audit + procedural GLB/`gltf-transform` pipeline, asset catalog, 60fps perf budget |
| **02** | [02_ERP_AND_CLOUDFLARE_PLAN.md](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/docs/02_ERP_AND_CLOUDFLARE_PLAN.md) | Workers + Assets, D1 (`env.DB.batch`), DO SQLite WebSocket Hibernation, R2 + SHA-256, KV, 44-table schema, REST/WS API, Free vs Paid quotas |
| **03** | [03_QR_SYNC_AND_PLAYABLE_MODE_PLAN.md](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/docs/03_QR_SYNC_AND_PLAYABLE_MODE_PLAN.md) | Multi-device pairing, GS1-style QR payloads (`QR-L1` + `QR-01..10`), mobile scanner, SOP checklists, R2 camera evidence, chaos menu, offline queue |
| **04** | [04_HERO_IMAGE_AND_VIDEO_PLAN.md](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/docs/04_HERO_IMAGE_AND_VIDEO_PLAN.md) | Layer-by-layer voxel + glassmorphism recreation of `HERO_Homepage_Journey_Dashboard.png` & R2/FFmpeg plan for the `0:45` `Watch the Flow` video reel |
| **05** | [05_UI_UX_GLASSMORPHISM_SPEC.md](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/docs/05_UI_UX_GLASSMORPHISM_SPEC.md) | Unified bright farm + glassmorphism design tokens, typography, TV/laptop/mobile layouts, ADHD progressive disclosure, WCAG 2.2 AA & reduced motion |

---

## Directory Map
- `config/` — Generated SSOT JSON and D1 seed SQL (never edit by hand; edit `MASTER_PROCESS_FLOW.md`).
- `scripts/` — `sync-master-flow.mjs` SSOT compiler & future build/asset utilities.
- `docs/` — The 6 in-depth architectural blueprints above.
- `design/references/` — `HERO_Homepage_Journey_Dashboard.png` & `WORLD_Locked_Voxel_Style.png`.
- `assets-pipeline/voxel-batch1/` — Extracted Dec 5 procedural voxel packaging & spring-physics starter kit.
- `assets-pipeline/artcraft/` — Inventory & CLI usage guide for installed ArtCraft 2D/UI/video tools.
- `_legacy/` — Preserved read-only v2 low-poly app, v3 voxel prototype, and earlier design briefs ([_legacy/README.md](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/_legacy/README.md)).
