# Project Instructions — `M2Labo_Digital_Twin`

Supplements (never replaces) [D:\Brain\AGENTS.md](file:///D:/Brain/AGENTS.md). Every agent working in `D:\Brain\03_Projects\M2Labo_Digital_Twin` must follow these project rules.

## 1. Single Source of Truth (SSOT) Rule
- **Never hardcode** supply-chain stage labels, temperature limits, SKU prices, SOP checklists, photo prompts, or OED defaults in React/Worker code.
- All operational domain data MUST be read from [config/process-flow.generated.json](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/config/process-flow.generated.json) or seeded from [config/d1-seed.generated.sql](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/config/d1-seed.generated.sql).
- If domain rules change, update [M2Labo/02_MASTER_PROCESS/MASTER_PROCESS_FLOW.md](file:///D:/Brain/03_Projects/M2Labo/02_MASTER_PROCESS/MASTER_PROCESS_FLOW.md) first, then run `node scripts/sync-master-flow.mjs`.
- Run `node scripts/sync-master-flow.mjs --check` in verification before any release.

## 2. Cloudflare Workers & Storage Rules
- Keep `compatibility_date` current (`2026-12-06` or newer) with `compatibility_flags: ["nodejs_compat"]`.
- Always enable BOTH `observability.enabled: true` AND `observability.traces.enabled: true` in `wrangler.jsonc`.
- Run `wrangler types` after any change to `wrangler.jsonc` bindings.
- **Cloudflare D1:** NEVER send raw `BEGIN` / `COMMIT` / `ROLLBACK` SQL strings to D1. Always group atomic multi-statement writes with `env.DB.batch([...])`.
- **Cloudflare R2:** Store heavy binaries (evidence photos, full-length MP4 videos) in R2 (`Standard` storage class only to preserve Free Tier eligibility) and persist metadata + SHA-256 checksums in D1/DO SQLite. Never bundle files `> 25 MiB` inside Workers Static Assets.
- **Durable Objects:** Use SQLite-backed Durable Objects (`new_sqlite_classes`) with the **WebSocket Hibernation API** (`ctx.acceptWebSocket`, `ws.serializeAttachment`, `webSocketMessage`, `webSocketClose`, `webSocketError`).

## 3. 3D Voxel Craft & Domain Guardrails
- **Painted-Pixel Voxel Standard:** All voxel textures MUST use `THREE.NearestFilter` (no blurry bilinear smoothing) with `#1D4F06` dark-ink pixel border accents and grounded `PCFSoftShadowMap` shadows.
- **Absolute Ownership Boundary:** M²Labo custody begins strictly at Igatpuri Farm Handover (`QR-01`). HiMedia Laboratories / Higronics polyhouses & robotic harvesters are rendered visibly *outside* the custody fence.
- **Retired Items (Banned From Code & 3D):** Legacy yellow `ICBOX`, upstream dawn-picking / `picker_id` forms, and Zoho Books references.
- **Hard Gates (Server-Enforced):** Core pulp `≤ 4.5°C` (`1–2°C` pilot toggle), Transit hold `5.0°C`, Frozen `≤ -18.0°C`, `FASTag > ₹1,000` + Driver Auth `PASS`, 4-Bucket Mass Balance (`B1+B2+B3+B4 = Recv`), `B3 → B2` FSSAI hard block, Strict FIFO (`T1` primary / `T2` fallback), Zero Doorstep Abandonment (Cold RTO), Dual Reverse Zero-Mixing Firewall (Flow A MIDC vs Flow B Igatpuri).

## 4. Reuse First
Before building new modules from scratch, inspect `_legacy/v3-voxel-prototype/` and `assets-pipeline/voxel-batch1/` (see [_legacy/README.md](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/_legacy/README.md)).
