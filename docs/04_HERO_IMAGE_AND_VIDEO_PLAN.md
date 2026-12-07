# 04 — Homepage Hero Image Recreation & Video Production Plan

> **Primary Hero Target:** [HERO_Homepage_Journey_Dashboard.png](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/design/references/HERO_Homepage_Journey_Dashboard.png) (`1672×941`, `2.30 MB`)
> **Voxel Style Reference:** [WORLD_Locked_Voxel_Style.png](file:///D:/Brain/03_Projects/M2Labo_Digital_Twin/design/references/WORLD_Locked_Voxel_Style.png) (`9.09 MB`)
> **Source Videos:** [M2Labo/07_MEDIA_AND_ASSETS/videos/](file:///D:/Brain/03_Projects/M2Labo/07_MEDIA_AND_ASSETS/MEDIA_INDEX.md)

---

## 1. Layer-by-Layer Decomposition of `HERO_Homepage_Journey_Dashboard.png`

Instead of a static hero banner image, our landing view renders the **live interactive 3D Voxel Digital Twin** (`<Canvas>`) behind calibrated glassmorphic UI overlays that match the exact composition, reading hierarchy, and emotional warmth of `HERO_Homepage_Journey_Dashboard.png`.

```text
+---------------------------------------------------------------------------------------------------+
| [M2 M2Labo Bharat]          ( (o) Supply Chain World | [#] ERP Dashboard | [ ] Live Run )   [Bell][Av]
|                                                                                        [Sun 24C Mumbai]
| The Journey of                                                                                    |
| Every Strawberry                                                                                  |
| From Igatpuri farms to                  [v Kasara Ghat]                      [v Mumbai & Beyond]  |
| freshness at your doorstep                                 [v Andheri MIDC Hub]                   |
| [ > Explore the Journey ]    [v Igatpuri Farms]                                  +--------------+ |
|                                                                                  | Live Batch   | |
|                                     ~~~ Glowing Voxel Highway ~~~                | #IG-2026-1047| |
|   (Foreground Voxel            [Polyhouses]  [M2 Truck]  [MIDC Hub]  [Gateway]   | [In Transit] | |
|    Strawberries &                                                                | 4.5C PreCool | |
|    White Blossoms)                                                               | On Time 2h   | |
|                                                                      [M2 Scooter]| QR 5 / 10    | |
|        ( (v) Farm Handover -> (v) Processing -> (v) Transit -> (v) MIDC -> ((H)) Delivery -> ( ) )|
| +-------------------------+  +---------------------------------------------+  +-----------------+ |
| | Explore Different Views |  | Supply Chain at a Glance                    |  |   ( > )         | |
| | [3D] [Map] [Flow]       |  | [12,580]  [98%]  [99.2%]  [99%]             |  | Watch Flow 0:45 | |
| +-------------------------+  +---------------------------------------------+  +-----------------+ |
+---------------------------------------------------------------------------------------------------+
```

### Exact Zone-by-Zone Build Specification

1. **Top Floating Navigation Bar (`56 px` tall, `px-6 pt-4`):**
   - **Left:** Custom SVG `M2Labo Bharat` mark (bold red block `M2` with crisp green strawberry leaf sprouting from top-right corner, dark forest ink text). Built via `vectorcraft-cli` or clean inline SVG.
   - **Center:** Frosted light glassmorphic pill (`--glass-light`, `rounded-full`) containing the **3 Primary Tabs**:
     - `Supply Chain World` (active pill fill `#1D4B2C` deep forest green, white text, globe icon)
     - `ERP Dashboard` (grid icon, dark ink)
     - `Live Run` (QR frame icon, dark ink + pulsing emerald dot when a phone is connected!)
   - **Right:** Circular frosted notification bell button (with red badge dot when `exceptions.length > 0`) + user profile pill + floating frosted weather chip (`24°C Mumbai` w/ golden sun icon — clickable to toggle live **Igatpuri vs Mumbai** ambient weather telemetry!).

2. **Hero Left Editorial Block (`top: 108 px, left: 32 px`, over open warm sunlit sky):**
   - Headline (`Outfit`, `800` weight, tight `-0.025em` tracking):
     - Line 1: `The Journey of` (`#173B23` deep forest ink)
     - Line 2: `Every ` (`#173B23`) + `Strawberry` (`#D63333` vibrant strawberry crimson with a custom inline SVG hand-drawn crimson wave underline directly beneath `Strawberry`!)
   - Subtitle (`DM Sans`, `16 px`, `#2F4736`): `From Igatpuri farms to freshness at your doorstep`
   - Primary CTA (`rounded-full`, `#1D4B2C`, hover lift + soft shadow): `▶ Explore the Journey` — clicking smoothly transitions from the resting Hero Panorama into the animated `Follow Shipment` 3D tour while gliding the headline & foreground strawberries cleanly off-screen!

3. **Foreground Bottom-Left Voxel Strawberries & Blossoms:**
   - Rendered as a dedicated **foreground 3D cluster** (or crisp high-DPI voxel render layer) positioned in the lower-left frame corner (`x: -16%, y: -14%` relative to resting hero camera) with ripe crimson voxel strawberries, pixelated yellow seeds, bright green calyx leaves, and 5-petal white strawberry blossoms.
   - `pointer-events: none` so it never blocks canvas clicks; smoothly translates/fades out (`opacity: 0`, `translateY(40px)`, `450 ms`) the moment the user clicks `Explore the Journey`, orbits the camera, or enters `Live Run`.

4. **Four Floating 3D-Anchored Landmark Callout Pins:**
   - Projected from live 3D world anchors using R3F `<Html>` or 2D screen-space projection (with anti-overlap clamping):
     1. **`Igatpuri Farms`** (green check circle + dark frosted pill + teardrop strawberry icon)
     2. **`Kasara Ghat`** (green check circle + dark frosted pill + teardrop mountain icon)
     3. **`Andheri MIDC Hub`** (green check circle + dark frosted pill + teardrop warehouse icon)
     4. **`Mumbai & Beyond`** (green check circle + dark frosted pill + teardrop Gateway icon)
   - Clicking any pin flies the 3D camera directly to that station and opens its contextual inspector drawer!

5. **Right Floating `Live Batch` Glass Card (`228 px` wide, `--glass-light`):**
   - Header: Crisp voxel strawberry thumbnail + `Live Batch`, monospace batch ID (`Batch #IG-2026-1047`), soft mint pill (`In Transit` / live status from DO/D1).
   - 3 Live Telemetry Rows (bound directly to active room / D1 snapshot):
     - Thermometer badge → `4.5°C` `(Pre-Cool)` *(turns crimson on `EXC-07`/`EXC-11`)*
     - Truck badge → `On Time` `(ETA 2h)` *(switches to `Delayed` during `EXC-15` Ghat jam)*
     - QR badge → `QR Gates` `5 / 10` *(ticks live `1/10 → 10/10` as phone scans!)*

6. **Lower-Center Dark Frosted 6-Stage Milestone Stepper (`--glass-dark`, `rounded-2xl`):**
   - Renders the exact 6 milestones compiled from `config/process-flow.generated.json` (`stages[0..5]`):
     1. `Farm Handover (IGT)`
     2. `Processing`
     3. `Transit`
     4. `MIDC`
     5. `Delivery (Mumbai)` *(active node features bright white outer halo + neon-mint `#4ADE80` glow!)*
     6. `Completed`
   - Connecting progress bar glows emerald-mint up to the active stage and muted slate after.
   - Includes a subtle expand pill (`10 QR Gates ▾`) so operators can drill down to `QR-01`–`QR-10` without cluttering the hero resting view.

7. **Bottom 3-Card Dock (`gap-4`, `px-6 pb-5`):**
   - **Left Card — `Explore Different Views` (`--glass-dark`, `33%` width):** 3 rounded visual switcher cards:
     - **`3D Journey`** (warm cream/gold active ring glow)
     - **`Map View`** (clean stylized Igatpuri → Kasara/Samruddhi → MIDC → Ghatkopar/Matunga/Mumbai route map)
     - **`Process Flow`** (interactive 7-swimlane dark glowing node diagram ported from `07_MEDIA_AND_ASSETS/diagrams/master_process_flow.svg`)
   - **Center Card — `Supply Chain at a Glance` (`--glass-dark` frame + `--glass-cream-inset` warm ivory strip, `45%` width):** 4 crisp KPI tiles with bespoke illustrated icons (wired to D1 `/api/erp/overview`):
     - `Total Batches` (`12,580` / live demo counter)
     - `In Stock` (`98%`)
     - `Quality` (`99.2%`)
     - `On-Time Delivery` (`99%`)
   - **Right Card — `Watch the Flow` (`22%` width):** Rounded video preview thumbnail showing strawberry packing / 3D voxel flow with centered frosted glass play circle (`▶`) and bottom-right `0:45` duration badge. Clicking opens the glassmorphic **Video Theater Modal**.

---

## 2. Video Library & `0:45` Highlight Reel Production Plan

### Audited Video Assets (Now Organized in `M2Labo\07_MEDIA_AND_ASSETS\videos\`)

| Asset | File Size | Resolution / FPS | Duration | Hosting Target |
|---|---:|---|---:|---|
| `2026-12-02_Explainer_Complete_Digital_Supply_Chain_ERP_720p_30fps.mp4` | `47.80 MB` | `1280×720` @ `30 fps` | `6m 58s` | **Cloudflare R2** (`videos/complete-supply-chain-erp.mp4`) |
| `2026-12-01_Explainer_Scaling_10x_720p_24fps.mp4` | `32.72 MB` | `1280×720` @ `24 fps` | `6m 48s` | **Cloudflare R2** (`videos/scaling-10x.mp4`) |

> **Cloudflare Limit Guardrail:** Workers Static Assets enforce a **25 MiB per-file ceiling**. Both full-length MP4s (`32.72 MB` and `47.80 MB`) MUST live in **Cloudflare R2 (`m2labo-evidence-media`)** and stream via Worker `/api/media/videos/:slug` with HTTP `Range` support (`206 Partial Content`, `Accept-Ranges: bytes`, zero R2 egress cost).

### Creating the `0:45` `Watch the Flow` Hero Reel (`≤ 6 MB`)
Because `ffmpeg` (`8.1.2`) and ArtCraft `filmcraft-cli.exe` / `effectcraft-cli.exe` are already installed on this machine, Phase 5 will generate a fast-loading **`45-second` highlight reel** (`public/video/watch-the-flow-45s.mp4`, `≤ 6 MB` so it can either live in Static Assets or R2) + crisp `1280×720` WebP poster frame (`public/video/watch-the-flow-poster.webp`):

1. **Step A — Extract Best Highlights (or Combine with Live 3D Voxel Captures):**
   - Pick 3–4 punchy segments totaling `45 s` from `2026-12-02_Explainer_Complete_Digital_Supply_Chain_ERP_720p_30fps.mp4` (and later splice in `15 s` of real Playwright/OBS screen capture of the finished 3D Voxel Digital Twin & Phone QR scan!).
2. **Step B — Fast Web-Optimized Transcode (`ffmpeg`, PowerShell 5.1):**
   ```powershell
   # 1. Cut 45-second web-faststart H.264 clip (target ~4-5 MB, fast moov atom for instant streaming)
   ffmpeg -y -ss 00:00:05 -i "D:\Brain\03_Projects\M2Labo\07_MEDIA_AND_ASSETS\videos\2026-12-02_Explainer_Complete_Digital_Supply_Chain_ERP_720p_30fps.mp4" `
     -t 45 -vf "scale=1280:720:flags=lanczos" -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p `
     -movflags +faststart -c:a aac -b:a 96k "D:\Brain\03_Projects\M2Labo_Digital_Twin\public\video\watch-the-flow-45s.mp4"

   # 2. Extract crisp poster thumbnail for the bottom-right dock card
   ffmpeg -y -ss 00:00:12 -i "D:\Brain\03_Projects\M2Labo_Digital_Twin\public\video\watch-the-flow-45s.mp4" `
     -vframes 1 -q:v 82 "D:\Brain\03_Projects\M2Labo_Digital_Twin\public\video\watch-the-flow-poster.webp"
   ```
3. **Step C — In-App Theater Modal:**
   - Clicking `Watch the Flow` opens a clean glassmorphic modal with 3 selectable chapters:
     1. **`Watch the Flow` (`0:45`)** — Quick portfolio overview (auto-loads immediately).
     2. **`Complete Digital Supply Chain & ERP` (`6:58`)** — Full executive walkthrough streamed from R2.
     3. **`Scaling 10× Vision` (`6:48`)** — Growth roadmap streamed from R2.
   - Modal closes cleanly on `Esc` or backdrop click and pauses video immediately so audio never leaks while touring the 3D scene.
