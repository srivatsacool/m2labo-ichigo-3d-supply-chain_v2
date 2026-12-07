# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: React 19 + Vite + React Three Fiber / Three.js + Tailwind CSS v4 + Hono API deployed 100% on Cloudflare (Workers + Static Assets, D1, R2, KV, and SQLite Durable Objects WebSocket Hibernation) on personal domain `buildsrivatsa.qzz.io` (`m2labo.buildsrivatsa.qzz.io` / `ichigo.buildsrivatsa.qzz.io`).

## Users

- **Portfolio Reviewers & Hiring Managers / Executives:** Exploring a live interactive showcase of an end-to-end agricultural cold-chain digital twin and ERP product on laptop or large screen.
- **M²Labo Bharat Operations Team & Leadership (Headed by Devang):** Walking through daily strawberry cold-chain procedures (`Igatpuri → Andheri MIDC → Mumbai`), inspecting open executive decisions (`OED-01..06`), and testing process changes synced from `MASTER_PROCESS_FLOW.md`.
- **Live Demo / Field Pilot Operators (1–2 Mobile Phones + Laptop/TV):** Acting as on-ground staff (Farm Lead, Driver, MIDC QC, Fulfilment, Rider, Reverse Clerk) scanning QR codes on their phones, ticking SOP checklists, and capturing real camera photos while watching the 3D Digital Twin move live.

## Product Purpose

Turn M²Labo Bharat's real Japanese-Indian hydroponic strawberry cold chain (`ICHIGO®` Maharashtra & `Vegibus India`) into a unified three-tab web product—combining an interactive 3D Voxel Digital Twin, a Cloudflare D1-backed Demo ERP, and a two-device Playable Live QR App—where editing one plain-English master Markdown file (`MASTER_PROCESS_FLOW.md`) keeps every 3D stage, SOP checklist, QR gate, and database seed synchronized.

## Positioning

Unlike static supply-chain dashboards or disconnected mockup demos, a user can open the 3D Digital Twin on a laptop or TV, scan a QR code on 1–2 real mobile phones, execute server-enforced cold-chain SOP checklists with real camera photo uploads into Cloudflare R2, and watch the 3D world and relational Cloudflare D1 ERP advance live in under 150 ms.

## Operating Context

- **Physical Corridor:** HiMedia Laboratories / Higronics hydroponic polyhouse at Igatpuri (upstream supplier; vertical hydroponic towers & robotic harvesters sit outside M²Labo custody) → Igatpuri Farm Handover Dock (`QR-01`, where M²Labo custody begins) → `120–135 km` line-haul via Kasara Ghat (`NH-160`) or Samruddhi Mahamarg Expressway (`76 km`) → Andheri MIDC Cold Hub (plus Ghatkopar & Matunga satellite references) → Mumbai B2B/B2C last-mile delivery → Dual-Loop Reverse Logistics (Flow A Mumbai↔MIDC, Flow B MIDC↔Igatpuri).
- **Devices & Lighting:** Viewed in bright daytime offices/classrooms on laptops or TVs alongside handheld smartphones in cold rooms, loading bays, or presentation rooms.
- **ADHD-Friendly Operations:** Operations change frequently; all rules stay anchored in `M2Labo/02_MASTER_PROCESS/MASTER_PROCESS_FLOW.md` and compile cleanly via `scripts/sync-master-flow.mjs`.

## Capabilities and Constraints

- **Three Integrated Tabs:** (1) `Supply Chain World` (3D Voxel Digital Twin + 2D Map View + 7-Swimlane Process Flow), (2) `ERP Dashboard` (Demo ERP on Cloudflare D1 + OED simulator + 1-click FSSAI recall trace + Printable A4 QR Kit), (3) `Live Run` (dedicated playable hybrid mode with its own menu, Pairing QR for 1–2 phones, solo Virtual Phone Drawer, Chaos/Exception simulator).
- **Server-Enforced Hard Gates:** Core pulp `≤ 4.5°C` (`1–2°C` UC Davis pilot toggle), Transit hold `5.0°C`, Frozen `≤ -18.0°C`, Driver Auth `PASS` + `FASTag > ₹1,000` (`HOLD DISPATCH` if failed), Cold Van cabin probe once vs Normal Van active logger LED per EPS box, 4-Bucket Mass Balance (`B1+B2+B3+B4 = Received`), FSSAI `B3 → B2` hard block, Strict FIFO (`T1` primary / `T2` fallback), Zero Doorstep Abandonment (Cold RTO), Dual Reverse Zero-Mixing Firewall (Flow A vs Flow B).
- **100% Cloudflare Stack:** Workers + Static Assets (`≤ 25 MiB`/file), D1 (`env.DB.batch([...])` only; no raw `BEGIN`/`COMMIT`), R2 Standard storage for mobile photos (SHA-256 verified) & 720p videos, KV for config/OEDs, SQLite Durable Objects (`SupplyChainRoom`) using WebSocket Hibernation API.
- **Retired Elements (Never Include):** Legacy yellow `ICBOX`, upstream dawn-picking / `picker_id` forms, Zoho Books references.
- **Explicitly Undecided Operational Items (Do Not Present as Finalized):** `OED-01..06` executive decisions; `DISC-01` (high-harvest crates vs EPS boxes); `DISC-02` (Ghatkopar/Matunga hubs & public-transit/2 km rider mode); `DISC-05` (ColdCube 35L `34 kg` vs `35.3 L` capacity discrepancy); B2B bulk rate card.

## Brand Commitments

- **Company & Brand:** M²Labo Bharat Pvt. Ltd. (`ICHIGO®` Maharashtra / `Vegibus India`, FSSAI `11526004000026`), headed by Devang.
- **User-Pinned Visual Direction:** 3D **voxel pixel-art style** with bright farm-like daylight/golden-hour color palette, crisp lights & shadows, modern **glassmorphism** UI, and recreating the panoramic homepage hero composition (`design/references/HERO_Homepage_Journey_Dashboard.png`) fused with the painted-pixel voxel world reference (`design/references/WORLD_Locked_Voxel_Style.png`).

## Evidence on Hand

- `../M2Labo/02_MASTER_PROCESS/MASTER_PROCESS_FLOW.md` & compiled `config/process-flow.generated.json` (4 core 250g SKUs `₹548–₹798`, `ICHIGO POPS` `₹349/₹449`, 10 QR gates + `QR-L1`, 6 OEDs, verified Mumbai vendors & carriers).
- `design/references/HERO_Homepage_Journey_Dashboard.png` (`1672×941`) & `design/references/WORLD_Locked_Voxel_Style.png`.
- `../M2Labo/07_MEDIA_AND_ASSETS/videos/` — two real 720p explainer MP4s (`6m 58s` & `6m 48s`).
- `assets-pipeline/voxel-batch1/` — working procedural Three.js voxel packaging & spring-physics starter kit.
- **Absences (Must Not Fabricate):** Live customer testimonials, live real-time farm sensor feeds (demo uses synthetic/simulated batches labeled clearly as live demo), verified B2B rate card.

## Product Principles

1. **Spatial Truth First:** Let the 3D supply chain world carry understanding immediately; reveal dense ERP forms and checklists progressively on demand.
2. **Real Physical Agency:** Every QR scan and real phone photo must trigger an unmistakable physical reaction in both the 3D Digital Twin and the relational ERP.
3. **One Master File, Zero Drift:** All operational numbers, checklists, and rules flow automatically from `MASTER_PROCESS_FLOW.md`.
4. **Honest Operational Guardrails:** Separate locked SOP rules from pending OED simulations and synthetic demo numbers clearly.
5. **ADHD-Calm & One-Thumb Fast:** Keep navigation shallow (3 tabs), drawers non-overlapping, and mobile scanner actions effortless with one thumb.

## Accessibility & Inclusion

- WCAG 2.2 AA contrast across all glassmorphic surfaces (with opaque `prefers-reduced-transparency` fallback).
- Triple-encoded operational states (color + icon + short text label, never color alone).
- Full `prefers-reduced-motion` support and 2D interactive fallback (`Map View` / `Process Flow`) when WebGL is unavailable.
- ADHD-friendly cognitive load caps: max 1 open inspector drawer, clear reset/snap-back affordances.
