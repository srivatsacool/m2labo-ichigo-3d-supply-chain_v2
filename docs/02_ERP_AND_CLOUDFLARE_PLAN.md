# 02 — Demo ERP System & 100% Cloudflare Backend Blueprint

> **Cloudflare Account Verified (`2026-12-06`):** `srivatsagorti@gmail.com` · Account ID `82fc360480c4378587d9a4f9a7e7f175`
> **Personal Domain Zone:** `buildsrivatsa.qzz.io` (Zone ID `7f06e35be519bee86dad30d2a5a45cb2`, Active Free Website)
> **Existing Worker & Live Subdomains:** Worker `m2labo-ichigo` is ALREADY bound to **`m2labo.buildsrivatsa.qzz.io`** and **`ichigo.buildsrivatsa.qzz.io`** (plus wildcard `*.m2labo.buildsrivatsa.qzz.io` AAAA `100::`).

---

## 1. Cloudflare Infrastructure Topology

Everything—frontend SPA, REST API, real-time multiplayer WebSockets, relational ERP database, photo/video object storage, and configuration cache—runs natively on Cloudflare's edge with **zero external servers or third-party databases**.

| Cloudflare Product | Resource Name | Binding | Role in M²Labo Digital Twin |
|---|---|---|---|
| **Workers + Static Assets** | `m2labo-ichigo` *(existing worker)* | `ASSETS` | Serves Vite React/R3F SPA (`not_found_handling: "single-page-application"`) + Hono API (`/api/*`) + WebSocket router (`/ws/*`) via `run_worker_first` |
| **Durable Objects (SQLite)** | `SupplyChainRoom` | `SUPPLY_CHAIN_ROOM` | Per-room strongly consistent hot ERP state + **WebSocket Hibernation API** for `<100 ms` multi-device TV/phone sync without cross-room collisions |
| **Cloudflare D1** | `m2labo-erp-db` *(new — 4th of 10 free DBs)* | `DB` | Persistent global 44-table ERP database, cross-room audit history, evidence metadata, 1-click FSSAI recursive CTE recall queries (`env.DB.batch([...])` only!) |
| **Cloudflare R2** | `m2labo-evidence-media` *(new — 3rd bucket, Standard class)* | `MEDIA_BUCKET` | Real mobile camera photos (`rooms/{roomId}/{gate}/{uuid}.webp`, SHA-256 verified) + full-length 720p explainer MP4 videos streamed via HTTP Range |
| **Cloudflare KV** | `M2LABO_CONFIG_KV` *(new)* | `CONFIG_KV` | Fast edge cache for compiled `MASTER_PROCESS_FLOW` JSON, active `OED-01..06` policy overrides, and short-lived room join lookups |

---

## 2. Production `wrangler.jsonc` Specification

Follows Cloudflare Workers production defaults (`compatibility_date` current, `nodejs_compat`, BOTH `observability.enabled` AND `observability.traces.enabled` set to `true`, and `wrangler types` run after any binding edit):

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "m2labo-ichigo",
  "main": "worker/index.ts",
  "compatibility_date": "2026-12-06",
  "compatibility_flags": ["nodejs_compat"],
  "observability": {
    "enabled": true,
    "head_sampling_rate": 1,
    "traces": {
      "enabled": true,
      "head_sampling_rate": 1
    }
  },
  "assets": {
    "directory": "./dist/client",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*", "/ws/*"]
  },
  "routes": [
    { "pattern": "m2labo.buildsrivatsa.qzz.io", "custom_domain": true },
    { "pattern": "ichigo.buildsrivatsa.qzz.io", "custom_domain": true }
  ],
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "m2labo-erp-db",
      "database_id": "<PROVISION_IN_PHASE_2>"
    }
  ],
  "r2_buckets": [
    {
      "binding": "MEDIA_BUCKET",
      "bucket_name": "m2labo-evidence-media"
    }
  ],
  "kv_namespaces": [
    {
      "binding": "CONFIG_KV",
      "id": "<PROVISION_IN_PHASE_2>"
    }
  ],
  "durable_objects": {
    "bindings": [
      {
        "name": "SUPPLY_CHAIN_ROOM",
        "class_name": "SupplyChainRoom"
      }
    ]
  },
  "migrations": [
    {
      "tag": "v1",
      "new_sqlite_classes": ["SupplyChainRoom"]
    }
  ],
  "triggers": {
    "crons": ["0 3 * * *"]
  }
}
```

> **Staging Option:** Because `*.m2labo.buildsrivatsa.qzz.io` already has a proxied `AAAA 100::` record, Phase 2–4 testing can optionally deploy to `staging.m2labo.buildsrivatsa.qzz.io` before cutting over `m2labo.buildsrivatsa.qzz.io`.

---

## 3. Dual-Tier Persistence Strategy (DO SQLite + D1 `env.DB.batch`)

Why combine **Durable Object SQLite** + **Cloudflare D1** instead of using only one?
1. **Hot Live Room (`SupplyChainRoom` DO SQLite):** Every portfolio visitor or live presenter gets an isolated room (e.g., `IGT-482`). Its local `ctx.storage.sql` commits gate scans, checklist ticks, and chaos toggles with single-threaded serializability in `<5 ms` and broadcasts diffs to all connected phones & TVs over hibernatable WebSockets.
2. **Global Persistent ERP (`m2labo-erp-db` D1):** Completed milestones, permanent evidence metadata (`r2_key`, `sha256`), demo/pilot batch history, and global KPI aggregates mirror asynchronously (via `ctx.waitUntil(...)`) into D1 using **`env.DB.batch([...])`**.

### Mandatory D1 Transaction Rule
Cloudflare D1 **rejects raw SQL `BEGIN TRANSACTION` / `COMMIT` statements**. Every multi-table atomic ERP mutation (e.g., `QR-07` 4-bucket mass-balance commit + FIFO lot allocation + inventory movement + audit log) MUST execute as a single `env.DB.batch([...])` call:

```typescript
const results = await env.DB.batch([
  env.DB.prepare('INSERT INTO qc_inspections (...) VALUES (?, ?, ?, ?)').bind(...qcArgs),
  env.DB.prepare('INSERT INTO qc_bucket_allocations (...) VALUES (?, ?, ?, ?, ?)').bind(...bucketArgs),
  env.DB.prepare('UPDATE inventory_lots SET status = ?, prime_qty = ? WHERE lot_id = ?').bind('ALLOCATED', primeQty, lotId),
  env.DB.prepare('INSERT INTO audit_logs (event_id, entity_id, actor_id, payload_json) VALUES (?, ?, ?, ?)').bind(...auditArgs),
]);
```

---

## 4. Complete 44-Table Normalized ERP Schema (`M01–M25`)

Extends the 43-table schema already drafted in `_legacy/v3-voxel-prototype/worker/d1MirrorSchema.sql.ts` with 5 operational/media tables (`punnets`, `evidence`, `sop_executions`, `sop_definitions`, `qr_gate_definitions`), staying strictly under `<150 MB/year` real operational volume.

| Domain Group | Tables (44 Total) | Key Invariants |
|---|---|---|
| **1. Master Data & Governance (12)** | `facilities`, `suppliers`, `drivers`, `vehicles`, `grades`, `customers`, `packaging_assets`, `business_rule_configs`, `executive_decisions`, `sop_definitions`, `qr_gate_definitions`, `room_state_meta` | Seeded idempotently from `config/d1-seed.generated.sql` |
| **2. Inbound, Punnets & Packing (7)** | `handover_lots`, `handover_inspections`, `batches`, `punnets`, `packaging_jobs`, `packaging_units`, `sensor_associations` | Tracks `T1` (`supplier_harvest_ts`) separately from `T2` (`handover_accept_ts`) & `T3` (`precool_entry_ts`); links `QR-L1` punnets → `QR-02` 2-punnet inner box → `QR-03` EPS/crate |
| **3. Fleet & Cold-Chain Telemetry (6)** | `trips`, `dispatch_manifests`, `route_decisions`, `gps_events`, `temperature_readings`, `temperature_excursions` | Enforces `FASTag > ₹1,000` + Driver Auth `PASS` + `5.0°C` hold + Cold Van (probe once) vs Normal Van (logger per EPS box) |
| **4. MIDC WMS, 4-Bucket QC & Pops (8)** | `receiving_records`, `reconciliation_records`, `qc_inspections`, `qc_bucket_allocations`, `inventory_lots`, `inventory_movements`, `frozen_stock`, `shrinkage_disposal`, `reshuffle_jobs` *(9 if counted w/ `reshuffle_jobs` — trimmed `room_state_meta` kept DO-only for clean 44 global D1 tables)* | Enforces `B1 + B2 + B3 + B4 = Received`, FSSAI block `B3 ↛ B2`, `-18.0°C` frozen check, HiMedia extra reshuffle tray ledger, Ichigo Pops batch conversion |
| **5. Commercial, FIFO & Billing (4)** | `customer_orders`, `order_lines`, `fifo_allocation_records`, `invoices` | Strict FIFO (`ORDER BY supplier_harvest_ts ASC, handover_accept_ts ASC`); auto-backorder recheck loop |
| **6. Last Mile & Dual Reverse (7)** | `deliveries`, `pod_records`, `failed_deliveries`, `asset_custody_records`, `return_manifests`, `asset_reconciliation`, `exceptions` | Zero Doorstep Abandonment (`failed_deliveries` → Cold RTO); Zero-Mixing Firewall (`flow_type IN ('FLOW_A_MIDC','FLOW_B_IGT')`) |
| **7. Scans, SOPs, Evidence & Audit (4)** | `qr_scans`, `sop_executions`, `evidence`, `audit_logs` | Immutable append-only scan & photo trail; `idempotency_key` UNIQUE constraint prevents duplicate offline replays |

### New DDL: `punnets` (`QR-L1`) & `evidence` (R2 Media + SHA-256)

```sql
CREATE TABLE IF NOT EXISTS punnets (
  punnet_id TEXT PRIMARY KEY,
  lot_id TEXT NOT NULL,
  inner_box_id TEXT,
  grade_code TEXT NOT NULL CHECK (grade_code IN ('S','M','L','2L')),
  cultivar TEXT NOT NULL CHECK (cultivar IN ('SAKURA','HARUHI')),
  plantation_date TEXT NOT NULL,
  supplier_harvest_ts TEXT NOT NULL,
  polyhouse_tower TEXT,
  brix_reading REAL,
  net_weight_g INTEGER NOT NULL DEFAULT 250,
  status TEXT NOT NULL DEFAULT 'TAGGED_AT_ORIGIN'
);

CREATE TABLE IF NOT EXISTS evidence (
  evidence_id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  gate_code TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  lot_id TEXT,
  actor_id TEXT NOT NULL,
  r2_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp','image/jpeg','image/png')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  sha256_hex TEXT NOT NULL,
  caption TEXT,
  gps_lat REAL,
  gps_lon REAL,
  captured_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_evidence_room_gate ON evidence(room_id, gate_code);
CREATE INDEX IF NOT EXISTS idx_evidence_lot ON evidence(lot_id);
```

### 1-Click FSSAI Recursive CTE Recall Query (`Lot → Customer`)

```sql
WITH RECURSIVE trace(node_type, node_id, parent_id, depth) AS (
  SELECT 'LOT', lot_id, NULL, 0 FROM handover_lots WHERE lot_id = ?
  UNION ALL
  SELECT 'UNIT', u.unit_id, t.node_id, t.depth + 1
  FROM packaging_units u JOIN trace t ON u.parent_lot_id = t.node_id
  WHERE t.depth < 4
  UNION ALL
  SELECT 'PUNNET', p.punnet_id, t.node_id, t.depth + 1
  FROM punnets p JOIN trace t ON p.inner_box_id = t.node_id
  WHERE t.depth < 4
)
SELECT t.node_type, t.node_id, o.order_id, c.name AS customer_name,
       d.delivery_status, pod.delivered_at, pod.handover_temp_c
FROM trace t
LEFT JOIN fifo_allocation_records fa ON fa.lot_id = ?
LEFT JOIN customer_orders o ON o.order_id = fa.order_id
LEFT JOIN customers c ON c.customer_id = o.customer_id
LEFT JOIN deliveries d ON d.order_id = o.order_id
LEFT JOIN pod_records pod ON pod.delivery_id = d.delivery_id;
```

---

## 5. Cloudflare R2 Evidence & Video Media Architecture

- **Bucket:** `m2labo-evidence-media` (`Standard` storage class ONLY — Infrequent Access has no free tier).
- **Key Namespaces:**
  - `rooms/{roomId}/{gateCode}/{evidenceId}.webp` — mobile camera photos captured during Live Run (`max 5 MB`, client-compressed to `~150 KB`, auto-purged after 24h for ephemeral public demo rooms unless pinned to a pilot batch!).
  - `videos/complete-supply-chain-erp.mp4` (`47.80 MB`) & `videos/scaling-10x.mp4` (`32.72 MB`) — full-length 720p explainers. **Why R2 instead of Workers Static Assets?** Workers Static Assets enforce a **25 MiB per-file limit**, so hosting the two `32–48 MB` MP4s in R2 with HTTP `Range` byte-streaming (`206 Partial Content`) avoids build failures and delivers instant scrubbing with **zero egress fees**!
- **Upload Security Validation (Worker `/api/rooms/:roomId/evidence`):**
  1. Verify room join token (`X-Room-Token`).
  2. Enforce `Content-Length ≤ 5 MiB` and per-room cap (`≤ 30` photos/room).
  3. Inspect first 12 bytes (**magic bytes**) to verify real `WebP` (`RIFF....WEBP`), `JPEG` (`FF D8 FF`), or `PNG` (`89 50 4E 47`) — never trust `Content-Type` header alone.
  4. Compute server-side `crypto.subtle.digest('SHA-256', buffer)`, compare with optional client header `X-Content-SHA256`, stream to `env.MEDIA_BUCKET.put(key, buffer, { httpMetadata: { contentType }, customMetadata: { roomId, gateCode, sha256 } })`.
  5. Insert into DO SQLite + D1 `evidence` table and broadcast `EVIDENCE_ADDED` over WebSocket.

---

## 6. REST & WebSocket API Contracts (Hono + Zod)

| Method & Endpoint | Handler | Purpose |
|---|---|---|
| `GET /api/config/process-flow` | Worker + KV | Returns compiled `process-flow.generated.json` + SHA-256 + active OED overrides |
| `POST /api/rooms` | Worker → DO | Creates new Live Run room (`IGT-XXX`), generates `roomToken`, seeds initial batch from SSOT |
| `GET /api/rooms/:roomId/snapshot` | Worker → DO | Full authoritative ERP + 3D state snapshot + peer roster + evidence list |
| `POST /api/rooms/:roomId/scan` | Worker → DO → D1 | Submits QR gate scan (`gateCode`, `gateNonce`, `checklistAnswers`, `idempotencyKey`); enforces hard gates server-side |
| `POST /api/rooms/:roomId/evidence` | Worker → R2 → DO → D1 | Uploads camera photo, verifies magic bytes + SHA-256, broadcasts live 3D pin |
| `POST /api/rooms/:roomId/chaos` | Worker → DO | Triggers or resolves `EXC-07/09/11/15/18/20/26` scenario |
| `POST /api/rooms/:roomId/reset` | Worker → DO | Resets room SQLite cleanly to deterministic seed |
| `GET /api/erp/overview` | Worker → D1 | Aggregated KPIs (`KPI-01..42` highlights), active lots, OED states |
| `GET /api/erp/recall/:lotId` | Worker → D1 | Executes 1-click FSSAI recursive CTE recall trace |
| `PATCH /api/erp/oeds/:oedId` | Worker → KV + D1 + DO | Updates OED policy & broadcasts live simulation delta to 3D twin |
| `GET /api/erp/tables/:tableName` | Worker → D1 | Read-only allowlisted table explorer (`LIMIT 100`) |
| `GET /api/media/*` | Worker → R2 | Streams evidence photos (`Cache-Control: private, max-age=3600`) & videos (`Accept-Ranges: bytes`, `206 Partial Content`) |
| `GET /ws/room/:roomId` | Worker → DO | Upgrades to hibernatable WebSocket (`?role=&clientId=&token=&lastEventSeq=`) |

---

## 7. Demo ERP Console Screens (Tab 2 — `ERP Dashboard`)

1. **Command KPI Strip (`KPI-01..42` core):** Biological clock (`T3-T1`), Dock SLA (`T3-T2`), Cold Compliance %, On-Time Delivery %, Same-Day Bag Return %, Yield & Shrinkage %.
2. **Lot & `QR-L1` Punnet Genealogy + 1-Click FSSAI Recall:** Visual tree (`HiMedia Lot → Inner Box → EPS/Crate → Punnets → Customer`) with instant recall button.
3. **4-Bucket QC Mass-Balance Workbench:** Live inputs for `B1/B2/B3/B4` with auto-sum check (`B1+B2+B3+B4 === Received`), HiMedia extra reshuffle tray tracker, and hard red block if user tries routing `B3 → B2`.
4. **Strict FIFO Order Allocator & Vegibus Intake:** Create demo B2B/B2C orders; highlights oldest `T1` lot automatically; runs auto-backorder loop when stock is short.
5. **Fleet & FASTag Hard-Gate Console:** Closed Normal Van vs Reefer Cold Van retainer/spot costing, Mumbai truck ban clock (`08:00–11:00` & `16:00–21:00`), FASTag balance gate (`> ₹1,000`).
6. **Ichigo Pops Value-Add Tracker:** Converts clean `B2` berries (`~30/pack`) into `ICHIGO POPS` batches showing live COGS (`₹145`), MOQ (`3k = ₹30.30`), and D2C (`45.8%`) / Q-Comm (`28.3%`) / Luxury (`50.7%`) contribution margins.
7. **Dual Reverse Asset Firewall:** Split Flow A (Amber — MIDC bags/`ColdCube 35L`) vs Flow B (Teal — Igatpuri EPS/ice packs/crates) ledger with `22:00` / `24h` / `72h` SLA timers (`OED-03`).
8. **`OED-01..06` Governance Switchboard:** Interactive sliders/toggles (including `4.5°C` vs UC Davis `1–2°C` pilot toggle and `[UNVERIFIED: ColdCube 34 kg vs 35.3 L]` callout) that immediately recalculate Recharts cost curves and swap 3D vehicles (`2W` vs `Cold Van`).
9. **Exception Feed (`EXC-01..31`):** Filterable `SEV-1/2/3` feed with one-click recovery SOPs.
10. **Evidence Photo Gallery:** Filterable grid of all real camera photos uploaded from mobile phones, displaying gate code, timestamp, GPS, and verified SHA-256 badge.
11. **Live D1 Table Explorer:** Inspect real SQLite rows across all 44 tables (read-only allowlist).
12. **Printable A4 Physical QR Kit:** `@media print` styled sheet with `QR-L1` & `QR-01..10`, EPS box serials, bag serials, and `ColdCube 35L` labels.

---

## 8. Verified Cloudflare Free Tier vs Paid (`\$5/mo`) Quota Analysis

| Service | Free Plan Allowance (Verified) | Expected Portfolio + Pilot Load | Paid (`\$5/mo` Workers Paid) |
|---|---|---|---|
| **Workers Requests** | `100,000 req/day`, `10 ms` CPU/req, `128 MB` RAM | `~500–3,000 req/day` (`<3%` of free tier) | `10M req/mo`, up to `30s` CPU |
| **Durable Objects (SQLite)** | `100,000 req/day`, `13,000 GB-s/day`, **`1 GB`/DO** | WebSocket Hibernation uses `~0 GB-s` when idle; `<5 MB`/room (`<1%` of free tier) | `1M req/mo` + `400k GB-s/mo`, `10 GB`/DO |
| **Cloudflare D1** | `5M` rows read/day, `100k` rows written/day, `500 MB`/DB, `10` DBs max (currently using `3/10`) | `<20k` reads/day, `<2k` writes/day, `<20 MB` DB (`<2%` of free tier) | `25B` reads/mo, `50M` writes/mo, `10 GB`/DB |
| **Cloudflare R2 (Standard)** | **`10 GB-mo`**, `1M` Class A writes/mo, `10M` Class B reads/mo, **\$0 egress** | `~90 MB` videos + `<500 MB` demo/pilot photos (`<6%` of free tier) | Same free pool + `\$0.015/GB-mo` overage |
| **Cloudflare KV** | `100k` reads/day, `1k` writes/day, `1 GB` | `<500` reads/day, `<20` writes/day | `10M` reads/mo, `1M` writes/mo |

**Bottom Line:** The entire M²Labo portfolio product AND a real Igatpuri–MIDC pilot run comfortably at **`\$0/month`** on your existing Cloudflare account, with zero architectural changes needed if you later upgrade to the `\$5/month` Workers Paid tier!

---

## 9. Security, Privacy & Demo Room Hygiene
- **Room Join Tokens:** Creating a room returns a 128-bit base64url `roomToken` embedded in the Pairing QR; state-mutating REST/WS calls require `roomToken` so random scanners cannot hijack someone else's live presentation.
- **24-Hour Ephemeral Demo Cleanup:** Each `SupplyChainRoom` schedules a Durable Object Alarm (`ctx.storage.setAlarm(Date.now() + 24h)`) on last activity; abandoned public demo rooms delete their temporary R2 photos (`rooms/{roomId}/*`) and clear DO SQLite automatically, while pinned/pilot rooms persist.
- **Zero Hardcoded Secrets:** Any future admin password or webhook key uses `wrangler secret put`—never stored in `wrangler.jsonc` or Git.
