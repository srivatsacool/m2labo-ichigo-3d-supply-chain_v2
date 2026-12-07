# 03 — QR System, Multi-Device Live Pairing & Playable Mode Plan

> **Core User Experience:** Open the app on a **laptop or TV** (`Live Run` tab) → open **1 or 2+ mobile phones** → scan the QR code on the big screen → walk through every supply-chain milestone (`QR-01` → `QR-10`) on mobile with an interactive **SOP Checklist** + **Real Camera Photo Capture** → watch the **3D Voxel Digital Twin animate live** in `<150 ms` over Cloudflare Durable Objects!

---

## 1. End-to-End Multi-Device Sequence (Cloudflare Durable Objects + R2 + D1)

```mermaid
sequenceDiagram
    participant TV as Big Screen (Laptop / TV)
    participant P1 as Mobile Phone 1 (Farm / Driver)
    participant P2 as Mobile Phone 2 (MIDC QC / Rider)
    participant W as Cloudflare Worker (m2labo-ichigo)
    participant DO as Durable Object (SupplyChainRoom)
    participant R2 as Cloudflare R2 (Evidence Media)
    participant D1 as Cloudflare D1 (m2labo-erp-db)

    TV->>W: POST /api/rooms (Create Live Run)
    W->>DO: Init room SQLite + seed from SSOT
    DO-->>TV: roomId (IGT-482) + roomToken + Pairing QR
    TV->>DO: WS Connect (role=HOST_DESKTOP)

    P1->>W: Scan Pairing QR -> GET /play/IGT-482?t=token
    P1->>DO: WS Connect (role=FARM_LEAD)
    DO-->>TV: PEER_JOINED (Phone 1 connected)

    P2->>W: Scan Pairing QR -> GET /play/IGT-482?t=token
    P2->>DO: WS Connect (role=MIDC_QC)
    DO-->>TV: PEER_JOINED (Phone 2 connected)

    Note over TV,P1: Big Screen displays active Gate QR (e.g. QR-04 Line-Haul Exit)
    P1->>P1: Scan QR-04 + Complete SOP Checklist + Snap Truck Plate Photo
    P1->>W: POST /api/rooms/IGT-482/evidence (Compressed WebP + SHA-256)
    W->>R2: Put rooms/IGT-482/QR-04/uuid.webp
    W->>DO: Record evidence + broadcast EVIDENCE_ADDED
    DO-->>TV: EVIDENCE_ADDED -> Photo thumbnail pin drops on 3D Igatpuri Dock!

    P1->>W: POST /api/rooms/IGT-482/scan (QR-04 + nonce + checklist + FASTag=1500)
    W->>DO: Validate hard gates (FASTag > 1000, Auth=PASS, nonce match)
    DO->>DO: Commit SQLite state -> IN_TRANSIT + rotate gateNonce
    DO-->>TV: STATE_PATCH (trigger=dispatch_linehaul_highway)
    DO-->>P1: SCAN_ACCEPTED (haptic chime + advance UI)
    DO-->>P2: STATE_PATCH (MIDC dock ready for QR-05!)
    DO--)D1: Async mirror via env.DB.batch([...])
    Note over TV: 3D Reefer Van departs Igatpuri, climbs Kasara/Samruddhi glowing trail!
```

---

## 2. Three Live Connection Topologies (Seamless Switching)

| Topology | How It Works | Best For |
|---|---|---|
| **A. 1 Big Screen + 1 Mobile Phone (Solo Demo)** | TV/Laptop opens `Live Run` → Phone scans Pairing QR → Phone defaults to **`Auto-Follow Role`** (automatically switches from Farm Lead → Driver → MIDC QC → Fulfilment → Rider → Reverse Clerk as each gate completes!). | Portfolio demos, live interviews, classroom/Devang walkthroughs |
| **B. 1 Big Screen + 2+ Phones (Multiplayer / Two Users)** | Phone 1 picks **Upstream Team** (`FARM_LEAD` + `DRIVER_DISPATCH`), Phone 2 picks **Mumbai Hub Team** (`MIDC_QC` + `FULFILMENT_LEAD` + `LAST_MILE_RIDER` + `REVERSE_CLERK`). Live presence avatars show who is active; out-of-role scans show a clear role banner with an optional **"Presenter Override"** toggle. | Group project live demo, two-person team rehearsal, real Igatpuri ↔ MIDC field sync |
| **C. Single-Screen Solo Mode (Zero Phone Needed)** | Clicking **`Virtual Phone`** in the `Live Run` menu slides out an interactive `390 px` mobile simulator drawer right beside the 3D canvas (shares the exact same WebSocket protocol & camera/file upload flow). | Online recruiters visiting `m2labo.buildsrivatsa.qzz.io` on a single laptop |

---

## 3. Three QR Code Types & GS1-Compatible URI Payloads

Every QR code uses a **standard HTTPS URL** on `m2labo.buildsrivatsa.qzz.io` so it works identically whether scanned with a phone's **native camera app** OR the **in-app QR scanner**:

### 1. Session Pairing QR (Displayed on Laptop/TV)
```text
https://m2labo.buildsrivatsa.qzz.io/play/IGT-482?t=<128bit_token>&mode=auto
```
- Scanning with native phone camera opens the mobile `Live Run` controller directly inside the browser (zero app-store install!).

### 2. Operational Gate QR (`QR-01` – `QR-10`, Displayed on Big Screen Gate Card & Printed A4 Kit)
```text
https://m2labo.buildsrivatsa.qzz.io/scan?r=IGT-482&g=QR-04&e=TRIP-1047&l=LOT-2026-1047&s=MH15AB1234&n=8f3a9c
```
- `r`: Room code (`IGT-482`) — omitted on static printed A4 sheets (in-app scanner binds to the phone's currently joined room!).
- `g`: Gate code (`QR-01`..`QR-10`).
- `e`: Entity ID (`LOT-2026-1047`, `EPS-001`, `TRIP-1047`, `BAG-35L-07`).
- `l`: Root Lot ID (`LOT-2026-1047`) for end-to-end genealogy.
- `s`: Asset serial (vehicle reg, logger MAC/serial, bag serial, ColdCube ID).
- `n`: Rotating **`gateNonce`** (6-hex anti-replay token rotated by `SupplyChainRoom` DO after every accepted scan; printed physical kit uses `n=STATIC` allowed when room enables `Physical Print Kit Mode`).
- Every submitted scan also carries a client-generated **`idempotencyKey = crypto.randomUUID()`** so flaky Kasara Ghat retries never double-commit!

### 3. HiMedia `L1` Punnet Origin QR (`QR-L1`, 250g Punnet — From Dec 6 Notebook)
```text
https://m2labo.buildsrivatsa.qzz.io/scan?g=QR-L1&p=PUN-261206-0041&c=SAKURA&gr=2L&pd=2026-10-12&t1=2026-12-06T05:15Z&tw=TWR-04&bx=11.8
```
- Encodes `plantation_date` (`pd`), picking timestamp `T1` (`t1`), cultivar (`SAKURA`/`HARUHI`), grade (`S/M/L/2L`), vertical tower (`tw`), and sample `°Brix` (`bx`). Scanning at `QR-01` or `QR-07` pops open the punnet's origin card and auto-populates the `T3 - T1` biological clock!

---

## 4. Mobile Scanner Stack & Zero-Friction Fallbacks

- **Primary Library:** `@yudiel/react-qr-scanner` (uses native hardware-accelerated `BarcodeDetector` on Android Chrome / desktop Chrome, with automatic WASM ZXing fallback on iOS Safari).
- **Camera UX:** Auto-selects rear camera (`facingMode: "environment"`), includes a **Torch / Flashlight toggle** (critical for dim cold rooms & truck bays), visual corner reticle that turns bright emerald on lock, **haptic vibration (`navigator.vibrate(40)`)**, and a subtle WebAudio chime.
- **HTTPS Requirement:** Mobile browsers only expose camera APIs over `HTTPS` (or `localhost`). Production on `https://m2labo.buildsrivatsa.qzz.io` works natively; for local phone testing on LAN, expose `vite` via `ngrok` (already installed at `C:\Users\MSI\AppData\Roaming\npm\ngrok.ps1`) or Cloudflare Tunnel.
- **Zero-Blocker Fallbacks:** If camera permission is denied or unavailable, mobile UI immediately offers: (1) **"Tap Active Gate Card"** (simulated scan button) and (2) **Manual 6-char Gate / Serial Entry**.

---

## 5. Complete Gate-by-Gate Playable State Machine (`QR-01` → `QR-10`)

Every SOP checklist and photo prompt below is loaded dynamically from `config/process-flow.generated.json` (compiled from `MASTER_PROCESS_FLOW.md`):

| Gate | Mobile Role | Interactive SOP Checklist | Server Hard-Gate Validation | Camera Photo Prompt | 3D Digital Twin Reaction (TV/Laptop) |
|---|---|---|---|---|---|
| **`QR-L1`** | Farm Lead | Confirm `T1` picking time, `250g` grade (`S/M/L/2L`), optional `°Brix` (`11.0–12.3`) | Valid grade & `T1` ISO timestamp | Punnet calyx-up + HiMedia QR close-up | Camera zooms onto 250g voxel punnet; floating origin badge pops up |
| **`QR-01`** | Farm Lead | Lot count match, **HiMedia extra reshuffle tray** received, Harvest Triage (`LOW` vs `HIGH`), `T3-T2 ≤ 30m` | `T3-T2` logged separately from `T3-T1`; triage mode required | Handover dock stack + extra reshuffle tray | Dock gate turns green; lot crosses HiMedia custody fence; spawns Normal Van+EPS (`LOW`) or Reefer+Crates (`HIGH`) |
| **`QR-02`** | Farm Lead | Core pulp temp `≤ 4.5°C` (`1–2°C` pilot toggle), `2×250g` flat cardboard inner box, zero condensation | **BLOCK (`EXC-07`)** if `pulpTemp > threshold` | Digital probe (`≤4.5°C`) + open 2-punnet box | Pre-cool door slides open with cyan mist; inner cardboard flaps fold shut via spring physics |
| **`QR-03`** | Farm Lead | `0–2°C` ice packs below baffle + desiccant, Sensor Rule (Normal Van: **every** box logger LED ON / Cold Van: cabin probe once), lid sealed | **BLOCK (`EXC-07`)** if Normal Van box logger LED OFF | Open EPS cutaway w/ green LED + sealed lid | EPS master box cutaway closes, green LED blinks, boxes stack into `8×5×6 ft` van bay |
| **`QR-04`** | Driver / Dispatch | Driver Auth `PASS`, **FASTag `> ₹1,000`**, Route (`Kasara Ghat` vs `Samruddhi`), GPS heartbeat + `5.0°C` hold | **HARD BLOCK `HOLD DISPATCH` (`EXC-09`)** if `fastag <= 1000` or Auth ≠ PASS | **Truck number plate** + FASTag balance screenshot | Toll gantry lifts green; `M2` truck drives along selected glowing highway spline toward Mumbai! |
| **`QR-05`** | MIDC QC | 2-way physical match vs `QR-04`, logger arrival peak `≤ 5.0°C`, unloading crew count (`OED-05`), size-rack storage | Flag excursion if `peakTemp > 5.0°C` | Unloading seal + logger readout on rack | Truck docks at Andheri MIDC; **warehouse cutaway opens**; `2–5` voxel workers unload onto `2L/L/M/S` racks |
| **`QR-06`** | MIDC QC | Zero mold verified (`B3` isolated), Freezer temp `≤ -18.0°C`, tag (`Frozen Puree OED-06A` vs `Ichigo Pops`) | **FSSAI HARD BLOCK:** `B3` CANNOT route to `B2`; block if `freezer > -18.0°C` | Clean `B2` tray + `-18°C` freezer gauge | Cyan frost particles pulse on freezer; voxel **Ichigo Pops** split-lid pedestal box reveals on bench |
| **`QR-07`** | MIDC QC | 4-Bucket Mass Balance (`B1+B2+B3+B4 = Recv`), defect reshuffle w/ HiMedia extra tray, **Strict FIFO (`T1`)** | **BLOCK (`EXC-20`)** if sum ≠ received count or non-FIFO lot selected | Reshuffled prime tray + B3 disposal log | 4 colored QC bins animate sorting; amber reshuffle tray swaps damaged berry; FIFO rack glows emerald |
| **`QR-08`** | Fulfilment Lead | Container sizing (`3L–100L` bag or `ColdCube 35L`), Mode (`Cold Van` / `2W` / `3PL` / `Public Transit 2km`), GST invoice | Matches `OED-01` / `OED-02` policy rules | Packed bag/ColdCube + external temp meter | Red `M2` scooter (or B2B Cold Van) loads matte-black thermal bag & exits MIDC toward Mumbai skyline |
| **`QR-09`** | Last-Mile Rider | Physical customer handover (Zero Doorstep Abandonment), temp `≤ 5.0°C` (`T7`), OTP confirmed | If customer unavailable → force **Cold RTO (`EXC-18`)** back to MIDC | Customer handover POD photo (seal intact) | Rider arrives at Mumbai patisserie / doorstep near Gateway of India; green completion burst (or amber Cold RTO U-turn) |
| **`QR-10`** | Reverse Clerk | Select loop (`Flow A: MIDC` vs `Flow B: Igatpuri`), Zero-Mixing Firewall check, logger `<24h` & asset `AVAILABLE`/`QUAR` | **HARD BLOCK (`EXC-26`)** if Flow A asset scanned in Flow B (or vice versa) | Returned sanitized bag/EPS with serial QR | Separate Amber (Flow A) & Teal (Flow B) reverse streams flow cleanly back to MIDC & Igatpuri without crossing |

---

## 6. Real-Time Mobile Camera Evidence Pipeline

At **every single QR stop** on mobile, the user sees an **Evidence & Photos** card right below the SOP checklist:
1. **Two Capture Modes:**
   - **Snap Live Photo:** Native rear camera (`<input type="file" accept="image/*" capture="environment">`) or optional in-page `getUserMedia` viewfinder with live HUD stamp (`GATE · LOT · IST TIMESTAMP · OPTIONAL GPS`).
   - **Upload Screenshot / Gallery:** Standard file picker so operators can attach a **FASTag wallet screenshot** at `QR-04` or logger app screenshot at `QR-05`!
2. **Client-Side Fast Compression (`<250 ms` on phone):**
   - Offscreen `<canvas>` scales longest edge to `1280 px`, encodes `image/webp` (`quality = 0.82`, fallback `image/jpeg` on older Safari) → typical photo shrinks from `4 MB` to **`140–220 KB`** (fast even on 4G near Kasara Ghat!).
   - Computes `SHA-256` via `crypto.subtle.digest('SHA-256', bytes)` right on the phone.
3. **Upload & Live 3D Pin Drop:**
   - `POST /api/rooms/:roomId/evidence` validates magic bytes + SHA-256 → writes to Cloudflare R2 → persists row to DO SQLite + D1 → broadcasts `EVIDENCE_ADDED`.
   - **On the TV/Laptop 3D Digital Twin:** A frosted glass photo-pin card immediately pops up above the active 3D station (e.g., showing the real truck number plate photo snapped 2 seconds ago!), and permanently links inside the ERP Evidence Gallery!

---

## 7. Dedicated `Live Run` Menu & Chaos / Exception Simulator

Per the handwritten notebook (`"This 3rd page has its own menu and stuff"`), Tab 3 (`Live Run`) features its own slim floating glass command bar:
- **Room Pill & Pairing QR Button:** Show/hide large scannable Pairing QR + copy link + live connected devices badge (`1 TV · 2 Phones`).
- **Demo Speed Preset:** `Express 5-Gate Run` (`QR-01 → 04 → 05 → 09 → 10`) vs `Full 10-Gate Audit` (`QR-L1 + QR-01..10`).
- **Virtual Phone Toggle:** Slide-out mobile controller for solo desktop users.
- **Chaos / Exception Injector Dropdown:**
  1. `FASTag ≤ ₹1,000` (`EXC-09` — lowers Samruddhi boom arm red, blocks `QR-04`)
  2. `Pre-Cool > 4.5°C / Logger Off` (`EXC-07` — pulses EPS logger red, blocks `QR-02/03`)
  3. `Kasara Ghat 3h Jam` (`EXC-15 / OED-06B` — spawns Ghat fog/traffic & standby rescue reefer)
  4. `Transit > 5.0°C Breach` (`EXC-11` — turns truck temp badge crimson)
  5. `Moldy B3 → B2 Attempt` (`EXC-20` — triggers FSSAI Food-Safety Hard Block modal)
  6. `Customer No-Show` (`EXC-18` — forces Zero Doorstep Abandonment Cold RTO U-turn)
  7. `Flow A / Flow B Cross-Mix` (`EXC-26` — locks Reverse Firewall barrier red)
- **Reset Room Button:** Deterministic 1-click reset to fresh Igatpuri lot.

---

## 8. Offline & Poor-Signal Resilience (Kasara Ghat Field Reality)
- **IndexedDB Write-Ahead Queue (`src/sync/offlineQueue.ts`):** If mobile loses signal inside Kasara Ghat or a cold room basement, completed checklists, QR scans, and compressed WebP blobs queue locally in IndexedDB with their `idempotencyKey`.
- **Auto-Flush on Reconnect:** `useRoomSocket.ts` reconnects with exponential backoff (`0.5s → 1s → 2s → 5s`, capped `15s`), sends `lastEventSeq` to receive missed deltas, and drains queued uploads/scans in FIFO order with a clear amber/green sync pill.

---

## 9. Printable Physical A4 QR Kit (Stage Demos & Real Warehouse Pilot)
- Generated inside `ERP Dashboard → Printable QR Kit` (`@media print` clean A4 layout) and backed by `07_MEDIA_AND_ASSETS/qr_codes/`:
  - **Error Correction Level `H` (`30%`)** so condensation or scuffing in a `5°C` cold room never breaks scanning.
  - **Recommended Physical Label Sizes (Waterproof Matte Vinyl):**
    - `QR-L1` Punnet / `QR-02` Inner Box: `40 × 40 mm` or `50 × 50 mm`
    - `QR-03` EPS Master Box / `QR-08` Bag & `ColdCube 35L`: `80 × 80 mm`
    - Dock Station Placards (`QR-01`, `QR-04`, `QR-05`, `QR-10`): laminated `100 × 100 mm` wall placards.
