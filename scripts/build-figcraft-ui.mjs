#!/usr/bin/env node
/**
 * M2Labo Bharat Digital Twin — Complete FigCraft CLI UI/UX Generator
 * Reads SSOT domain data from config/process-flow.generated.json and drives
 * C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe to generate:
 *   1. design/M2Labo_Digital_Twin_UI_UX.figcraft (5 pages, 9 full artboards + Variables)
 *   2. design/figcraft-tokens.css (Tailwind CSS v4 @theme tokens exported by FigCraft)
 *   3. design/figcraft-exports/*.png (Retina exports of every screen)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const M2_ROOT = path.resolve(REPO_ROOT, '../M2Labo');

const FIGCRAFT_CLI = 'C:\\Program Files\\ArtCraft\\FigCraft\\figcraft-cli.exe';
const FLOW_JSON = path.join(REPO_ROOT, 'config', 'process-flow.generated.json');
const OUT_FIGCRAFT = path.join(REPO_ROOT, 'design', 'M2Labo_Digital_Twin_UI_UX.figcraft');
const OUT_TOKENS_CSS = path.join(REPO_ROOT, 'design', 'figcraft-tokens.css');
const OUT_EXPORTS_DIR = path.join(REPO_ROOT, 'design', 'figcraft-exports');
const SCRIPT_PATH = path.join(REPO_ROOT, 'design', '_build_commands.json');

const REF_WORLD = path.join(REPO_ROOT, 'design', 'references', 'WORLD_Locked_Voxel_Style.png');
const REF_HERO_CONCEPT = path.join(REPO_ROOT, '.impeccable', 'mocks', 'concepts', 'concept_01_tab1_voxel_hero.jpg');
const REF_CHALLENGER = path.join(REPO_ROOT, '.impeccable', 'mocks', 'concepts', 'concept_04_impeccable_challenger_ligne_claire.jpg');
const QR_DIR = path.join(M2_ROOT, '07_MEDIA_AND_ASSETS', 'qr_codes');

const flow = JSON.parse(fs.readFileSync(FLOW_JSON, 'utf8'));
const shaShort = (flow._meta?.sourceSha256 || '9c8596cd').slice(0, 8);

// Color tokens
const C = {
  forest: '#1D4B2C',
  forestDark: '#132B1B',
  forestGlass: 'rgba(18, 36, 24, 0.80)',
  forestGlassSoft: 'rgba(18, 36, 24, 0.66)',
  chilliInk: '#1D4F06',
  crimson: '#D63333',
  crimsonDeep: '#B91C1C',
  crimsonSoft: '#FDECEC',
  coriander: '#488A0F',
  garlic: '#869F39',
  mintGlow: '#4ADE80',
  mintSoft: '#DCFCE7',
  cyan: '#0EA5E9',
  cyanSoft: '#E0F2FE',
  glacier: '#7FE3F5',
  amber: '#C7A54E',
  amberBright: '#F59E0B',
  amberSoft: '#FEF3C7',
  creamWarm: '#F5EFE2',
  creamPale: '#EBE8D2',
  softStraw: '#DBD6AF',
  charcoal: '#1A1D1F',
  slate: '#475569',
  slateMuted: '#64748B',
  white: '#FFFFFF',
  glassLight: 'rgba(255, 252, 245, 0.86)',
  glassLightStrong: 'rgba(255, 252, 245, 0.94)',
  glassBorderLight: 'rgba(255, 255, 255, 0.72)',
  glassBorderDark: 'rgba(255, 255, 255, 0.18)',
  lineSubtle: 'rgba(29, 75, 44, 0.14)',
  skyTop: '#9BBBF3',
  skyHorizon: '#FFE8C8',
};

const FONT = {
  display: 'Poppins',
  ui: 'Inter',
  mono: 'Consolas',
};

const SHADOW_LIGHT = { type: 'dropShadow', color: 'rgba(23, 59, 35, 0.14)', offset: [0, 10], radius: 26 };
const SHADOW_DARK = { type: 'dropShadow', color: 'rgba(8, 20, 12, 0.34)', offset: [0, 12], radius: 28 };
const SHADOW_CARD = { type: 'dropShadow', color: 'rgba(23, 59, 35, 0.08)', offset: [0, 4], radius: 14 };
const BLUR_GLASS = { type: 'backgroundBlur', radius: 16 };

// Tree helpers (for node.create children arrays)
const rect = (name, x, y, width, height, props = {}, children = undefined) => ({
  type: 'rectangle',
  name,
  x,
  y,
  width,
  height,
  props,
  ...(children ? { children } : {}),
});

const frame = (name, x, y, width, height, props = {}, children = []) => ({
  type: 'frame',
  name,
  x,
  y,
  width,
  height,
  props: { clip: true, ...props },
  children,
});

const ellipse = (name, x, y, width, height, props = {}) => ({
  type: 'ellipse',
  name,
  x,
  y,
  width,
  height,
  props,
});

const line = (name, x, y, width, props = {}) => ({
  type: 'line',
  name,
  x,
  y,
  width,
  props,
});

const txt = (characters, x, y, opts = {}) => {
  const {
    name,
    width,
    size = 14,
    weight = 500,
    family = FONT.ui,
    color = C.charcoal,
    align = 'left',
    lineHeight,
    letterSpacing,
    decoration,
    decorationStyle,
    decorationColor,
    opacity,
  } = opts;
  const props = {
    fontFamily: family,
    fontSize: size,
    fontWeight: weight,
    fill: color,
    textAlign: align,
    ...(lineHeight ? { lineHeight } : {}),
    ...(letterSpacing ? { letterSpacing } : {}),
    ...(decoration ? { textDecoration: decoration } : {}),
    ...(decorationStyle ? { textDecorationStyle: decorationStyle } : {}),
    ...(decorationColor ? { textDecorationColor: decorationColor } : {}),
    ...(opacity !== undefined ? { opacity } : {}),
    ...(width ? { textAutoResize: 'height' } : { textAutoResize: 'widthAndHeight' }),
  };
  return {
    type: 'text',
    name: name || characters.slice(0, 28),
    x,
    y,
    ...(width ? { width } : {}),
    characters,
    props,
  };
};

// Reusable UI Atom Builders
function buildBrandMark(x, y, darkTheme = false) {
  return frame('BrandMark / M2Labo Bharat', x, y, 224, 44, { fill: 'none', clip: false }, [
    rect('M2 Badge', 0, 2, 40, 40, { fill: C.crimson, cornerRadius: 11, effects: [SHADOW_CARD] }),
    ellipse('Strawberry Leaf Accent', 26, -3, 16, 12, { fill: C.coriander, rotation: -22 }),
    txt('M2', 6, 10, { family: FONT.display, size: 19, weight: 800, color: C.white }),
    txt('M2Labo Bharat', 52, 4, {
      family: FONT.display,
      size: 19,
      weight: 700,
      color: darkTheme ? C.white : C.forest,
    }),
    txt('ICHIGO® COLD CHAIN', 52, 27, {
      family: FONT.mono,
      size: 10,
      weight: 700,
      color: darkTheme ? '#AACF90' : C.coriander,
      letterSpacing: '6%',
    }),
  ]);
}

function buildTopNavPill(x, y, activeIdx = 0) {
  const tabs = ['Supply Chain World', 'ERP Dashboard', 'Live Run'];
  const widths = [208, 172, 134];
  const children = [];
  let cx = 6;
  tabs.forEach((label, i) => {
    const w = widths[i];
    const active = i === activeIdx;
    children.push(
      frame(`Tab / ${label}`, cx, 5, w, 42, {
        fill: active ? C.forest : 'none',
        cornerRadius: 21,
        effects: active ? [SHADOW_CARD] : [],
      }, [
        ...(i === 2 ? [ellipse('Live Dot', 18, 17, 8, 8, { fill: active ? C.mintGlow : C.coriander })] : []),
        txt(label, i === 2 ? 32 : 0, 11, {
          width: i === 2 ? w - 38 : w,
          align: i === 2 ? 'left' : 'center',
          size: 15,
          weight: active ? 700 : 500,
          color: active ? C.white : C.charcoal,
        }),
      ])
    );
    cx += w + 4;
  });

  return frame('TopNav / 3-Tab Glass Pill', x, y, cx + 2, 52, {
    fill: C.glassLightStrong,
    stroke: C.glassBorderLight,
    strokeWeight: 1.5,
    cornerRadius: 26,
    effects: [SHADOW_LIGHT, BLUR_GLASS],
  }, children);
}

function buildPillBadge(name, label, x, y, bg, fg, width = 110, height = 26, border = null) {
  return frame(name, x, y, width, height, {
    fill: bg,
    ...(border ? { stroke: border, strokeWeight: 1 } : {}),
    cornerRadius: Math.round(height / 2),
  }, [
    txt(label, 0, Math.round((height - 14) / 2), {
      width,
      align: 'center',
      size: 11,
      weight: 700,
      family: FONT.mono,
      color: fg,
    }),
  ]);
}

function buildGaugeCard(x, y, w, h, { title, value, sub, pct, accent, bg = C.glassLightStrong }) {
  const sweep = Math.round(250 * Math.max(0.08, Math.min(1, pct)));
  return frame(`Gauge / ${title}`, x, y, w, h, {
    fill: bg,
    stroke: C.lineSubtle,
    strokeWeight: 1.2,
    cornerRadius: 18,
    effects: [SHADOW_CARD],
  }, [
    // Circular track + active arc
    ellipse('Track Arc', 18, 22, 68, 68, {
      fill: 'rgba(29,75,44,0.10)',
      arcStart: 145,
      arcSweep: 250,
      arcInner: 0.76,
    }),
    ellipse('Value Arc', 18, 22, 68, 68, {
      fill: accent,
      arcStart: 145,
      arcSweep: sweep,
      arcInner: 0.76,
    }),
    ellipse('Center Dot', 48, 52, 8, 8, { fill: accent }),
    txt(title, 98, 16, { size: 13, weight: 600, color: C.slate }),
    txt(value, 98, 37, { family: FONT.display, size: 26, weight: 800, color: C.charcoal }),
    txt(sub, 98, 72, { family: FONT.mono, size: 11, weight: 700, color: accent }),
  ]);
}

// =========================================================================
// PAGE 1: 01 — Design System & Tokens (1920 x 1240)
// =========================================================================
function buildDesignSystemFrame() {
  const swatches = [
    ['Forest CTA', '#1D4B2C', 'Primary buttons & active tab'],
    ['Chilli Ink', '#1D4F06', 'Voxel dark-ink edge & headings'],
    ['Ichigo Crimson', '#D63333', 'Brand accent & SEV-1 hard block'],
    ['Coriander Green', '#488A0F', 'Sahyadri terraces & pass state'],
    ['Mint Glow', '#4ADE80', 'Active stepper & live WS pulse'],
    ['Glacier Cyan', '#0EA5E9', 'Cold-room <=4.5C / Flow B'],
    ['Roti Amber', '#C7A54E', 'Pending OED / Flow A reverse'],
    ['Warm Cream', '#F5EFE2', 'ERP surfaces & KPI inset strip'],
    ['Pale Cream', '#EBE8D2', 'Secondary cards & plaster'],
    ['Soft Straw', '#DBD6AF', 'Table striping & warm borders'],
    ['Matte Charcoal', '#1A1D1F', 'Body copy & 3L-100L bags'],
    ['Sky Horizon', '#D8E4FA', 'Daylight mist & sky dome'],
  ];

  const swatchNodes = swatches.map(([label, hex, desc], i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const sx = 48 + col * 304;
    const sy = 160 + row * 126;
    const isLight = ['#F5EFE2', '#EBE8D2', '#DBD6AF', '#D8E4FA', '#4ADE80'].includes(hex);
    return frame(`Swatch / ${label}`, sx, sy, 286, 108, {
      fill: C.white,
      stroke: C.lineSubtle,
      strokeWeight: 1,
      cornerRadius: 14,
      effects: [SHADOW_CARD],
    }, [
      rect('Color Chip', 10, 10, 84, 88, {
        fill: hex,
        cornerRadius: 10,
        stroke: isLight ? 'rgba(29,75,44,0.16)' : 'none',
        strokeWeight: 1,
      }),
      txt(label, 108, 16, { family: FONT.display, size: 15, weight: 700, color: C.charcoal }),
      txt(hex, 108, 40, { family: FONT.mono, size: 13, weight: 700, color: C.forest }),
      txt(desc, 108, 64, { width: 168, size: 12, weight: 400, color: C.slate }),
    ]);
  });

  // Glassmorphism Demo Banner
  const glassSection = frame('Section / Glassmorphism Recipes', 48, 434, 904, 310, {
    fills: [{ type: 'linearGradient', stops: ['#488A0F', '#1D4B2C', '#0F2417'], from: [0, 0], to: [1, 1] }],
    cornerRadius: 20,
    effects: [SHADOW_CARD],
  }, [
    ellipse('Sun Flare', 640, -60, 320, 320, { fill: 'rgba(255, 231, 112, 0.25)' }),
    ellipse('Berry Glow', -40, 150, 260, 260, { fill: 'rgba(214, 51, 51, 0.22)' }),
    txt('CALIBRATED GLASSMORPHISM RECIPES (MAX 3 BLURRED LAYERS)', 28, 22, {
      family: FONT.mono,
      size: 12,
      weight: 700,
      color: '#AACF90',
      letterSpacing: '6%',
    }),
    frame('Recipe 1 / --glass-light', 28, 62, 268, 218, {
      fill: C.glassLight,
      stroke: C.glassBorderLight,
      strokeWeight: 1.5,
      cornerRadius: 18,
      effects: [SHADOW_LIGHT, BLUR_GLASS],
    }, [
      txt('--glass-light', 18, 18, { family: FONT.mono, size: 13, weight: 700, color: C.forest }),
      txt('Top Nav · Weather · Live Batch', 18, 44, { width: 232, family: FONT.display, size: 14, weight: 700, color: C.charcoal }),
      txt('rgba(255, 252, 245, 0.82)\nblur(14px) saturate(140%)\nContrast >= 7:1 on bright sky', 18, 86, {
        width: 232,
        size: 12,
        color: C.slate,
        lineHeight: '165%',
      }),
      buildPillBadge('Tag Light', 'AA PASS 9.2:1', 18, 174, C.mintSoft, C.forest, 122, 26),
    ]),
    frame('Recipe 2 / --glass-dark', 318, 62, 268, 218, {
      fill: C.forestGlass,
      stroke: C.glassBorderDark,
      strokeWeight: 1.5,
      cornerRadius: 18,
      effects: [SHADOW_DARK, BLUR_GLASS],
    }, [
      txt('--glass-dark', 18, 18, { family: FONT.mono, size: 13, weight: 700, color: C.mintGlow }),
      txt('Pins · Stepper · Bottom Dock', 18, 44, { family: FONT.display, size: 16, weight: 700, color: C.white }),
      txt('rgba(18, 36, 24, 0.76)\nblur(16px) saturate(135%)\nCrisp readability over sunlit hills', 18, 86, {
        width: 232,
        size: 12,
        color: '#D5E8DB',
        lineHeight: '165%',
      }),
      buildPillBadge('Tag Dark', 'AA PASS 11.4:1', 18, 174, 'rgba(74,222,128,0.18)', C.mintGlow, 128, 26),
    ]),
    frame('Recipe 3 / --glass-cream-inset', 608, 62, 268, 218, {
      fill: C.creamWarm,
      stroke: C.lineSubtle,
      strokeWeight: 1.5,
      cornerRadius: 18,
      effects: [SHADOW_CARD],
    }, [
      txt('--glass-cream-inset', 18, 18, { family: FONT.mono, size: 13, weight: 700, color: C.coriander }),
      txt('KPI Strip · Calm ERP Cards', 18, 44, { family: FONT.display, size: 16, weight: 700, color: C.charcoal }),
      txt('#F5EFE2 @ 94% opacity\nZero visual fatigue for dense QC,\nFIFO tables & OED controls', 18, 86, {
        width: 232,
        size: 12,
        color: C.slate,
        lineHeight: '165%',
      }),
      buildPillBadge('Tag Cream', 'ADHD CALM', 18, 174, C.amberSoft, '#7C5A10', 110, 26),
    ]),
  ]);

  // Typography & Triple-Encoded State Badges
  const typeSection = frame('Section / Typography & States', 976, 434, 896, 310, {
    fill: C.white,
    stroke: C.lineSubtle,
    strokeWeight: 1.2,
    cornerRadius: 20,
    effects: [SHADOW_CARD],
  }, [
    txt('TYPOGRAPHY SCALE & TRIPLE-ENCODED STATE VOCABULARY', 28, 22, {
      family: FONT.mono,
      size: 12,
      weight: 700,
      color: C.coriander,
      letterSpacing: '6%',
    }),
    txt('The Journey of Every Strawberry', 28, 56, { family: FONT.display, size: 34, weight: 800, color: C.forest }),
    txt('Display · Poppins 800 · -2.5% tracking (maps to Outfit in web build)', 28, 102, {
      family: FONT.mono,
      size: 11,
      color: C.slateMuted,
    }),
    txt('Igatpuri Farm Handover -> Kasara Ghat -> Andheri MIDC Hub -> Mumbai POD', 28, 134, {
      family: FONT.ui,
      size: 16,
      weight: 500,
      color: C.charcoal,
    }),
    txt('BATCH #IG-2026-1047 · CORE 3.8°C · T3-T1 74 MIN · FASTAG ₹1,850 · SHA 9c8596cd', 28, 168, {
      family: FONT.mono,
      size: 14,
      weight: 700,
      color: C.forest,
    }),
    line('Divider', 28, 206, 840, { stroke: C.lineSubtle, strokeWeight: 1 }),
    txt('TRIPLE-ENCODED OPERATIONAL STATES (COLOR + ICON + LABEL)', 28, 222, {
      family: FONT.mono,
      size: 11,
      weight: 700,
      color: C.slate,
    }),
    buildPillBadge('S1', '[v] LOCKED PASS', 28, 254, C.mintSoft, C.forest, 136, 30, '#86EFAC'),
    buildPillBadge('S2', '[~] IN TRANSIT', 176, 254, C.cyanSoft, '#0369A1', 130, 30, '#7DD3FC'),
    buildPillBadge('S3', '[!] PENDING OED', 318, 254, C.amberSoft, '#92400E', 136, 30, '#FCD34D'),
    buildPillBadge('S4', '[X] HOLD DISPATCH', 466, 254, C.crimsonSoft, C.crimsonDeep, 152, 30, '#FCA5A5'),
    buildPillBadge('S5', '[+] NOTEBOOK NEW', 630, 254, '#EEF2FF', '#3730A3', 148, 30, '#C7D2FE'),
  ]);

  // Core Components Strip (Bottom)
  const compStrip = frame('Section / Core Component Atoms', 48, 768, 1824, 424, {
    fill: C.white,
    stroke: C.lineSubtle,
    strokeWeight: 1.2,
    cornerRadius: 20,
    effects: [SHADOW_CARD],
  }, [
    txt('REUSABLE COMPONENT LIBRARY (SYNCED FROM MASTER_PROCESS_FLOW.md · SHA ' + shaShort + ')', 28, 22, {
      family: FONT.mono,
      size: 12,
      weight: 700,
      color: C.coriander,
      letterSpacing: '6%',
    }),
    // Navigation pill demo
    txt('Primary 3-Tab Navigation', 28, 60, { size: 13, weight: 700, color: C.slate }),
    buildTopNavPill(28, 86, 0),
    // Buttons
    txt('Action Hierarchy', 28, 162, { size: 13, weight: 700, color: C.slate }),
    frame('Btn Primary', 28, 188, 210, 46, { fill: C.forest, cornerRadius: 23, effects: [SHADOW_CARD] }, [
      txt('▶  Explore the Journey', 0, 13, { width: 210, align: 'center', size: 14, weight: 700, color: C.white }),
    ]),
    frame('Btn Secondary', 252, 188, 178, 46, { fill: C.creamWarm, stroke: C.forest, strokeWeight: 1.5, cornerRadius: 23 }, [
      txt('Print A4 QR Kit', 0, 13, { width: 178, align: 'center', size: 14, weight: 700, color: C.forest }),
    ]),
    frame('Btn Danger Chaos', 444, 188, 210, 46, { fill: C.crimson, cornerRadius: 23 }, [
      txt('Simulate FASTag Hold', 0, 13, { width: 210, align: 'center', size: 14, weight: 700, color: C.white }),
    ]),
    // Six-Pack Gauge Sample
    txt('Six-Pack Telemetry Atom (Impeccable Raise)', 710, 60, { size: 13, weight: 700, color: C.slate }),
    buildGaugeCard(710, 86, 290, 112, {
      title: 'Core Pulp Temp',
      value: '3.8°C',
      sub: 'limit <= 4.5°C · SAFE',
      pct: 0.78,
      accent: C.coriander,
    }),
    buildGaugeCard(1016, 86, 290, 112, {
      title: 'FASTag Hard Gate',
      value: '₹1,850',
      sub: '> ₹1,000 · PASS',
      pct: 0.92,
      accent: C.forest,
    }),
    // SKU Pricing Table (Live from SSOT JSON!)
    txt('Live SSOT SKU Catalog (config/process-flow.generated.json)', 710, 224, { size: 13, weight: 700, color: C.slate }),
    ...flow.skus.slice(0, 5).map((sku, idx) =>
      frame(`SKU / ${sku.code}`, 710 + idx * 218, 252, 206, 138, {
        fill: sku.code === 'ICHIGO_POPS' ? C.crimsonSoft : C.creamWarm,
        stroke: C.lineSubtle,
        strokeWeight: 1,
        cornerRadius: 14,
      }, [
        buildPillBadge('Grade', sku.grade, 14, 14, C.forest, C.white, 74, 22),
        txt(sku.name, 14, 46, { family: FONT.display, size: 15, weight: 700, color: C.charcoal }),
        txt(sku.b2cMrpInr ? `₹${sku.b2cMrpInr}` : 'B2B Custom', 14, 72, {
          family: FONT.mono,
          size: 20,
          weight: 700,
          color: C.crimson,
        }),
        txt(sku.berryCount ? `${sku.netWeightG}g · ${sku.berryCount} berries` : `${sku.netWeightG / 1000}kg+ Bulk`, 14, 106, {
          size: 12,
          color: C.slate,
        }),
      ])
    ),
    // ADHD Guardrails Box
    frame('ADHD Principles Card', 28, 252, 646, 138, {
      fill: C.creamWarm,
      stroke: C.amber,
      strokeWeight: 1.5,
      cornerRadius: 14,
    }, [
      txt('ADHD-FRIENDLY & WCAG 2.2 AA RULES', 18, 14, { family: FONT.mono, size: 11, weight: 700, color: '#854D0E' }),
      txt(
        '• Shallow 3-Tab navigation — zero nested dropdown labyrinths\n• One Open Drawer Rule — opening an inspector closes prior panels\n• Every operational rule compiles directly from MASTER_PROCESS_FLOW.md\n• One-thumb 48px+ mobile buttons + 1-click Snap Back / Reset Demo Room',
        18,
        38,
        { width: 610, size: 13, color: C.charcoal, lineHeight: '165%' }
      ),
    ]),
  ]);

  return frame('01 — M2Labo Design System & Tokens (1920x1240)', 0, 0, 1920, 1240, { fill: C.creamWarm }, [
    // Header
    rect('Header Band', 0, 0, 1920, 126, { fill: C.white }),
    line('Header Border', 0, 126, 1920, { stroke: C.lineSubtle, strokeWeight: 1 }),
    buildBrandMark(48, 40, false),
    txt('Design System · Tokens · Components', 310, 38, {
      family: FONT.display,
      size: 26,
      weight: 800,
      color: C.charcoal,
    }),
    txt(`Synced from MASTER_PROCESS_FLOW.md (v${flow.schemaVersion} · SHA ${shaShort}) · Cloudflare: m2labo.buildsrivatsa.qzz.io`, 310, 76, {
      family: FONT.mono,
      size: 12,
      color: C.slate,
    }),
    buildPillBadge('DS Tag', 'FIGCRAFT VARIABLES ACTIVE', 1640, 48, C.mintSoft, C.forest, 232, 32, '#86EFAC'),
    ...swatchNodes,
    glassSection,
    typeSection,
    compStrip,
  ]);
}

// =========================================================================
// PAGE 2: Tab 1 — Supply Chain World (Screen 1A Hero + Screen 1B Cutaway)
// =========================================================================
function buildTab1HeroFrame() {
  const landmarkPins = [
    { name: 'Igatpuri Farms', x: 430, y: 472 },
    { name: 'Kasara Ghat', x: 856, y: 214 },
    { name: 'Andheri MIDC Hub', x: 1126, y: 368 },
    { name: 'Mumbai & Beyond', x: 1412, y: 214 },
  ];

  const pinNodes = landmarkPins.map((p) =>
    frame(`Pin / ${p.name}`, p.x, p.y, 212, 46, {
      fill: C.forestGlass,
      stroke: C.glassBorderDark,
      strokeWeight: 1.5,
      cornerRadius: 23,
      effects: [SHADOW_DARK, BLUR_GLASS],
    }, [
      ellipse('Check Circle', 10, 10, 26, 26, { fill: C.coriander }),
      txt('✓', 18, 14, { size: 14, weight: 800, color: C.white }),
      txt(p.name, 46, 13, { family: FONT.display, size: 14, weight: 700, color: C.white }),
    ])
  );

  // 6-Stage Stepper populated dynamically from flow.stages!
  const stepperItems = flow.stages.map((stg, idx) => {
    const sx = 34 + idx * 144;
    const isDone = idx < 4;
    const isActive = idx === 4;
    return frame(`Step / ${stg.label}`, sx, 16, 136, 76, { fill: 'none', clip: false }, [
      ...(isActive ? [ellipse('Active Outer Glow', 44, 0, 44, 44, { fill: 'rgba(74, 222, 128, 0.30)' })] : []),
      ellipse('Node Dot', 52, 8, 28, 28, {
        fill: isActive ? C.mintGlow : isDone ? C.coriander : 'rgba(255,255,255,0.22)',
        stroke: isActive ? C.white : 'none',
        strokeWeight: isActive ? 3 : 0,
      }),
      txt(isDone ? '✓' : isActive ? '●' : String(idx + 1), 52, 14, {
        width: 28,
        align: 'center',
        size: 13,
        weight: 800,
        color: isActive ? C.forestDark : C.white,
      }),
      txt(stg.label, 0, 46, {
        width: 136,
        align: 'center',
        size: 12,
        weight: isActive ? 700 : 500,
        color: isActive ? C.white : '#D8E8DD',
      }),
    ]);
  });

  return frame('02A — Tab 1 · Supply Chain World Hero (1920x1080)', 0, 0, 1920, 1080, {
    fills: [{ type: 'linearGradient', stops: [C.skyTop, '#D8E4FA', C.skyHorizon], from: [0.5, 0], to: [0.5, 1] }],
  }, [
    // Placeholder backdrop layer (will receive real rendered voxel world via image.place!)
    rect('3D Voxel World Canvas Backdrop', 0, 0, 1920, 1080, { fill: '#D8E4FA' }),
    // Soft left sunlit readable sky scrim for hero headline
    rect('Sunlit Sky Gradient Scrim', 0, 0, 1180, 480, {
      fills: [{ type: 'linearGradient', stops: ['rgba(255,249,235,0.84)', 'rgba(255,249,235,0.38)', 'rgba(255,249,235,0.0)'], from: [0, 0.15], to: [1, 0.55] }],
    }),
    // Top Floating Nav Bar
    buildBrandMark(40, 26, false),
    buildTopNavPill(698, 22, 0),
    // Right utilities (Bell + Avatar + Weather Pill)
    frame('Notification Bell', 1744, 24, 48, 48, {
      fill: C.glassLightStrong,
      stroke: C.glassBorderLight,
      strokeWeight: 1.5,
      cornerRadius: 24,
      effects: [SHADOW_LIGHT, BLUR_GLASS],
    }, [
      txt('🔔', 13, 13, { size: 18 }),
      ellipse('Alert Dot', 31, 9, 9, 9, { fill: C.crimson }),
    ]),
    frame('User Profile Pill', 1806, 24, 74, 48, {
      fill: C.glassLightStrong,
      stroke: C.glassBorderLight,
      strokeWeight: 1.5,
      cornerRadius: 24,
      effects: [SHADOW_LIGHT, BLUR_GLASS],
    }, [
      ellipse('Avatar Circle', 6, 6, 36, 36, { fill: C.forest }),
      txt('SG', 6, 15, { width: 36, align: 'center', size: 13, weight: 700, color: C.white }),
      txt('▾', 50, 14, { size: 14, color: C.charcoal }),
    ]),
    frame('Weather Pill / Mumbai', 1724, 86, 156, 56, {
      fill: C.glassLightStrong,
      stroke: C.glassBorderLight,
      strokeWeight: 1.5,
      cornerRadius: 18,
      effects: [SHADOW_LIGHT, BLUR_GLASS],
    }, [
      ellipse('Sun Icon', 14, 14, 28, 28, { fill: '#FACC15' }),
      txt('24°C', 52, 8, { family: FONT.display, size: 18, weight: 800, color: C.charcoal }),
      txt('Mumbai · Clear', 52, 31, { size: 11, weight: 500, color: C.slate }),
    ]),

    // Hero Left Editorial Block
    frame('Hero Headline Overlay', 40, 122, 620, 276, { fill: 'none', clip: false }, [
      txt('The Journey of', 0, 0, { family: FONT.display, size: 54, weight: 800, color: C.forest, letterSpacing: '-2%' }),
      txt('Every', 0, 62, { family: FONT.display, size: 54, weight: 800, color: C.forest, letterSpacing: '-2%' }),
      txt('Strawberry', 164, 62, {
        family: FONT.display,
        size: 54,
        weight: 800,
        color: C.crimson,
        letterSpacing: '-2%',
        decoration: 'underline',
        decorationStyle: 'wavy',
        decorationColor: C.crimson,
      }),
      txt('From Igatpuri farms to freshness at your doorstep', 0, 142, {
        size: 19,
        weight: 500,
        color: '#254230',
      }),
      frame('CTA / Explore the Journey', 0, 192, 248, 54, {
        fill: C.forest,
        cornerRadius: 27,
        effects: [SHADOW_DARK],
      }, [
        txt('▶   Explore the Journey', 0, 16, {
          width: 248,
          align: 'center',
          family: FONT.display,
          size: 16,
          weight: 700,
          color: C.white,
        }),
      ]),
    ]),

    // 4 Floating Landmark Pins
    ...pinNodes,

    // Right Floating Live Batch Card
    frame('Card / Live Batch', 1612, 356, 268, 304, {
      fill: C.glassLightStrong,
      stroke: C.glassBorderLight,
      strokeWeight: 1.5,
      cornerRadius: 22,
      effects: [SHADOW_LIGHT, BLUR_GLASS],
    }, [
      ellipse('Berry Thumb', 20, 20, 44, 44, { fill: C.crimsonSoft }),
      ellipse('Berry Body', 30, 31, 24, 24, { fill: C.crimson }),
      ellipse('Berry Leaf', 36, 26, 12, 7, { fill: C.coriander }),
      txt('Live Batch', 76, 20, { family: FONT.display, size: 17, weight: 800, color: C.charcoal }),
      txt('Batch #IG-2026-1047', 76, 44, { family: FONT.mono, size: 11, weight: 700, color: C.slate }),
      buildPillBadge('Status Pill', '● In Transit', 20, 76, C.mintSoft, C.forest, 106, 26),
      line('Div1', 20, 116, 228, { stroke: C.lineSubtle, strokeWeight: 1 }),
      // Telemetry rows
      rect('Icon1', 20, 130, 36, 36, { fill: C.cyanSoft, cornerRadius: 10 }),
      txt('°C', 20, 140, { width: 36, align: 'center', family: FONT.mono, size: 13, weight: 700, color: C.cyan }),
      txt('4.5°C', 68, 130, { family: FONT.mono, size: 16, weight: 700, color: C.charcoal }),
      txt('Pre-Cool Target OK', 68, 151, { size: 11, color: C.slate }),

      rect('Icon2', 20, 184, 36, 36, { fill: C.mintSoft, cornerRadius: 10 }),
      txt('⏱', 20, 193, { width: 36, align: 'center', size: 15, color: C.forest }),
      txt('On Time', 68, 184, { family: FONT.display, size: 15, weight: 700, color: C.charcoal }),
      txt('ETA 2h · Samruddhi Exp.', 68, 205, { size: 11, color: C.slate }),

      rect('Icon3', 20, 238, 36, 36, { fill: C.amberSoft, cornerRadius: 10 }),
      txt('QR', 20, 248, { width: 36, align: 'center', family: FONT.mono, size: 12, weight: 700, color: '#92400E' }),
      txt('QR Gates  5 / 10', 68, 238, { family: FONT.mono, size: 15, weight: 700, color: C.charcoal }),
      txt('Next: QR-06 MIDC QC', 68, 259, { size: 11, color: C.slate }),
    ]),

    // Lower-Center Dark Frosted 6-Stage Milestone Stepper
    frame('HUD / 6-Stage Milestone Stepper', 494, 740, 932, 108, {
      fill: C.forestGlass,
      stroke: C.glassBorderDark,
      strokeWeight: 1.5,
      cornerRadius: 24,
      effects: [SHADOW_DARK, BLUR_GLASS],
    }, [
      // Track behind dots
      rect('Track BG', 100, 36, 732, 6, { fill: 'rgba(255,255,255,0.22)', cornerRadius: 3 }),
      rect('Track Active Glow', 100, 36, 580, 6, {
        fills: [{ type: 'linearGradient', stops: [C.coriander, C.mintGlow], from: [0, 0.5], to: [1, 0.5] }],
        cornerRadius: 3,
      }),
      ...stepperItems,
    ]),

    // Bottom 3-Card Dock
    // 1. Explore Different Views
    frame('Dock Left / Explore Different Views', 40, 874, 594, 174, {
      fill: C.forestGlass,
      stroke: C.glassBorderDark,
      strokeWeight: 1.5,
      cornerRadius: 22,
      effects: [SHADOW_DARK, BLUR_GLASS],
    }, [
      txt('Explore Different Views', 22, 16, { family: FONT.display, size: 16, weight: 700, color: C.white }),
      frame('View 1 / 3D Journey', 22, 48, 172, 108, {
        fill: '#234A2D',
        stroke: '#FDE68A',
        strokeWeight: 2.5,
        cornerRadius: 14,
      }, [
        txt('3D VOXEL', 0, 26, { width: 172, align: 'center', family: FONT.mono, size: 13, weight: 700, color: '#FDE68A' }),
        rect('Label Bar', 0, 74, 172, 34, { fill: 'rgba(18,36,24,0.82)' }),
        txt('3D Journey', 0, 83, { width: 172, align: 'center', size: 13, weight: 700, color: C.white }),
      ]),
      frame('View 2 / Map View', 210, 48, 172, 108, {
        fill: '#E7EFEA',
        stroke: 'rgba(255,255,255,0.24)',
        strokeWeight: 1,
        cornerRadius: 14,
      }, [
        line('Route Line', 24, 44, 124, { stroke: C.crimson, strokeWeight: 3 }),
        ellipse('PinA', 22, 37, 12, 12, { fill: C.coriander }),
        ellipse('PinB', 138, 37, 12, 12, { fill: C.crimson }),
        rect('Label Bar2', 0, 74, 172, 34, { fill: 'rgba(18,36,24,0.82)' }),
        txt('Map View', 0, 83, { width: 172, align: 'center', size: 13, weight: 600, color: C.white }),
      ]),
      frame('View 3 / Process Flow', 398, 48, 172, 108, {
        fill: '#102418',
        stroke: 'rgba(255,255,255,0.24)',
        strokeWeight: 1,
        cornerRadius: 14,
      }, [
        rect('N1', 20, 24, 34, 22, { fill: C.coriander, cornerRadius: 5 }),
        rect('N2', 69, 24, 34, 22, { fill: C.cyan, cornerRadius: 5 }),
        rect('N3', 118, 24, 34, 22, { fill: C.crimson, cornerRadius: 5 }),
        rect('Label Bar3', 0, 74, 172, 34, { fill: 'rgba(18,36,24,0.82)' }),
        txt('Process Flow', 0, 83, { width: 172, align: 'center', size: 13, weight: 600, color: C.white }),
      ]),
    ]),

    // 2. Supply Chain at a Glance (Warm Cream Inset!)
    frame('Dock Center / Supply Chain at a Glance', 654, 874, 822, 174, {
      fill: C.forestGlass,
      stroke: C.glassBorderDark,
      strokeWeight: 1.5,
      cornerRadius: 22,
      effects: [SHADOW_DARK, BLUR_GLASS],
    }, [
      txt('Supply Chain at a Glance', 24, 16, { family: FONT.display, size: 16, weight: 700, color: C.white }),
      txt('LIVE D1 TELEMETRY · 6 STAGES · 10 QR GATES', 530, 19, {
        family: FONT.mono,
        size: 11,
        weight: 700,
        color: '#AACF90',
      }),
      frame('Warm Cream KPI Inset', 18, 48, 786, 108, { fill: C.creamWarm, cornerRadius: 16 }, [
        ...[
          ['Total Batches', '12,580', C.crimsonSoft, C.crimson, '●'],
          ['In Stock', '98%', C.amberSoft, '#92400E', '■'],
          ['Quality', '99.2%', C.cyanSoft, C.cyan, '°C'],
          ['On-Time Delivery', '99%', C.mintSoft, C.forest, '✓'],
        ].map(([kLabel, kVal, kBg, kFg, kIcon], ki) =>
          frame(`KPI / ${kLabel}`, 18 + ki * 192, 16, 178, 76, { fill: 'none' }, [
            rect('Icon Tile', 0, 12, 48, 48, { fill: kBg, cornerRadius: 14 }),
            txt(kIcon, 0, 24, { width: 48, align: 'center', family: FONT.mono, size: 16, weight: 700, color: kFg }),
            txt(kLabel, 58, 12, { size: 12, weight: 600, color: C.slate }),
            txt(kVal, 58, 34, { family: FONT.display, size: 26, weight: 800, color: C.charcoal }),
          ])
        ),
      ]),
    ]),

    // 3. Watch the Flow Video Card
    frame('Dock Right / Watch the Flow', 1496, 874, 384, 174, {
      fill: '#18281D',
      stroke: C.glassBorderDark,
      strokeWeight: 1.5,
      cornerRadius: 22,
      effects: [SHADOW_DARK],
    }, [
      rect('Video Gradient Overlay', 0, 0, 384, 174, {
        fills: [{ type: 'linearGradient', stops: ['rgba(29,75,44,0.35)', 'rgba(15,28,19,0.88)'], from: [0.5, 0], to: [0.5, 1] }],
      }),
      ellipse('Play Circle', 158, 46, 68, 68, {
        fill: 'rgba(255,255,255,0.92)',
        effects: [SHADOW_DARK],
      }),
      txt('▶', 184, 65, { size: 24, weight: 800, color: C.forest }),
      txt('Watch the Flow', 22, 132, { family: FONT.display, size: 16, weight: 700, color: C.white }),
      buildPillBadge('Duration', '0:45', 308, 130, 'rgba(0,0,0,0.68)', C.white, 56, 26),
    ]),
  ]);
}

function buildTab1CutawayFrame() {
  const shortTitles = {
    'QR-01': 'Farm Handover Lot',
    'QR-02': 'Pre-Cool & Inner Box',
    'QR-03': 'Master EPS & Sensor',
    'QR-04': 'Line-Haul & FASTag',
    'QR-05': 'MIDC 2-Way & Temp',
    'QR-06': 'Frozen B2 & Pops',
    'QR-07': '4-Bucket QC & FIFO',
    'QR-08': 'Last-Mile Container',
    'QR-09': 'Customer POD / RTO',
    'QR-10': 'Dual Reverse Return',
  };
  const gateFrames = flow.qrGates.filter((g) => g.code !== 'QR-L1').map((g, i) => {
    const isActive = g.code === 'QR-05';
    const isDone = i < 4;
    return frame(`FilmFrame / ${g.code}`, 24 + i * 187, 36, 175, 108, {
      fill: isActive ? C.crimsonSoft : isDone ? '#E8F3EB' : C.creamWarm,
      stroke: isActive ? C.crimson : C.chilliInk,
      strokeWeight: isActive ? 3 : 1.5,
      cornerRadius: 10,
    }, [
      rect('Sprocket Top', 8, 6, 159, 6, { fill: isActive ? C.crimson : 'rgba(29,79,6,0.18)', cornerRadius: 3 }),
      txt(g.code, 12, 22, { family: FONT.mono, size: 15, weight: 700, color: isActive ? C.crimsonDeep : C.chilliInk }),
      txt(shortTitles[g.code] || g.title, 12, 46, { width: 151, size: 12, weight: 600, color: C.charcoal }),
      txt(isDone ? '✓ PHOTO LOGGED' : isActive ? '● ACTIVE QC' : 'PENDING', 12, 82, {
        family: FONT.mono,
        size: 10,
        weight: 700,
        color: isDone ? C.coriander : isActive ? C.crimson : C.slateMuted,
      }),
    ]);
  });

  return frame('02B — Tab 1 · Cutaway Inspector & Film-Strip Audit Rail (1920x1080)', 2020, 0, 1920, 1080, {
    fill: '#D8E4FA',
  }, [
    rect('Cutaway Diorama Canvas Backdrop', 0, 76, 1920, 840, { fill: '#D8E4FA' }),
    // Top cream-and-ink header
    rect('Top Bar', 0, 0, 1920, 76, { fill: C.creamWarm }),
    line('Top Border', 0, 76, 1920, { stroke: C.chilliInk, strokeWeight: 2 }),
    buildBrandMark(36, 16, false),
    buildTopNavPill(698, 12, 0),
    buildPillBadge('Live Crew', '● Devang (TV) · Farm Phone · MIDC Phone', 1528, 22, C.mintSoft, C.forest, 356, 32, C.chilliInk),

    // Right Contextual Inspector Drawer (One Open Drawer Rule!)
    frame('Drawer / Andheri MIDC Cutaway', 1480, 104, 404, 768, {
      fill: C.creamWarm,
      stroke: C.chilliInk,
      strokeWeight: 2,
      cornerRadius: 20,
      effects: [SHADOW_LIGHT],
    }, [
      buildPillBadge('Stage Badge', 'STAGE 4 · CUTAWAY ACTIVE', 22, 22, C.mintSoft, C.forest, 210, 26),
      txt('Andheri MIDC Cold Hub', 22, 60, { family: FONT.display, size: 24, weight: 800, color: C.chilliInk }),
      txt('Batch #IG-2026-1047 · 2-Way Verified · Size Racks 2L/L/M/S', 22, 94, { width: 360, size: 13, color: C.slate }),
      line('D1', 22, 136, 360, { stroke: C.lineSubtle, strokeWeight: 1 }),
      frame('Cutaway Metric 1', 22, 154, 172, 86, { fill: C.cyanSoft, cornerRadius: 14 }, [
        txt('CHAMBER TEMP', 14, 14, { family: FONT.mono, size: 10, weight: 700, color: '#0369A1' }),
        txt('4.2°C', 14, 38, { family: FONT.display, size: 28, weight: 800, color: '#0C4A6E' }),
      ]),
      frame('Cutaway Metric 2', 210, 154, 172, 86, { fill: C.amberSoft, cornerRadius: 14 }, [
        txt('RESHUFFLE TRAY', 14, 14, { family: FONT.mono, size: 10, weight: 700, color: '#92400E' }),
        txt('12 Swapped', 14, 38, { family: FONT.display, size: 22, weight: 800, color: '#78350F' }),
      ]),
      frame('Zero-Mixing Status', 22, 258, 360, 96, { fill: C.white, stroke: C.lineSubtle, strokeWeight: 1, cornerRadius: 14 }, [
        txt('DUAL REVERSE FIREWALL (QR-10)', 16, 14, { family: FONT.mono, size: 11, weight: 700, color: C.forest }),
        txt('Flow A (Amber): Mumbai ↔ MIDC Bags/ColdCube\nFlow B (Teal): MIDC ↔ Igatpuri EPS/Crates', 16, 38, {
          width: 328,
          size: 12,
          color: C.charcoal,
          lineHeight: '165%',
        }),
      ]),
      frame('Ichigo Pops Bench', 22, 372, 360, 112, { fill: C.crimsonSoft, stroke: '#FCA5A5', strokeWeight: 1, cornerRadius: 14 }, [
        txt('ICHIGO POPS VALUE-ADD (-18°C)', 16, 14, { family: FONT.mono, size: 11, weight: 700, color: C.crimsonDeep }),
        txt('24 Clean B2 Punnets → Pedestal Box (220×150×48 mm)\nZero mold B3 isolation enforced by FSSAI hard gate.', 16, 38, {
          width: 328,
          size: 12,
          color: C.charcoal,
          lineHeight: '160%',
        }),
      ]),
      frame('Btn Inspect ERP', 22, 696, 360, 50, { fill: C.forest, cornerRadius: 14 }, [
        txt('Open 4-Bucket QC in ERP Dashboard →', 0, 15, {
          width: 360,
          align: 'center',
          size: 14,
          weight: 700,
          color: C.white,
        }),
      ]),
    ]),

    // Bottom Full-Width Audit Film-Strip Rail (Impeccable Challenger Raise!)
    frame('HUD / Audit Film-Strip Rail (QR-01..QR-10)', 0, 916, 1920, 164, {
      fill: C.creamPale,
      stroke: C.chilliInk,
      strokeWeight: 2,
    }, [
      txt('AUDIT FILM-STRIP RAIL · EVERY GATE CARRIES TIMESTAMP + R2 PHOTO PROOF', 24, 10, {
        family: FONT.mono,
        size: 11,
        weight: 700,
        color: C.chilliInk,
      }),
      txt('T1 05:15 (HiMedia)  →  T2 05:32 (Dock)  →  T3 05:56 (Pre-Cool)  →  T6 09:42 (MIDC)', 1240, 10, {
        family: FONT.mono,
        size: 11,
        weight: 700,
        color: C.forest,
      }),
      ...gateFrames,
    ]),
  ]);
}

// =========================================================================
// PAGE 3: Tab 2 — ERP Dashboard (1920 x 1080)
// =========================================================================
function buildTab2ErpFrame() {
  const gauges = [
    { title: 'Core Pulp', value: '3.8°C', sub: 'limit <= 4.5°C', pct: 0.78, accent: C.coriander },
    { title: 'Bio Clock T3-T1', value: '74 min', sub: 'limit <= 120m', pct: 0.62, accent: C.coriander },
    { title: 'Transit Hold', value: '4.6°C', sub: 'limit 5.0°C', pct: 0.88, accent: C.cyan, bg: C.cyanSoft },
    { title: 'FASTag Gate', value: '₹1,850', sub: '> ₹1,000 PASS', pct: 0.92, accent: C.forest },
    { title: '4-Bucket Balance', value: '100%', sub: '224 / 224 OK', pct: 1.0, accent: C.coriander },
    { title: 'Same-Day Bags', value: '99.1%', sub: 'target >= 98.5%', pct: 0.96, accent: C.forest },
  ];

  const gaugeNodes = gauges.map((g, i) => buildGaugeCard(40 + i * 310, 134, 294, 114, g));

  // Recall nodes
  const recallSteps = [
    ['LOT-2026-1047', 'Igatpuri T1 05:15'],
    ['QR-L1 Punnets', '250g (S/M/L/2L)'],
    ['EPS-004 Box', 'Logger 4.2°C OK'],
    ['MIDC Rack 2L', 'FIFO Allocated'],
    ['Mumbai POD', 'Patisserie 4.6°C'],
  ];

  const recallNodes = [];
  recallSteps.forEach(([t1, t2], idx) => {
    const rx = 24 + idx * 204;
    recallNodes.push(
      frame(`Recall / ${t1}`, rx, 82, 182, 92, {
        fill: idx === 4 ? C.mintSoft : C.creamWarm,
        stroke: idx === 4 ? C.coriander : C.lineSubtle,
        strokeWeight: 1.5,
        cornerRadius: 14,
      }, [
        txt(t1, 14, 20, { family: FONT.mono, size: 13, weight: 700, color: C.charcoal }),
        txt(t2, 14, 48, { size: 12, color: C.slate }),
      ])
    );
    if (idx < recallSteps.length - 1) {
      recallNodes.push(txt('→', rx + 186, 114, { size: 18, weight: 800, color: C.forest }));
    }
  });

  // OED simulator rows from SSOT flow.oeds
  const oedRows = [
    ['OED-02 · Cold Van Cutoff', '12 kg (2W <= 12 kg / <= 45 min)', 0.56, false],
    ['DISC-04 · UC Davis 1–2°C Pilot', 'Toggle strict 1.5°C pre-cool test', null, true],
    ['OED-03 · 3PL Bag Return SLA', '22:00 same-day (>72h auto-deduct)', 0.72, false],
    ['OED-01 · ColdCube 35L Spec', 'FLAG: Verify 34 kg vs 35.3 L cavity', 0.44, false],
  ];

  const oedNodes = oedRows.map(([title, sub, sliderPct, isToggle], idx) => {
    const ry = 66 + idx * 72;
    return frame(`OED Row ${idx + 1}`, 24, ry, 712, 60, { fill: C.creamWarm, cornerRadius: 12 }, [
      txt(title, 16, 10, { size: 14, weight: 700, color: C.charcoal }),
      txt(sub, 16, 33, { family: FONT.mono, size: 11, color: C.slate }),
      ...(isToggle
        ? [
            rect('Switch Track', 636, 16, 56, 28, { fill: C.forest, cornerRadius: 14 }),
            ellipse('Switch Knob', 666, 19, 22, 22, { fill: C.white }),
          ]
        : [
            rect('Slider Track', 464, 27, 226, 6, { fill: C.softStraw, cornerRadius: 3 }),
            rect('Slider Fill', 464, 27, Math.round(226 * sliderPct), 6, { fill: C.forest, cornerRadius: 3 }),
            ellipse('Slider Handle', 464 + Math.round(226 * sliderPct) - 9, 21, 18, 18, {
              fill: C.forest,
              stroke: C.white,
              strokeWeight: 2,
            }),
          ]),
    ]);
  });

  return frame('03 — Tab 2 · ERP Dashboard & Six-Pack Console (1920x1080)', 0, 0, 1920, 1080, {
    fill: C.creamPale,
  }, [
    // Top Header
    rect('Top Bar BG', 0, 0, 1920, 86, { fill: C.creamWarm }),
    line('Top Bar Divider', 0, 86, 1920, { stroke: C.lineSubtle, strokeWeight: 1 }),
    buildBrandMark(40, 21, false),
    buildTopNavPill(698, 17, 1),
    buildPillBadge('D1 Sync', `● Cloudflare D1 Synced · SHA ${shaShort}`, 1412, 27, C.mintSoft, C.forest, 276, 32, '#86EFAC'),
    frame('Btn Print QR', 1704, 22, 176, 42, { fill: C.white, stroke: C.forest, strokeWeight: 1.5, cornerRadius: 12 }, [
      txt('Print A4 QR Kit', 0, 11, { width: 176, align: 'center', size: 13, weight: 700, color: C.forest }),
    ]),

    // Six-Pack Section Title & 6 Gauges
    txt('COLD-CHAIN SIX-PACK TELEMETRY (DAMPED THRESHOLD GAUGES · LIVE D1 + DO)', 40, 104, {
      family: FONT.mono,
      size: 12,
      weight: 700,
      color: C.forest,
      letterSpacing: '5%',
    }),
    ...gaugeNodes,

    // LEFT COLUMN (60%): 4-Bucket QC Workbench + FSSAI Recall
    frame('Card / MIDC 4-Bucket QC & Reshuffle Workbench', 40, 274, 1060, 488, {
      fill: C.white,
      stroke: C.lineSubtle,
      strokeWeight: 1.2,
      cornerRadius: 20,
      effects: [SHADOW_CARD],
    }, [
      txt('MIDC 4-Bucket QC & Reshuffle Workbench', 24, 22, { family: FONT.display, size: 20, weight: 800, color: C.charcoal }),
      buildPillBadge('Batch Pill', 'Batch #IG-2026-1047 · MASS BALANCE LOCKED', 714, 22, C.mintSoft, C.forest, 322, 28),
      // 4 Bucket Cards (2x2)
      frame('Bucket 1 / Prime', 24, 72, 496, 152, { fill: C.mintSoft, stroke: C.coriander, strokeWeight: 1.5, cornerRadius: 16 }, [
        buildPillBadge('B1 Tag', 'BUCKET 1 · SELLABLE GRADE A', 18, 18, C.coriander, C.white, 212, 24),
        txt('184 punnets', 18, 56, { family: FONT.display, size: 34, weight: 800, color: C.forestDark }),
        txt('Allocated to Size Racks (2L: 34 · L: 48 · M: 62 · S: 40) · Strict FIFO T1', 18, 110, { size: 12, color: C.forest }),
      ]),
      frame('Bucket 2 / Frozen Secondary', 540, 72, 496, 152, { fill: C.cyanSoft, stroke: C.cyan, strokeWeight: 1.5, cornerRadius: 16 }, [
        buildPillBadge('B2 Tag', 'BUCKET 2 · FROZEN <= -18°C / POPS', 18, 18, C.cyan, C.white, 244, 24),
        txt('24 punnets', 18, 56, { family: FONT.display, size: 34, weight: 800, color: '#0C4A6E' }),
        txt('Clean small/bruised berries → Frozen Puree (OED-06A) & ICHIGO POPS', 18, 110, { size: 12, color: '#0369A1' }),
      ]),
      frame('Bucket 3 / Bio-Waste Discard', 24, 242, 496, 152, { fill: C.crimsonSoft, stroke: C.crimson, strokeWeight: 2, cornerRadius: 16 }, [
        buildPillBadge('B3 Tag', 'BUCKET 3 · BIO-WASTE DISCARD', 18, 18, C.crimson, C.white, 218, 24),
        txt('4 punnets', 18, 56, { family: FONT.display, size: 34, weight: 800, color: C.crimsonDeep }),
        txt('🔒 FSSAI HARD BLOCK: B3 (MOLDY/ROTTEN) NEVER ENTERS B2 FROZEN', 18, 110, {
          family: FONT.mono,
          size: 11,
          weight: 700,
          color: C.crimsonDeep,
        }),
      ]),
      frame('Bucket 4 / Reshuffle Tray', 540, 242, 496, 152, { fill: C.amberSoft, stroke: C.amber, strokeWeight: 1.5, cornerRadius: 16 }, [
        buildPillBadge('B4 Tag', 'BUCKET 4 · HIMEDIA EXTRA TRAY', 18, 18, '#B45309', C.white, 232, 24),
        txt('12 punnets', 18, 56, { family: FONT.display, size: 34, weight: 800, color: '#78350F' }),
        txt('Single-berry defect swap using HiMedia spare reshuffle tray (QR-07)', 18, 110, { size: 12, color: '#92400E' }),
      ]),
      // Mass Balance Bar
      rect('Bar B1', 24, 418, 830, 14, { fill: C.coriander, cornerRadius: [7, 0, 0, 7] }),
      rect('Bar B2', 856, 418, 108, 14, { fill: C.cyan }),
      rect('Bar B3', 966, 418, 18, 14, { fill: C.crimson }),
      rect('Bar B4', 986, 418, 50, 14, { fill: C.amber, cornerRadius: [0, 7, 7, 0] }),
      txt('Mass-Balance Reconciliation:  184 + 24 + 4 + 12  =  224 / 224  (100.0% · ZERO UNACCOUNTED LOSS)', 24, 446, {
        family: FONT.mono,
        size: 13,
        weight: 700,
        color: C.forest,
      }),
    ]),

    // Bottom Left: 1-Click FSSAI Recall & Strict FIFO Trace
    frame('Card / 1-Click FSSAI Recall & Strict FIFO Trace', 40, 784, 1060, 256, {
      fill: C.white,
      stroke: C.lineSubtle,
      strokeWeight: 1.2,
      cornerRadius: 20,
      effects: [SHADOW_CARD],
    }, [
      txt('1-Click FSSAI Recall & Strict FIFO Trace (Recursive D1 CTE)', 24, 24, {
        family: FONT.display,
        size: 19,
        weight: 800,
        color: C.charcoal,
      }),
      frame('Btn Run Recall', 836, 18, 200, 42, { fill: C.forest, cornerRadius: 12 }, [
        txt('Run Recall Trace →', 0, 11, { width: 200, align: 'center', size: 13, weight: 700, color: C.white }),
      ]),
      ...recallNodes,
      txt('Primary Sort: supplier_harvest_ts (T1) ASC · Fallback: handover_accept_ts (T2) ASC · 0 unallocated backorders', 24, 204, {
        family: FONT.mono,
        size: 12,
        color: C.slate,
      }),
    ]),

    // RIGHT COLUMN (40%): OED Policy Simulator + Ichigo Pops + R2 Evidence
    frame('Card / OED Policy Simulator (OED-01 to OED-06)', 1120, 274, 760, 446, {
      fill: C.white,
      stroke: C.lineSubtle,
      strokeWeight: 1.2,
      cornerRadius: 20,
      effects: [SHADOW_CARD],
    }, [
      txt('OED Policy Simulator (OED-01 to OED-06)', 24, 22, { family: FONT.display, size: 20, weight: 800, color: C.charcoal }),
      buildPillBadge('KV Badge', 'LIVE KV + 3D SYNC', 580, 22, C.amberSoft, '#92400E', 156, 26),
      ...oedNodes,
      // Ichigo Pops Value-Add Strip
      frame('Banner / ICHIGO POPS Economics', 24, 364, 712, 60, {
        fill: C.crimsonSoft,
        stroke: '#FCA5A5',
        strokeWeight: 1.2,
        cornerRadius: 14,
      }, [
        txt('ICHIGO POPS Value-Add (3k MOQ · 30 berries + 90g Morde Dip)', 18, 19, {
          family: FONT.display,
          size: 14,
          weight: 700,
          color: C.crimsonDeep,
        }),
        buildPillBadge('Pops MRP', '₹349 D2C · 45.8% CM', 514, 15, C.forest, C.white, 182, 30),
      ]),
    ]),

    // Bottom Right: Cloudflare R2 Verified Field Evidence
    frame('Card / Cloudflare R2 Verified Field Evidence', 1120, 742, 760, 298, {
      fill: C.white,
      stroke: C.lineSubtle,
      strokeWeight: 1.2,
      cornerRadius: 20,
      effects: [SHADOW_CARD],
    }, [
      txt('Cloudflare R2 Verified Field Evidence', 24, 20, { family: FONT.display, size: 19, weight: 800, color: C.charcoal }),
      txt('Standard Class · $0 Egress · SHA-256 Audited', 466, 26, {
        family: FONT.mono,
        size: 11,
        weight: 700,
        color: C.coriander,
      }),
      ...[
        ['QR-03', 'EPS Cutaway · Logger Green', 'sha256: 4a9e..f21b', C.cyanSoft, C.cyan],
        ['QR-04', 'Truck Plate MH-15-AB-1234', 'sha256: 8c10..9e44', C.amberSoft, '#B45309'],
        ['QR-05', 'MIDC Cold Rack 2L · 4.2°C', 'sha256: 2f77..c819', C.mintSoft, C.forest],
      ].map(([gate, caption, hash, bg, fg], ei) =>
        frame(`Evidence / ${gate}`, 24 + ei * 242, 64, 228, 210, {
          fill: C.creamWarm,
          stroke: C.lineSubtle,
          strokeWeight: 1,
          cornerRadius: 16,
        }, [
          rect('Photo Placeholder', 12, 12, 204, 118, { fill: bg, cornerRadius: 12 }),
          buildPillBadge('Gate Tag', gate, 22, 22, C.forestDark, C.white, 64, 24),
          txt('📷 R2 WEBP · 164 KB', 12, 70, { width: 204, align: 'center', family: FONT.mono, size: 11, weight: 700, color: fg }),
          txt(caption, 14, 140, { size: 12, weight: 700, color: C.charcoal }),
          txt(hash, 14, 162, { family: FONT.mono, size: 10, color: C.slate }),
          buildPillBadge('SHA Verified', '✓ SHA-256 Verified', 14, 180, C.mintSoft, C.forest, 144, 22),
        ])
      ),
    ]),
  ]);
}

// =========================================================================
// PAGE 4: Tab 3 — Live Run Big Display (1920x1080) + 3 Mobile Screens (390x844)
// =========================================================================
function buildTab3BigScreenFrame() {
  return frame('04A — Tab 3 · Live Run Big Display Host (1920x1080)', 0, 0, 1920, 1080, {
    fill: '#D8E4FA',
  }, [
    rect('Live 3D Voxel Scene Canvas', 0, 0, 1920, 1080, { fill: '#D8E4FA' }),
    // Top Primary Nav + Slim Live Run Command Bar
    rect('Live Run Top Strip', 0, 0, 1920, 134, { fill: C.forestGlass, effects: [BLUR_GLASS] }),
    buildBrandMark(36, 16, true),
    buildTopNavPill(698, 12, 2),
    buildPillBadge('WS Status', '● DO WebSocket · 64 ms', 1654, 22, 'rgba(74,222,128,0.20)', C.mintGlow, 230, 32, C.mintGlow),
    // Row 2: Dedicated Live Run Menu!
    frame('Live Run Command Bar', 36, 76, 1848, 46, {
      fill: 'rgba(12, 24, 16, 0.72)',
      stroke: C.glassBorderDark,
      strokeWeight: 1,
      cornerRadius: 14,
    }, [
      buildPillBadge('Room Code', 'ROOM: IGT-482', 10, 8, C.forest, C.white, 136, 30),
      buildPillBadge('Peers', '● 2 Phones Connected (Farm + MIDC)', 158, 8, 'rgba(74,222,128,0.18)', C.mintGlow, 286, 30),
      buildPillBadge('Preset', 'Preset: Full 10-Gate Audit ▾', 458, 8, 'rgba(255,255,255,0.12)', C.white, 226, 30),
      buildPillBadge('Chaos', '⚡ Chaos / Exceptions (7)', 1210, 8, 'rgba(214,51,51,0.30)', '#FCA5A5', 214, 30, C.crimson),
      buildPillBadge('VPhone', '📱 Virtual Phone Drawer', 1438, 8, 'rgba(255,255,255,0.14)', C.white, 210, 30),
      buildPillBadge('Reset', '↺ Reset Seed', 1662, 8, 'rgba(255,255,255,0.10)', '#D8E8DD', 174, 30),
    ]),

    // Live Floating Photo Pin Dropped onto 3D Truck!
    frame('3D Pin / Live Truck Plate Photo', 540, 290, 340, 238, {
      fill: C.glassLightStrong,
      stroke: C.mintGlow,
      strokeWeight: 2.5,
      cornerRadius: 18,
      effects: [SHADOW_DARK, BLUR_GLASS],
    }, [
      rect('Truck Photo Slot', 14, 14, 312, 160, { fill: '#26382C', cornerRadius: 12 }),
      txt('MH-15-AB-1234', 14, 78, { width: 312, align: 'center', family: FONT.mono, size: 22, weight: 700, color: '#FDE047' }),
      txt('REAL CAMERA PHOTO PINNED FROM PHONE 1', 14, 114, {
        width: 312,
        align: 'center',
        family: FONT.mono,
        size: 10,
        weight: 700,
        color: C.mintGlow,
      }),
      txt('QR-04 Photo Uploaded · R2 Verified', 16, 186, { family: FONT.display, size: 14, weight: 700, color: C.charcoal }),
      txt('164 KB WebP · SHA-256 OK · 2s ago', 16, 209, { family: FONT.mono, size: 11, color: C.coriander }),
    ]),

    // Right-Docked Active Gate Hold QR Card (368px wide)
    frame('Card / Active Gate QR-04 Hold', 1516, 162, 368, 882, {
      fill: C.glassLightStrong,
      stroke: C.glassBorderLight,
      strokeWeight: 1.5,
      cornerRadius: 24,
      effects: [SHADOW_DARK, BLUR_GLASS],
    }, [
      buildPillBadge('Active Gate Badge', 'ACTIVE GATE · SWIMLANE 2', 24, 24, C.amberSoft, '#92400E', 214, 26),
      txt('QR-04 · Line-Haul Exit', 24, 62, { family: FONT.display, size: 24, weight: 800, color: C.charcoal }),
      txt('Scan with Mobile Phone to advance 3D truck along Samruddhi Expressway', 24, 96, {
        width: 320,
        size: 13,
        color: C.slate,
      }),
      // Real QR-04 image target container
      frame('QR-04 Scannable Container', 54, 146, 260, 260, {
        fill: C.white,
        stroke: C.forest,
        strokeWeight: 2,
        cornerRadius: 18,
      }, [
        rect('QR-04 Target Box', 16, 16, 228, 228, { fill: C.white }),
      ]),
      txt('NONCE: 8F3A9C · LOT-2026-1047', 24, 418, {
        width: 320,
        align: 'center',
        family: FONT.mono,
        size: 11,
        weight: 700,
        color: C.slate,
      }),
      line('Gate Div', 24, 448, 320, { stroke: C.lineSubtle, strokeWeight: 1 }),
      txt('LIVE HARD-GATE CHECKS (SERVER ENFORCED)', 24, 464, {
        family: FONT.mono,
        size: 11,
        weight: 700,
        color: C.forest,
      }),
      ...[
        ['✓ Driver Auth: PASS', C.mintSoft, C.forest],
        ['✓ FASTag Balance: ₹1,850 (>₹1,000)', C.mintSoft, C.forest],
        ['✓ Route B: Samruddhi Mahamarg', C.cyanSoft, '#0369A1'],
        ['✓ Cabin Temp Hold: 4.4°C (<=5.0°C)', C.mintSoft, C.forest],
      ].map(([label, bg, fg], ci) =>
        frame(`Check ${ci + 1}`, 24, 492 + ci * 46, 320, 38, { fill: bg, cornerRadius: 10 }, [
          txt(label, 14, 10, { family: FONT.mono, size: 12, weight: 700, color: fg }),
        ])
      ),
      line('Chaos Div', 24, 692, 320, { stroke: C.lineSubtle, strokeWeight: 1 }),
      txt('CHAOS / EXCEPTION SIMULATOR', 24, 708, { family: FONT.mono, size: 11, weight: 700, color: C.crimsonDeep }),
      frame('Chaos Btn 1', 24, 736, 320, 44, { fill: C.crimson, cornerRadius: 12 }, [
        txt('⚡ Simulate FASTag Hold (EXC-09)', 0, 12, { width: 320, align: 'center', size: 13, weight: 700, color: C.white }),
      ]),
      frame('Chaos Btn 2', 24, 792, 320, 44, { fill: C.crimsonDeep, cornerRadius: 12 }, [
        txt('⚡ Simulate 3h Kasara Ghat Jam (OED-06B)', 0, 12, { width: 320, align: 'center', size: 13, weight: 700, color: C.white }),
      ]),
    ]),
  ]);
}

function buildMobileScreen({ name, x, y, gateCode, roleTitle, headerBadge, checklist, ctaLabel, evidenceLabel = 'MH-15-AB-1234', extraChildren = [] }) {
  const checkNodes = checklist.map((item, idx) =>
    frame(`CheckRow ${idx + 1}`, 16, 46 + idx * 54, 326, 46, {
      fill: item.warn ? C.crimsonSoft : C.mintSoft,
      stroke: item.warn ? C.crimson : '#86EFAC',
      strokeWeight: 1,
      cornerRadius: 12,
    }, [
      txt(item.warn ? '!' : '✓', 14, 13, { size: 15, weight: 800, color: item.warn ? C.crimsonDeep : C.forest }),
      txt(item.label, 38, 13, { width: 274, size: 13, weight: 600, color: C.charcoal }),
    ])
  );

  return frame(name, x, y, 390, 844, {
    fill: C.creamWarm,
    stroke: C.charcoal,
    strokeWeight: 4,
    cornerRadius: 42,
    effects: [SHADOW_DARK],
  }, [
    // Top Status & Role Header
    rect('Mobile Top Header', 0, 0, 390, 92, { fill: C.forest }),
    rect('Dynamic Island', 142, 12, 106, 22, { fill: '#0A160E', cornerRadius: 11 }),
    txt(`IGT-482 · ${roleTitle}`, 20, 48, { family: FONT.display, size: 15, weight: 700, color: C.white }),
    buildPillBadge('Mob Gate', gateCode, 294, 46, C.mintGlow, C.forestDark, 76, 26),

    // Upper Viewfinder / Interactive Area
    ...extraChildren,

    // SOP Checklist Card
    frame('SOP Checklist Card', 16, 336, 358, 274, {
      fill: C.white,
      stroke: C.lineSubtle,
      strokeWeight: 1,
      cornerRadius: 18,
      effects: [SHADOW_CARD],
    }, [
      txt(headerBadge, 16, 14, { family: FONT.mono, size: 11, weight: 700, color: C.forest }),
      ...checkNodes,
    ]),

    // Camera Evidence (R2) Strip
    frame('Camera Evidence Strip', 16, 624, 358, 122, {
      fill: C.white,
      stroke: C.lineSubtle,
      strokeWeight: 1,
      cornerRadius: 18,
    }, [
      txt('CAMERA EVIDENCE (CLOUDFLARE R2)', 16, 12, { family: FONT.mono, size: 10, weight: 700, color: C.slate }),
      frame('Snap Live Photo Btn', 16, 36, 156, 72, {
        fill: C.creamWarm,
        stroke: C.forest,
        strokeWeight: 1.5,
        cornerRadius: 12,
      }, [
        txt('+ Snap Photo', 0, 16, { width: 156, align: 'center', size: 13, weight: 700, color: C.forest }),
        txt('Rear Camera / Gallery', 0, 40, { width: 156, align: 'center', size: 10, color: C.slate }),
      ]),
      frame('Uploaded Thumb', 184, 36, 158, 72, { fill: '#1E2E23', cornerRadius: 12 }, [
        txt(evidenceLabel, 0, 14, { width: 158, align: 'center', family: FONT.mono, size: 11, weight: 700, color: '#FDE047' }),
        buildPillBadge('UpOK', '✓ 164 KB · SHA OK', 12, 42, C.coriander, C.white, 134, 22),
      ]),
    ]),

    // Sticky One-Thumb Bottom CTA (54px!)
    frame('Mobile Primary CTA', 16, 762, 358, 56, { fill: C.forest, cornerRadius: 16, effects: [SHADOW_CARD] }, [
      txt(ctaLabel, 0, 17, { width: 358, align: 'center', family: FONT.display, size: 16, weight: 700, color: C.white }),
    ]),
    rect('Home Indicator', 128, 830, 134, 5, { fill: 'rgba(26,29,31,0.32)', cornerRadius: 3 }),
  ]);
}

function buildPage4Frames() {
  const big = buildTab3BigScreenFrame();

  const mobQR04 = buildMobileScreen({
    name: '04B — Mobile · QR-04 Line-Haul Dispatch & Camera (390x844)',
    x: 2020,
    y: 118,
    gateCode: 'QR-04',
    roleTitle: 'Driver & Dispatch',
    headerBadge: 'SOP-03 CHECKLIST (FROM MASTER_PROCESS_FLOW.md)',
    checklist: [
      { label: 'Driver Auth PASS verified' },
      { label: 'FASTag ₹1,850 (strictly > ₹1,000)' },
      { label: 'Route B: Samruddhi Expressway' },
      { label: 'GPS Heartbeat & 5.0°C Hold Active' },
    ],
    ctaLabel: 'Confirm & Advance 3D Twin →',
    extraChildren: [
      frame('Camera QR Viewfinder', 16, 108, 358, 214, { fill: '#101F15', cornerRadius: 20 }, [
        rect('Scan Frame', 104, 26, 150, 146, { fill: 'none', stroke: C.mintGlow, strokeWeight: 3, cornerRadius: 14 }),
        rect('Mobile QR-04 Target', 118, 40, 122, 118, { fill: C.white, cornerRadius: 8 }),
        buildPillBadge('Lock Pill', 'QR-04 LOCKED · TRIP-1047', 74, 180, 'rgba(74,222,128,0.22)', C.mintGlow, 210, 24),
      ]),
    ],
  });

  const mobQR07 = buildMobileScreen({
    name: '04C — Mobile · QR-07 4-Bucket QC & Reshuffle (390x844)',
    x: 2470,
    y: 118,
    gateCode: 'QR-07',
    roleTitle: 'MIDC QC Lead',
    headerBadge: 'SOP-04 · 4-BUCKET MASS BALANCE (224 / 224)',
    checklist: [
      { label: 'B1 Prime: 184  |  B2 Frozen: 24' },
      { label: 'B3 Discard: 4 — FSSAI B3 ↛ B2 LOCKED', warn: true },
      { label: 'B4 Reshuffle: 12 (HiMedia Extra Tray)' },
      { label: 'Strict FIFO T1 supplier_harvest_ts OK' },
    ],
    ctaLabel: 'Commit QC & Allocate FIFO →',
    evidenceLabel: 'MIDC-QC-TRAY-07',
    extraChildren: [
      frame('Mass Balance Header', 16, 108, 358, 214, { fill: C.white, stroke: C.lineSubtle, strokeWeight: 1, cornerRadius: 20 }, [
        txt('4-BUCKET RECONCILIATION', 18, 16, { family: FONT.mono, size: 11, weight: 700, color: C.forest }),
        frame('MB1', 18, 44, 154, 68, { fill: C.mintSoft, cornerRadius: 12 }, [
          txt('B1 Prime', 12, 10, { size: 11, weight: 700, color: C.forest }),
          txt('184', 12, 28, { family: FONT.display, size: 24, weight: 800, color: C.forestDark }),
        ]),
        frame('MB2', 186, 44, 154, 68, { fill: C.cyanSoft, cornerRadius: 12 }, [
          txt('B2 Frozen/Pops', 12, 10, { size: 11, weight: 700, color: '#0369A1' }),
          txt('24', 12, 28, { family: FONT.display, size: 24, weight: 800, color: '#0C4A6E' }),
        ]),
        frame('MB3', 18, 124, 154, 68, { fill: C.crimsonSoft, stroke: C.crimson, strokeWeight: 1.5, cornerRadius: 12 }, [
          txt('B3 Moldy Block', 12, 10, { size: 11, weight: 700, color: C.crimsonDeep }),
          txt('4  🔒', 12, 28, { family: FONT.display, size: 24, weight: 800, color: C.crimsonDeep }),
        ]),
        frame('MB4', 186, 124, 154, 68, { fill: C.amberSoft, cornerRadius: 12 }, [
          txt('B4 Reshuffle', 12, 10, { size: 11, weight: 700, color: '#92400E' }),
          txt('12', 12, 28, { family: FONT.display, size: 24, weight: 800, color: '#78350F' }),
        ]),
      ]),
    ],
  });

  const mobQR10 = buildMobileScreen({
    name: '04D — Mobile · QR-10 Dual Reverse Firewall (390x844)',
    x: 2920,
    y: 118,
    gateCode: 'QR-10',
    roleTitle: 'Reverse Clerk',
    headerBadge: 'SOP-07 · ZERO-MIXING FIREWALL CHECKLIST',
    checklist: [
      { label: 'Loop: Flow A (Mumbai ↔ MIDC Bags)' },
      { label: 'Zero Flow B (Igatpuri EPS) Cross-Mix' },
      { label: 'Logger reconciled < 24h (100%)' },
      { label: 'Asset Sanitized -> AVAILABLE' },
    ],
    ctaLabel: 'Close Return Loop & Sync →',
    evidenceLabel: 'BAG-35L-SER-09',
    extraChildren: [
      frame('Firewall Split Card', 16, 108, 358, 214, { fill: C.forestDark, cornerRadius: 20 }, [
        txt('ZERO-MIXING REVERSE FIREWALL', 18, 16, { family: FONT.mono, size: 11, weight: 700, color: C.mintGlow }),
        frame('Flow A Card', 18, 46, 322, 68, { fill: 'rgba(245,158,11,0.20)', stroke: C.amberBright, strokeWeight: 2, cornerRadius: 12 }, [
          txt('FLOW A · MUMBAI ↔ MIDC (ACTIVE)', 14, 12, { family: FONT.mono, size: 11, weight: 700, color: '#FDE68A' }),
          txt('Insulated Bags (3L–100L) · ColdCube 35L · Loggers', 14, 36, { width: 294, size: 11, color: C.white }),
        ]),
        frame('Flow B Card', 18, 128, 322, 68, { fill: 'rgba(14,165,233,0.16)', stroke: C.cyan, strokeWeight: 1, cornerRadius: 12 }, [
          txt('FLOW B · MIDC ↔ IGATPURI (ISOLATED)', 14, 12, { family: FONT.mono, size: 11, weight: 700, color: C.glacier }),
          txt('46×33 cm EPS · Ice Packs · Crates · Box Loggers', 14, 36, { width: 294, size: 11, color: '#CBD5E1' }),
        ]),
      ]),
    ],
  });

  return [big, mobQR04, mobQR07, mobQR10];
}

// =========================================================================
// PAGE 5: 05 — UX Flows & Printable A4 Physical QR Kit
// =========================================================================
function buildPage5Frames() {
  // UX Flow Architecture Map (1920 x 1080)
  const flowCols = [
    {
      title: '1. SSOT MASTER',
      bg: C.amberSoft,
      accent: '#92400E',
      boxes: [
        ['MASTER_PROCESS_FLOW.md', 'ADHD-friendly Markdown\nEdit rules, checklists & OEDs'],
        ['sync-master-flow.mjs', 'Validates invariants & SHA-256\nZero manual hardcoding'],
        ['JSON + D1 Seed SQL', 'process-flow.generated.json\nd1-seed.generated.sql'],
      ],
    },
    {
      title: '2. TAB 1 · 3D WORLD',
      bg: C.mintSoft,
      accent: C.forest,
      boxes: [
        ['Hero Panorama', 'Golden-hour painted-pixel\nvoxel world + glassmorphism'],
        ['View Switcher', '3D Journey · Map View ·\n7-Swimlane Process Flow'],
        ['Watch the Flow', '0:45 highlight reel + two\n720p R2 streamed explainers'],
      ],
    },
    {
      title: '3. TAB 2 · DEMO ERP',
      bg: C.creamWarm,
      accent: C.chilliInk,
      boxes: [
        ['Six-Pack Telemetry', 'Core Pulp, Bio Clock, Transit,\nFASTag, 4-Bucket, Same-Day'],
        ['QC + FIFO + Recall', 'B1+B2+B3+B4 Mass Balance\nFSSAI B3 ↛ B2 + CTE Recall'],
        ['OED Simulator + Pops', 'OED-01..06 KV switches +\nIchigo Pops ₹349 Economics'],
      ],
    },
    {
      title: '4. TAB 3 · LIVE RUN',
      bg: C.cyanSoft,
      accent: '#0369A1',
      boxes: [
        ['Pairing QR + Roles', '1 TV + 1–2 Mobile Phones\nor Solo Virtual Phone Drawer'],
        ['QR-L1 + QR-01..10', 'Native camera & in-app scan\nSOP checklists + hard gates'],
        ['R2 Photo -> 3D Pin', 'Rear camera WebP + SHA-256\n<120 ms DO WS animation'],
      ],
    },
  ];

  const colNodes = flowCols.map((col, ci) =>
    frame(`UX Col / ${col.title}`, 48 + ci * 462, 160, 434, 864, {
      fill: C.white,
      stroke: C.lineSubtle,
      strokeWeight: 1.5,
      cornerRadius: 20,
      effects: [SHADOW_CARD],
    }, [
      rect('Col Header', 0, 0, 434, 62, { fill: col.bg, cornerRadius: [20, 20, 0, 0] }),
      txt(col.title, 24, 20, { family: FONT.mono, size: 15, weight: 700, color: col.accent }),
      ...col.boxes.map(([bTitle, bDesc], bi) =>
        frame(`Node ${bi + 1}`, 24, 92 + bi * 246, 386, 208, {
          fill: C.creamWarm,
          stroke: C.lineSubtle,
          strokeWeight: 1.2,
          cornerRadius: 16,
        }, [
          buildPillBadge('StepNum', `STEP ${ci + 1}.${bi + 1}`, 18, 18, col.accent, C.white, 84, 24),
          txt(bTitle, 18, 56, { family: FONT.display, size: 20, weight: 800, color: C.charcoal }),
          txt(bDesc, 18, 96, { width: 350, size: 15, color: C.slate, lineHeight: '160%' }),
        ])
      ),
    ])
  );

  const uxMap = frame('05A — End-to-End UX Flow & Cloudflare Architecture Map (1920x1080)', 0, 0, 1920, 1080, {
    fill: C.creamPale,
  }, [
    rect('Map Header', 0, 0, 1920, 118, { fill: C.white }),
    buildBrandMark(48, 36, false),
    txt('End-to-End UX Flow & System Map', 310, 34, { family: FONT.display, size: 28, weight: 800, color: C.charcoal }),
    txt('100% Cloudflare Free Tier ($0/mo): Workers + Assets · D1 (44 tables) · R2 Standard · KV · Durable Objects SQLite', 310, 74, {
      family: FONT.mono,
      size: 13,
      color: C.forest,
    }),
    ...colNodes,
  ]);

  // Printable A4 Physical QR Kit (794 x 1123 @ 96 DPI)
  const opGates = flow.qrGates.filter((g) => g.code !== 'QR-L1');
  const qrCards = opGates.map((g, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const qx = 34 + col * 370;
    const qy = 128 + row * 192;
    return frame(`PrintCard / ${g.code}`, qx, qy, 354, 176, {
      fill: C.white,
      stroke: C.forest,
      strokeWeight: 1.5,
      cornerRadius: 14,
    }, [
      rect(`QR Print Slot ${g.code}`, 14, 14, 148, 148, { fill: C.creamWarm, cornerRadius: 10 }),
      buildPillBadge('Code', g.code, 174, 16, C.forest, C.white, 72, 24),
      txt(g.sopRef, 254, 21, { family: FONT.mono, size: 11, weight: 700, color: C.coriander }),
      txt(g.title, 174, 48, { width: 168, family: FONT.display, size: 12, weight: 700, color: C.charcoal }),
      txt(`Role: ${g.role}\nNext: ${g.nextState}`, 174, 122, {
        width: 168,
        family: FONT.mono,
        size: 10,
        color: C.slate,
        lineHeight: '145%',
      }),
    ]);
  });

  const a4Kit = frame('05B — Printable A4 Physical QR Kit (794x1123)', 2020, 0, 794, 1123, {
    fill: C.creamWarm,
  }, [
    rect('A4 Top Band', 0, 0, 794, 102, { fill: C.forest }),
    txt('M²LABO BHARAT · PHYSICAL COLD-CHAIN QR KIT (QR-01 TO QR-10)', 34, 24, {
      family: FONT.display,
      size: 18,
      weight: 800,
      color: C.white,
    }),
    txt(`Error Correction Level H · Waterproof Matte Vinyl · Baseline: ${flow.baseline} · SHA ${shaShort}`, 34, 58, {
      family: FONT.mono,
      size: 11,
      color: '#AACF90',
    }),
    ...qrCards,
  ]);

  return [uxMap, a4Kit];
}

// =========================================================================
// ASSEMBLE FIGCRAFT COMMAND SCRIPT
// =========================================================================
const commands = [];

// 1. Design Variables Collection
commands.push({
  command: 'variable.createCollection',
  params: { name: 'M2Labo Tokens', modes: ['Daylight'] },
});

const colorVars = [
  ['color/forest-cta', C.forest],
  ['color/chilli-ink', C.chilliInk],
  ['color/ichigo-crimson', C.crimson],
  ['color/coriander-green', C.coriander],
  ['color/mint-glow', C.mintGlow],
  ['color/glacier-cyan', C.cyan],
  ['color/roti-amber', C.amber],
  ['color/warm-cream', C.creamWarm],
  ['color/pale-cream', C.creamPale],
  ['color/soft-straw', C.softStraw],
  ['color/matte-charcoal', C.charcoal],
];
for (const [name, value] of colorVars) {
  commands.push({
    command: 'variable.create',
    params: { collection: 'M2Labo Tokens', name, type: 'color', value },
  });
}
for (const [name, value] of [
  ['radius/card', 20],
  ['radius/pill', 26],
  ['radius/button', 14],
  ['spacing/grid-gap', 20],
]) {
  commands.push({
    command: 'variable.create',
    params: { collection: 'M2Labo Tokens', name, type: 'number', value },
  });
}

// Page 1 (rename initial Page 1 -> 01 — Design System & Tokens)
commands.push({ command: 'page.rename', params: { name: '01 — Design System & Tokens' } });
commands.push({ command: 'page.setBackground', params: { color: '#E2E8DF' } });
commands.push({ command: 'node.create', params: buildDesignSystemFrame() });

// Page 2 — Tab 1 Supply Chain World
commands.push({ command: 'page.add', params: { name: '02 — Tab 1 · Supply Chain World' } });
commands.push({ command: 'page.setBackground', params: { color: '#D7E2D8' } });
commands.push({ command: 'node.create', params: buildTab1HeroFrame() });
commands.push({ command: 'node.create', params: buildTab1CutawayFrame() });

// Page 3 — Tab 2 ERP Dashboard
commands.push({ command: 'page.add', params: { name: '03 — Tab 2 · ERP Dashboard' } });
commands.push({ command: 'page.setBackground', params: { color: '#DCD8C8' } });
commands.push({ command: 'node.create', params: buildTab2ErpFrame() });

// Page 4 — Tab 3 Live Run & Mobile Scanner
commands.push({ command: 'page.add', params: { name: '04 — Tab 3 · Live Run & Mobile' } });
commands.push({ command: 'page.setBackground', params: { color: '#DCE3DE' } });
for (const f of buildPage4Frames()) {
  commands.push({ command: 'node.create', params: f });
}

// Page 5 — UX Flows & Printable A4 QR Kit
commands.push({ command: 'page.add', params: { name: '05 — UX Flows & Print QR Kit' } });
commands.push({ command: 'page.setBackground', params: { color: '#DFDDD2' } });
for (const f of buildPage5Frames()) {
  commands.push({ command: 'node.create', params: f });
}

// Export Tailwind v4 variables right out of FigCraft!
commands.push({
  command: 'variable.export',
  params: { format: 'tailwind', path: OUT_TOKENS_CSS },
});

// Set opening page to Tab 1 Hero
commands.push({ command: 'page.select', params: { index: 1 } });
commands.push({ command: 'page.setOpening', params: {} });

fs.mkdirSync(path.dirname(OUT_FIGCRAFT), { recursive: true });
fs.writeFileSync(SCRIPT_PATH, JSON.stringify(commands, null, 2), 'utf8');

console.log(`[build-figcraft-ui] Running pass 1 (${commands.length} commands) -> ${OUT_FIGCRAFT}`);
const pass1Out = execFileSync(
  FIGCRAFT_CLI,
  [
    'run',
    SCRIPT_PATH,
    '--out',
    OUT_FIGCRAFT,
    '--automation-read-root',
    REPO_ROOT,
    '--automation-read-root',
    M2_ROOT,
    '--automation-write-root',
    path.join(REPO_ROOT, 'design'),
  ],
  { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
);

// Parse returned tree IDs so Pass 2 can place real images (voxel world backdrop + real QR-01..10 PNGs!) cleanly inside exact target rectangles!
const results = pass1Out
  .trim()
  .split(/\r?\n/)
  .map((l) => {
    try {
      return JSON.parse(l);
    } catch {
      return null;
    }
  })
  .filter(Boolean);

const failed = results.filter((r) => r.ok === false);
if (failed.length > 0) {
  console.error('[build-figcraft-ui] Pass 1 errors:', failed);
  process.exit(1);
}

// Helper to recursively map node name -> node id from command outputs paired with input trees
const nodeIdsByName = new Map();
function mapIds(specNode, resNode) {
  if (!specNode || !resNode) return;
  if (specNode.name && resNode.id !== undefined) {
    nodeIdsByName.set(specNode.name, resNode.id);
  }
  if (Array.isArray(specNode.children) && Array.isArray(resNode.children)) {
    for (let i = 0; i < specNode.children.length; i++) {
      mapIds(specNode.children[i], resNode.children[i]);
    }
  }
}
for (const r of results) {
  const cmd = commands[r.step];
  if (cmd && cmd.command === 'node.create' && r.result) {
    mapIds(cmd.params, r.result);
  }
}

// Pass 2: Place real artwork & scannable QR PNGs directly onto the target frames!
const qrFileByCode = {
  'QR-01': 'QR-01_farm_handover_lot.png',
  'QR-02': 'QR-02_inner_strawberry_box.png',
  'QR-03': 'QR-03_master_thermocol_box.png',
  'QR-04': 'QR-04_line_haul_trip_manifest.png',
  'QR-05': 'QR-05_midc_receiving_gate.png',
  'QR-06': 'QR-06_frozen_secondary_ledger.png',
  'QR-07': 'QR-07_midc_fifo_punnet.png',
  'QR-08': 'QR-08_last_mile_container.png',
  'QR-09': 'QR-09_customer_delivery_pod.png',
  'QR-10': 'QR-10_reverse_asset_return.png',
};

const pass2 = [];
const placeInto = (targetName, imgPath, mode = 'fill') => {
  const id = nodeIdsByName.get(targetName);
  if (id && fs.existsSync(imgPath)) {
    pass2.push({ command: 'image.place', params: { target: id, path: imgPath, mode } });
  } else {
    console.warn(`[build-figcraft-ui] Skipped image.place for ${targetName} (id=${id}, exists=${fs.existsSync(imgPath)})`);
  }
};

// Page 2 backdrops
pass2.push({ command: 'page.select', params: { index: 1 } });
placeInto('3D Voxel World Canvas Backdrop', REF_WORLD, 'fill');
placeInto('Cutaway Diorama Canvas Backdrop', REF_WORLD, 'fill');

// Page 4 backdrops & QR-04 real scannable QR
pass2.push({ command: 'page.select', params: { index: 3 } });
placeInto('Live 3D Voxel Scene Canvas', REF_WORLD, 'fill');
placeInto('QR-04 Target Box', path.join(QR_DIR, qrFileByCode['QR-04']), 'fit');
placeInto('Mobile QR-04 Target', path.join(QR_DIR, qrFileByCode['QR-04']), 'fit');

// Page 5 Printable A4 QR Kit (all 10 real QR PNGs!)
pass2.push({ command: 'page.select', params: { index: 4 } });
for (const [code, fn] of Object.entries(qrFileByCode)) {
  placeInto(`QR Print Slot ${code}`, path.join(QR_DIR, fn), 'fit');
}

// Re-select opening page 2 (Tab 1 Hero)
pass2.push({ command: 'page.select', params: { index: 1 } });

const PASS2_PATH = path.join(REPO_ROOT, 'design', '_build_pass2_images.json');
fs.writeFileSync(PASS2_PATH, JSON.stringify(pass2, null, 2), 'utf8');

console.log(`[build-figcraft-ui] Running pass 2 (${pass2.length} image placements)...`);
execFileSync(
  FIGCRAFT_CLI,
  [
    'run',
    PASS2_PATH,
    '--in',
    OUT_FIGCRAFT,
    '--out',
    OUT_FIGCRAFT,
    '--in-place',
    '--automation-read-root',
    REPO_ROOT,
    '--automation-read-root',
    M2_ROOT,
    '--automation-write-root',
    path.join(REPO_ROOT, 'design'),
  ],
  { encoding: 'utf8', stdio: 'pipe', maxBuffer: 20 * 1024 * 1024 }
);

// Clean up temporary command JSONs
fs.unlinkSync(SCRIPT_PATH);
fs.unlinkSync(PASS2_PATH);

// Export every page's top-level frames as PNG!
fs.mkdirSync(OUT_EXPORTS_DIR, { recursive: true });
const pagesToExport = [
  '01 — Design System & Tokens',
  '02 — Tab 1 · Supply Chain World',
  '03 — Tab 2 · ERP Dashboard',
  '04 — Tab 3 · Live Run & Mobile',
  '05 — UX Flows & Print QR Kit',
];

for (const pageName of pagesToExport) {
  console.log(`[build-figcraft-ui] Exporting PNGs for page: ${pageName}`);
  execFileSync(
    FIGCRAFT_CLI,
    ['export', OUT_FIGCRAFT, '--page', pageName, '--format', 'png', '--scale', '1', '--out', OUT_EXPORTS_DIR],
    { encoding: 'utf8', stdio: 'pipe' }
  );
}

// Print summary info from figcraft-cli info
const infoOut = execFileSync(FIGCRAFT_CLI, ['info', OUT_FIGCRAFT], { encoding: 'utf8' });
console.log('\n=== FIGCRAFT FILE SUMMARY ===\n' + infoOut);
console.log('=== EXPORTED PNG ARTBOARDS ===');
for (const f of fs.readdirSync(OUT_EXPORTS_DIR).sort()) {
  const st = fs.statSync(path.join(OUT_EXPORTS_DIR, f));
  console.log(`  ${f} (${(st.size / 1024).toFixed(1)} KB)`);
}
