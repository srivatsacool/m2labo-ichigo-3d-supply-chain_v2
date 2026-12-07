# 05 — UI/UX & Modern Glassmorphism Design Specification

> **Design Goal:** Merge the **bright sunlit farm warmth** of `HERO_Homepage_Journey_Dashboard.png` and `WORLD_Locked_Voxel_Style.png` with **crisp modern glassmorphism** and **ADHD-friendly progressive disclosure**—effortless to scan in 5 seconds, calm during dense ERP workflows, and one-thumb fast on mobile scanners.

---

## 1. Unified Color Token System (`src/styles/tokens.css`)

Bridges the Hero Dashboard palette with the locked Painted-Pixel Voxel daylight palette into one cohesive token set:

| Category | CSS Variable | Hex / Value | Usage |
|---|---|---|---|
| **Brand & CTA** | `--forest-cta` | `#1D4B2C` | Active top tab pill, `▶ Explore the Journey` CTA, primary buttons |
| **Brand Ink** | `--chilli-ink` | `#1D4F06` | Voxel pixel dark-ink edge shading, high-contrast display headings |
| **Strawberry Hero** | `--ichigo-crimson` | `#D63333` | `Strawberry` hero accent + wave underline, `ICHIGO®` logo, `SEV-1` hard blocks |
| **Strawberry Deep** | `--ichigo-deep` | `#B91C1C` | Hover/active danger buttons, FSSAI `B3 → B2` block badge |
| **Terrain & Farm** | `--coriander-green` | `#488A0F` | Terraced Sahyadri hills, compliant stage icons |
| **Terrain Mid** | `--garlic-green` | `#869F39` | Secondary hillside tones, foliage highlights |
| **Active Glow** | `--mint-glow` | `#4ADE80` | Active milestone stepper ring, glowing progress bar, live WS connected dot |
| **Cold-Chain State** | `--glacier-cyan` | `#0EA5E9` / `#7FE3F5` | Cold-room telemetry (`≤4.5°C` / `5.0°C` / `-18°C`), Flow B reverse loop |
| **Warning / OED** | `--roti-amber` | `#C7A54E` / `#F59E0B` | Pending `OED-01..06` badges, `SEV-2` warnings, Flow A reverse loop |
| **Warm Cream Surface** | `--warm-cream` | `#F5EFE2` | `Supply Chain at a Glance` inset card, calm ERP table surfaces |
| **Pale Cream Surface** | `--pale-cream` | `#EBE8D2` | ERP panel backgrounds, building plaster |
| **Soft Straw** | `--soft-straw` | `#DBD6AF` | Secondary ERP panels, subtle alternating table rows |
| **Matte Charcoal** | `--matte-charcoal` | `#1A1D1F` | Dark-ink body copy on cream, last-mile matte-black bags & punnets |

---

## 2. Calibrated Glassmorphism Surface Recipes (GPU-Safe)

To look expensive without turning muddy or hurting 60 FPS WebGL performance:
- **Hard Rule:** Never stack more than **3 overlapping `backdrop-filter`** layers simultaneously, and keep blur radii tight (`12 px`–`18 px`).

```css
:root {
  /* 1. Light Sunlit Glass (Top Nav Pill, Weather Chip, Live Batch Card) */
  --glass-light-bg: rgba(255, 252, 245, 0.78);
  --glass-light-border: 1px solid rgba(255, 255, 255, 0.65);
  --glass-light-shadow: 0 12px 32px rgba(23, 59, 35, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.75);
  --glass-light-blur: blur(14px) saturate(140%);

  /* 2. Dark Forest Glass (Landmark Pins, 6-Stage Stepper, Bottom Dock Frame) */
  --glass-dark-bg: rgba(18, 36, 24, 0.74);
  --glass-dark-border: 1px solid rgba(255, 255, 255, 0.16);
  --glass-dark-shadow: 0 14px 36px rgba(9, 20, 13, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.14);
  --glass-dark-blur: blur(16px) saturate(135%);

  /* 3. Warm Cream Inset Card (KPI Strip inside Dark Dock & ERP Cards) */
  --glass-cream-bg: rgba(247, 242, 231, 0.94);
  --glass-cream-border: 1px solid rgba(29, 75, 44, 0.12);
}

@media (prefers-reduced-transparency: reduce) {
  :root {
    --glass-light-bg: #FCF9F2;
    --glass-dark-bg: #14281B;
    --glass-light-blur: none;
    --glass-dark-blur: none;
  }
}
```

---

## 3. Typography Hierarchy

| Role | Font Family | Weights | Tracking & Rules |
|---|---|---|---|
| **Display & Hero Headlines** | `Outfit` (`@fontsource/outfit`) | `700`, `800` | Hero `48–56 px`, `-0.025em` tracking, `line-height: 1.06` |
| **UI Body, Labels & Checklists** | `DM Sans` (`@fontsource/dm-sans`) | `400`, `500`, `700` | `14–16 px` desktop, `15–16 px` mobile (prevents iOS input zoom!) |
| **IDs, Temps, Timestamps & SQL** | `JetBrains Mono` (`@fontsource/jetbrains-mono`) | `500`, `600` | Always set `font-variant-numeric: tabular-nums` so ticking timers (`T3-T1`), temps (`4.5°C`), and `QR-01..10` codes never jitter horizontally |

---

## 4. Responsive Layout Breakpoints (TV, Laptop & Mobile Scanner)

| Breakpoint | Target Device | Layout Behavior |
|---|---|---|
| **`≥ 1600 px` (`1920×1080` TV / Presenter)** | Big screen / projector for `Live Run` | Full-bleed 3D canvas (`100dvh`), generous glass padding, larger scannable Pairing QR (`240×240 px`), persistent subtle peer-presence bar, crisp readable badges from `3 m` away. |
| **`1024–1599 px` (`1280×720` Laptop)** | Primary portfolio & daily dev view | Matches `HERO_Homepage_Journey_Dashboard.png` proportions; bottom dock compresses slightly (`h-28`), right inspector drawer (`340 px`) overlays smoothly without squishing the 3D canvas. |
| **`≤ 767 px` (`390×844` Mobile Phone)** | Field QR Scanner & Playable Controller | **One-Thumb First Design:** Sticky top room/batch mini-bar (`48 px`); full-width rear camera viewfinder or active gate card in upper half; oversized **`48–56 px`** touch targets for SOP checkboxes, numeric temp/FASTag steppers, **`Snap Photo`** button, and sticky bottom **`Confirm & Advance 3D Twin`** CTA with `env(safe-area-inset-bottom)` padding! |

---

## 5. ADHD-Friendly Cognitive & UX Guardrails

1. **Progressive Disclosure (No Wall of Cards):** At landing, the 3D world owns `~75%` of the viewport. Detailed SOP steps, SQL tables, and exception logs live inside contextual drawers or Tab 2—never competing simultaneously on screen.
2. **One Open Drawer Rule:** Opening a station inspector automatically closes any open Chaos or Pairing popover so the user never drowns in overlapping panels.
3. **Triple-Encoded State Vocabulary:** Every operational state (`Not Started`, `Ready`, `In Progress`, `Completed`, `Warning`, `Hard Blocked`) ALWAYS combines **color + icon + short 1–2 word label** (never color alone!).
4. **Zero-Stress Reset / Recovery:** Always display a calm `Snap Back to Shipment` button when orbiting away, and a `Reset Demo Room` button in `Live Run` so presenters can recover from any mis-click in 1 second.
5. **Clear Visual Status Tags:** Operational conflicts from `MASTER_PROCESS_FLOW.md` display crisp subtle pills (`LOCKED`, `PENDING OED`, `NOTEBOOK NEW`, `UNVERIFIED`) so executives immediately distinguish locked SOP rules from open simulation parameters.

---

## 6. Accessibility (WCAG 2.2 AA), Keyboard Shortcuts & Motion

- **Contrast Over Glass:** Every dark-glass label (`#FFFFFF` / `#E2F3E8` on `rgba(18,36,24,0.74)`) and light-glass label (`#173B23` / `#1A1D1F` on `rgba(255,252,245,0.78)`) exceeds **`≥ 7:1`** contrast for headings and **`≥ 4.5:1`** for small body text even over bright sky or lush green terrain.
- **Keyboard Shortcuts (Desktop):**
  - `1` / `2` / `3` → Switch tabs (`Supply Chain World` / `ERP Dashboard` / `Live Run`)
  - `Space` → Play / pause guided journey tour
  - `R` → Reset / snap camera back to active shipment
  - `M` → Toggle `3D Journey` / `Map View` / `Process Flow`
  - `Esc` → Close active modal or inspector drawer
- **Focus Rings:** Crisp `2 px` solid `#1D4B2C` (light surfaces) or `#4ADE80` (dark glass) `focus-visible` outline with `2 px` offset on every interactive button, tab, and checkbox.
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Disables idle parallax, glowing ribbon flow animation, pulsing beacons, and smooth camera tweens (uses instant crisp transitions instead).
