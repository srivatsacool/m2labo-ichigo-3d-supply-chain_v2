# 00 — Master System Architecture (`M2Labo_Digital_Twin`)

> **Portfolio Product:** M²Labo Bharat — `ICHIGO®` Cold-Chain 3D Voxel Digital Twin, Demo ERP & Multi-Device Playable QR Platform
> **Baseline:** `M2L-SOP-2026-01 (Rev 2.0)` + Dec 6 Field Notebook Updates (compiled from `MASTER_PROCESS_FLOW.md`)
> **Hosting:** 100% Cloudflare (`m2labo.buildsrivatsa.qzz.io` & `ichigo.buildsrivatsa.qzz.io`, Worker `m2labo-ichigo`)

---

## 1. End-to-End Architecture Overview

One unified Cloudflare Worker serves the React + React Three Fiber SPA (Workers Static Assets), REST API (`/api/*`), WebSocket room gateway (`/ws/*`), Cloudflare D1 relational ERP database, Cloudflare R2 media/video object store, Cloudflare KV policy cache, and SQLite-backed Durable Objects (`SupplyChainRoom`) for sub-100 ms live multi-device synchronization.

```mermaid
flowchart TD
    SSOT["M2Labo/02_MASTER_PROCESS/MASTER_PROCESS_FLOW.md"]
    SYNC["scripts/sync-master-flow.mjs (Pure Node ESM)"]
    GEN_JSON["config/process-flow.generated.json"]
    GEN_SQL["config/d1-seed.generated.sql"]

    SSOT --> SYNC
    SYNC --> GEN_JSON
    SYNC --> GEN_SQL

    subgraph Clients["Client Devices (Same Cloudflare Domain)"]
      TV["Big Screen / Laptop (3D Voxel Twin + ERP + Live Run Host)"]
      P1["Mobile Phone 1 (Farm / Driver QR Scanner + Camera)"]
      P2["Mobile Phone 2 (MIDC QC / Rider QR Scanner + Camera)"]
    end

    subgraph CF["Cloudflare Edge (buildsrivatsa.qzz.io)"]
      WORKER["Worker: m2labo-ichigo (Hono API + Static Assets SPA)"]
      DO["Durable Object: SupplyChainRoom (SQLite + WS Hibernation)"]
      D1["Cloudflare D1: m2labo-erp-db (44-Table Persistent ERP)"]
      R2["Cloudflare R2: m2labo-evidence-media (Photos + 720p Videos)"]
      KV["Cloudflare KV: M2LABO_CONFIG_KV (OEDs + Flow Config)"]
    end

    GEN_JSON -.->|Bundled into UI & Worker| WORKER
    GEN_SQL -.->|Seeded via wrangler d1 execute| D1

    TV <-->|HTTPS + WebSocket| WORKER
    P1 <-->|HTTPS + WebSocket + Photo Upload| WORKER
    P2 <-->|HTTPS + WebSocket + Photo Upload| WORKER

    WORKER <-->|Room State + Broadcast| DO
    WORKER <-->|Atomic env.DB.batch| D1
    WORKER <-->|Stream + SHA-256| R2
    WORKER <-->|Fast Config Read| KV
    DO -.->|Async Mirror / Audit Write| D1
```

---

## 2. Three Integrated Tabs, One Shared Identity Model

Per the homepage hero composition (`HERO_Homepage_Journey_Dashboard.png`) and Dec 6 notebook specification, the top floating glassmorphic navigation pill switches cleanly between **3 primary modes** without losing active batch or room context:

| Tab | Primary User | Core Experience |
|---|---|---|
| **1. `Supply Chain World`** | Executives, portfolio reviewers, partners, new hires | Opens onto the golden-hour **3D Voxel Digital Twin** hero diorama (`Igatpuri Farms → Kasara Ghat → Andheri MIDC Hub → Mumbai & Beyond`), with floating `Live Batch` card, 6-stage milestone stepper, and bottom dock switcher: **`3D Journey`** · **`Map View`** · **`Process Flow`** (interactive 7-swimlane diagram) + **`Watch the Flow`** (`0:45`) video modal. |
| **2. `ERP Dashboard`** | Operations managers, QA leads, Devang | Interactive **Demo ERP** backed by Cloudflare D1 + R2: KPI Strip, Lot & `QR-L1` Punnet Genealogy, 1-Click FSSAI Recall Trace (`Lot → Customer`), 4-Bucket QC Mass-Balance Calculator (`B1+B2+B3+B4=Recv`, blocking `B3→B2`), Strict FIFO Order Allocator, Fleet/FASTag Hard Gate, Ichigo Pops Value-Add Batch Tracker, Dual Reverse Asset Firewall, `OED-01..06` Policy Switchboard, Exception Feed (`EXC-01..31`), Live SQL Explorer, Evidence Photo Gallery, and Printable A4 QR Kit. |
| **3. `Live Run`** | Two-device live demo or field pilot (Laptop/TV + 1–2 Phones) | Dedicated playable workspace with its own compact command menu: **Host Pairing QR** (`6-char` room code), multi-user role roster, **Solo Virtual Phone Drawer**, **Chaos / Exception Injector**, live **3D Voxel Twin** reacting instantaneously to every mobile QR scan, per-gate **SOP Checklists**, and **Real Camera Photo Capture** pinning live thumbnails directly onto the 3D station and ERP audit log. |

---

## 3. Single Source of Truth (SSOT) Connection

Every operational parameter originates in [MASTER_PROCESS_FLOW.md](file:///D:/Brain/03_Projects/M2Labo/02_MASTER_PROCESS/MASTER_PROCESS_FLOW.md):
1. User edits plain-English notes and/or the fenced JSON block between `<!-- M2LABO_SYNC_START -->` and `<!-- M2LABO_SYNC_END -->`.
2. User runs `node scripts/sync-master-flow.mjs`.
3. The script validates all invariants (6 hero stages, `QR-01`–`QR-10`, `OED-01`–`OED-06`, non-empty checklists & photo prompts, numeric hard gates), computes a deterministic SHA-256 fingerprint, and outputs:
   - `config/process-flow.generated.json` (imported directly by Frontend 3D labels, Mobile SOP Checklists, QR Validator, and Worker API).
   - `config/d1-seed.generated.sql` (D1-safe `INSERT OR REPLACE` seed statements with zero raw `BEGIN/COMMIT`).
4. Build scripts run `node scripts/sync-master-flow.mjs --check` first so stale builds fail fast.

---

## 4. Reuse Audit of Legacy Codebases (`_legacy/` & `assets-pipeline/`)

| Existing Source | Action | Specific Modules & Reasoning |
|---|---|---|
| `_legacy/v3-voxel-prototype/worker/SupplyChainRoom.ts` | **PORT & EXTEND** | Already implements Cloudflare Durable Objects **WebSocket Hibernation API** (`acceptWebSocket`, `serializeAttachment`, peer presence). Extend with `EVIDENCE_ADDED` broadcast, room join token validation, role locking, and DO Alarm 24h TTL cleanup. |
| `_legacy/v3-voxel-prototype/worker/d1MirrorSchema.sql.ts` | **PORT & EXTEND** | Already defines 43 normalized SQLite tables matching `M2L-ERP-MASTER-2026`. Extend with `punnets` (`QR-L1`), `evidence` (R2 key + SHA-256), `sop_executions`, `sop_definitions`, and `qr_gate_definitions`. |
| `_legacy/v3-voxel-prototype/worker/erpEngine.ts` | **PORT & REFACTOR** | Reuse hard-gate engine (`FASTag > ₹1,000`, 4-Bucket QC, FIFO, Zero-Mixing, OEDs); replace hardcoded constants with `config/process-flow.generated.json` reads and add `env.DB.batch([...])` D1 mirroring. |
| `_legacy/v3-voxel-prototype/src/sync/` (`protocol.ts`, `useRoomSocket.ts`) | **PORT & EXTEND** | Reuse Zod WebSocket contracts and auto-reconnecting socket hook; add `lastEventSeq` catch-up, IndexedDB offline queue, and `EVIDENCE_ADDED` events. |
| `_legacy/v3-voxel-prototype/src/scene/voxel/PixelTextureAtlas.ts` | **PORT & UPGRADE** | Reuse `THREE.NearestFilter` pixel texture generator + `#1D4F06` dark-ink borders; expand with golden-hour hero textures & PhotoCraft CLI decal sheets. |
| `assets-pipeline/voxel-batch1/src/` (`voxelEngine.js`, `batch1Assets.js`, `physicsKit.js`) | **PORT TO TS** | Port modular `VOXEL_UNIT = 0.05m` packaging builders (strawberries, 250g punnets, 2-punnet inner box, cutaway EPS master box, heavy harvest crate, spring damper) into the unified Three.js voxel builder + GLB exporter. |
| `_legacy/v2-lowpoly-app/src/models/ICBOXModel.tsx` | **DROP** | Yellow `ICBOX` is permanently retired. |
| `_legacy/v2-lowpoly-app/src/models/LowPoly*.tsx` | **DROP** | Replaced by crisp painted-pixel voxel meshes (`WORLD_Locked_Voxel_Style.png`). |

---

## 5. Target Production Monorepo Layout (When Coding Begins)

```text
M2Labo_Digital_Twin/
├── config/
│   ├── process-flow.generated.json      # Compiled SSOT from MASTER_PROCESS_FLOW.md
│   └── d1-seed.generated.sql            # Compiled D1/SQLite seed statements
├── migrations/                          # Wrangler D1 SQL migrations (0001_init.sql ...)
├── public/
│   ├── models/                          # Meshopt-compressed .glb voxel packs (<4 MB total)
│   ├── textures/                        # NearestFilter painted-pixel atlases (.webp)
│   ├── video/                           # 0:45 Watch the Flow highlight loop (<=6 MB) + poster
│   └── qr-codes/                        # Baseline SVGs for offline print kit
├── scripts/
│   ├── sync-master-flow.mjs             # SSOT compiler (LIVE & VERIFIED)
│   ├── build-voxel-assets.mjs           # Procedural Three.js -> GLB -> gltf-transform pipeline
│   └── cut-hero-video.ps1               # FFmpeg 0:45 highlight loop + WebP preview builder
├── src/
│   ├── main.tsx & App.tsx               # Shell + 3-tab router + /play/:roomId + /scan
│   ├── styles/tokens.css                # Unified farm + glassmorphism tokens
│   ├── data/processFlow.ts              # Typed loader over config/process-flow.generated.json
│   ├── sync/                            # protocol.ts, useRoomSocket.ts, offlineQueue.ts
│   ├── scene/                           # R3F Canvas, VoxelWorld, Cutaways, Vehicles, Trail, Camera
│   ├── components/
│   │   ├── hero/                        # TopBar, HeroOverlay, LiveBatchCard, Stepper, BottomDock
│   │   ├── erp/                         # 12 ERP modules, OED Switchboard, Recall CTE, Print QR
│   │   ├── live/                        # LiveRunMenu, PairingModal, VirtualPhoneDrawer, ChaosBar
│   │   └── mobile/                      # MobileScanner, GateChecklist, CameraEvidenceCapture
│   └── routes/                          # WorldPage, ErpPage, LiveRunPage, MobilePlayPage
├── worker/
│   ├── index.ts                         # Hono router (/api/*, /ws/*) + Static Assets fallback
│   ├── SupplyChainRoom.ts               # Durable Object (SQLite + WebSocket Hibernation)
│   ├── erpEngine.ts                     # Authoritative server state machine & hard gates
│   ├── d1Mirror.ts                      # Atomic env.DB.batch([...]) writer & recall queries
│   ├── mediaRoutes.ts                   # R2 photo upload (SHA-256 + magic-byte check) & Range stream
│   └── env.d.ts                         # Generated via `wrangler types`
├── tests/                               # Vitest + @cloudflare/vitest-plugin + Playwright E2E
├── wrangler.jsonc                       # Workers + Assets + D1 + R2 + KV + DO config
└── package.json                         # React 19, Vite 6, R3F 9, Three, Tailwind 4, Hono, Zod
```

---

## 6. Six-Phase Implementation Roadmap

| Phase | Goal | Key Deliverables | Exit / Verification Gate |
|---|---|---|---|
| **Phase 0** | App Scaffold & Toolchain | `package.json`, Vite + `@cloudflare/vite-plugin`, Tailwind v4, Hono Worker skeleton, `wrangler.jsonc`, `wrangler types`, `prebuild` hook running `sync-master-flow.mjs --check` | `pnpm typecheck`, `pnpm build`, `sync-master-flow.mjs --check` all exit `0` |
| **Phase 1** | Hero Recreation + 3D Voxel World | Full `Supply Chain World` recreating `HERO_Homepage_Journey_Dashboard.png` in painted-pixel voxel style (`WORLD_Locked_Voxel_Style.png`), 6 zones, glowing highway, `Map View`, `Process Flow` 7-swimlane view | Desktop `≥55 FPS` (`≤80` draw calls), visual diff matches hero composition, 2D fallback tested |
| **Phase 2** | Cloudflare Backend (D1 + R2 + KV + DO) | Provision `m2labo-erp-db` (D1), `m2labo-evidence-media` (R2), `M2LABO_CONFIG_KV` (KV); migrate 44 tables + `d1-seed.generated.sql`; wire `SupplyChainRoom` DO + Hono API + R2 media routes | `@cloudflare/vitest-plugin` passes all hard-gate, mass-balance, FIFO, Zero-Mixing & R2 SHA-256 tests |
| **Phase 3** | Live Run QR Sync & Mobile Camera Capture | Pairing QR + 2-phone multiplayer + solo Virtual Phone Drawer; `@yudiel/react-qr-scanner` + native URI deep-link; per-gate SOP checklists from SSOT; rear camera → WebP → R2 → live 3D pin; Chaos Menu; IndexedDB offline queue | Real phone scans TV QR → `<150 ms` 3D truck animation + photo thumbnail pinned in 3D & ERP |
| **Phase 4** | Demo ERP Console (`M01–M25`) | All 12 ERP views, live `OED-01..06` policy simulator updating 3D vehicles/curves, 1-click FSSAI recursive CTE recall, Ichigo Pops tracker, Printable A4 QR Kit | Playwright E2E verifies full `QR-01` → `QR-10` audit run + recall trace + print preview |
| **Phase 5** | Videos, Polish & Custom Domain Launch | Upload 2 full 720p MP4s to R2, cut `0:45` `Watch the Flow` loop, Lighthouse/CWV + WCAG 2.2 AA audit, deploy to `m2labo.buildsrivatsa.qzz.io` & `ichigo.buildsrivatsa.qzz.io` | Production HTTPS camera test on Android & iOS, zero console errors, `wrangler tail` clean |
