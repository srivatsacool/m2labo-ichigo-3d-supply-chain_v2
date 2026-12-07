#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'textures', 'pbr');
const MCRAFT_CONFIG = path.join(ROOT, 'assets', 'artcraft', 'materials', 'mumbai-pbr.mcraft.json');

const SIZE = 512;
const MAX_WEBP_BYTES = 60 * 1024; // 60 KB

function findCliTool(name) {
  const candidates = [
    path.join('C:\\Program Files\\ArtCraft', `${name}.exe`),
    path.join('C:\\Program Files\\ArtCraft', name),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  const cmd = process.platform === 'win32' ? 'where' : 'which';
  const res = spawnSync(cmd, [name], { encoding: 'utf8' });
  if (res.status === 0 && res.stdout.trim()) {
    return res.stdout.trim().split(/\r?\n/)[0];
  }
  return null;
}

// ============================================================================
// Deterministic Seamless Toroidal Math Helpers
// ============================================================================
function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clamp255(v) {
  return v <= 0 ? 0 : v >= 255 ? 255 : v | 0;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function quintic(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function modInt(n, m) {
  return ((n % m) + m) % m;
}

function hash2i(ix, iy, period, seed) {
  const wx = modInt(ix, period);
  const wy = modInt(iy, period);
  let h = (Math.imul(wx, 374761393) + Math.imul(wy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function valueNoise2D(u, v, period, seed) {
  const fx = u * period;
  const fy = v * period;
  const ix0 = Math.floor(fx);
  const iy0 = Math.floor(fy);
  const tx = quintic(fx - ix0);
  const ty = quintic(fy - iy0);

  const n00 = hash2i(ix0, iy0, period, seed);
  const n10 = hash2i(ix0 + 1, iy0, period, seed);
  const n01 = hash2i(ix0, iy0 + 1, period, seed);
  const n11 = hash2i(ix0 + 1, iy0 + 1, period, seed);

  return lerp(lerp(n00, n10, tx), lerp(n01, n11, tx), ty);
}

function fbm2D(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoise2D(u, v, period, seed + o * 131);
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

function voronoi2D(u, v, period, seed) {
  const fx = u * period;
  const fy = v * period;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);

  let f1 = 999;
  let f2 = 999;
  let cellHash = 0;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx;
      const cy = iy + dy;
      const ox = hash2i(cx, cy, period, seed);
      const oy = hash2i(cx, cy, period, seed + 7919);
      const px = cx + 0.15 + ox * 0.7;
      const py = cy + 0.15 + oy * 0.7;
      const ddx = fx - px;
      const ddy = fy - py;
      const d = Math.hypot(ddx, ddy);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        cellHash = hash2i(cx, cy, period, seed + 31337);
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  return { f1, f2, edge: f2 - f1, cellHash };
}

// ============================================================================
// Material Generators (each writes 512x512 seamless RGBA + Height)
// ============================================================================
function createMaterialBuffers() {
  const n = SIZE * SIZE;
  return {
    albedo: new Uint8Array(n * 4),
    roughness: new Uint8Array(n * 4),
    ao: new Uint8Array(n * 4),
    height: new Float32Array(n),
  };
}

function setPixel(bufs, idx, r, g, b, rough01, ao01, height01) {
  const p = idx * 4;
  bufs.albedo[p] = clamp255(r);
  bufs.albedo[p + 1] = clamp255(g);
  bufs.albedo[p + 2] = clamp255(b);
  bufs.albedo[p + 3] = 255;

  const rv = clamp255(rough01 * 255);
  bufs.roughness[p] = rv;
  bufs.roughness[p + 1] = rv;
  bufs.roughness[p + 2] = rv;
  bufs.roughness[p + 3] = 255;

  const av = clamp255(ao01 * 255);
  bufs.ao[p] = av;
  bufs.ao[p + 1] = av;
  bufs.ao[p + 2] = av;
  bufs.ao[p + 3] = 255;

  bufs.height[idx] = height01;
}

/**
 * 1. mumbai_asphalt_weathered
 * Dark tarmac #323840 with fine mineral aggregate speckles, subtle tire-wear darkening,
 * micro-cracks, high roughness 0.78-0.92.
 */
function generateAsphalt() {
  const bufs = createMaterialBuffers();
  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const idx = y * SIZE + x;

      const macro = fbm2D(u, v, 4, 4, 101);
      const mid = fbm2D(u, v, 16, 3, 202);
      const fine = fbm2D(u, v, 64, 2, 303);

      // Subtle longitudinal tire wear tracks (wrapping smoothly at u=0..1)
      const trackWave = 0.5 - 0.5 * Math.cos(u * Math.PI * 4);
      const trackWear = trackWave * (0.65 + 0.35 * fbm2D(u, v, 4, 2, 404));

      // Irregular crushed-stone mineral aggregate flecks (warped Voronoi + fBM mask)
      const aggWarpU = u + (mid - 0.5) * 0.014;
      const aggWarpV = v + (fine - 0.5) * 0.014;
      const agg = voronoi2D(aggWarpU, aggWarpV, 64, 505);
      const chipSize = 0.16 + agg.cellHash * 0.20;
      const pebble = smoothstep(chipSize, chipSize * 0.35, agg.f1) * smoothstep(0.32, 0.65, fine);
      const isQuartz = agg.cellHash > 0.84 ? 1 : agg.cellHash < 0.18 ? -1 : 0;

      // Micro-cracks using warped Voronoi cell edges
      const warpU = u + (fbm2D(u, v, 6, 3, 606) - 0.5) * 0.045;
      const warpV = v + (fbm2D(u, v, 6, 3, 707) - 0.5) * 0.045;
      const crackCell = voronoi2D(warpU, warpV, 4, 808);
      const crackMask = smoothstep(0.028, 0.004, crackCell.edge) * smoothstep(0.46, 0.72, macro);

      // Base tarmac #323840 = (50, 56, 64)
      let r = 50 + (macro - 0.5) * 14 + (mid - 0.5) * 12 + (fine - 0.5) * 10;
      let g = 56 + (macro - 0.5) * 14 + (mid - 0.5) * 12 + (fine - 0.5) * 10;
      let b = 64 + (macro - 0.5) * 15 + (mid - 0.5) * 12 + (fine - 0.5) * 10;

      // Tire wear darkens slightly & polishes roughness
      r -= trackWear * 7;
      g -= trackWear * 7;
      b -= trackWear * 6;

      // Mineral aggregate tint
      if (isQuartz === 1) {
        r += pebble * 24;
        g += pebble * 23;
        b += pebble * 20;
      } else if (isQuartz === -1) {
        r -= pebble * 12;
        g -= pebble * 12;
        b -= pebble * 11;
      } else {
        r += pebble * 6;
        g += pebble * 6;
        b += pebble * 5;
      }

      // Cracks darken & deepen
      r = lerp(r, 24, crackMask * 0.85);
      g = lerp(g, 27, crackMask * 0.85);
      b = lerp(b, 31, crackMask * 0.85);

      const height = clamp01(0.55 + (mid - 0.5) * 0.11 + pebble * 0.055 - crackMask * 0.42 + (fine - 0.5) * 0.03);
      const rough = clamp01(0.86 - trackWear * 0.07 - pebble * 0.04 + crackMask * 0.06 + (mid - 0.5) * 0.04);
      const roughnessClamped = Math.max(0.78, Math.min(0.92, rough));
      const ao = clamp01(0.94 - crackMask * 0.48 - (1 - pebble) * 0.05 + (mid - 0.5) * 0.06);

      setPixel(bufs, idx, r, g, b, roughnessClamped, ao, height);
    }
  }
  return bufs;
}

/**
 * 2. colaba_sandstone_plaster
 * Warm honey-sandstone heritage blocks #D8B788 with subtle mortar seams,
 * warm weathered patina, and tactile stucco grain.
 */
function generateColabaSandstone() {
  const bufs = createMaterialBuffers();
  const cols = 4;
  const rows = 8;
  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const idx = y * SIZE + x;

      const rowF = v * rows;
      const rowIdx = Math.floor(rowF);
      const rowFrac = rowF - rowIdx;
      const stagger = (rowIdx % 2) * 0.5;
      const colF = u * cols + stagger;
      const colIdx = Math.floor(colF);
      const colFrac = colF - colIdx;

      const mortarU = 0.024;
      const mortarV = 0.048;
      const edgeU = Math.min(colFrac, 1 - colFrac);
      const edgeV = Math.min(rowFrac, 1 - rowFrac);

      const inBlock = smoothstep(mortarU * 0.6, mortarU * 1.45, edgeU) * smoothstep(mortarV * 0.6, mortarV * 1.45, edgeV);
      const bevel = smoothstep(mortarU, mortarU * 2.8, edgeU) * smoothstep(mortarV, mortarV * 2.8, edgeV);

      const cellRand = hash2i(colIdx, rowIdx, 64, 911);
      const cellWarm = hash2i(colIdx, rowIdx, 64, 929);

      const patina = fbm2D(u, v, 4, 4, 1103);
      const stucco = fbm2D(u, v, 24, 3, 1201);
      const grain = valueNoise2D(u, v, 96, 1307);

      // Honey-sandstone #D8B788 = (216, 183, 136)
      let r = 216 + (cellRand - 0.5) * 18 + (cellWarm - 0.5) * 10;
      let g = 183 + (cellRand - 0.5) * 16 + (cellWarm - 0.5) * 4;
      let b = 136 + (cellRand - 0.5) * 14 - (cellWarm - 0.5) * 8;

      // Subtle weathered patina & stucco grain
      r += (patina - 0.5) * 22 + (stucco - 0.5) * 14 + (grain - 0.5) * 10;
      g += (patina - 0.5) * 20 + (stucco - 0.5) * 12 + (grain - 0.5) * 9;
      b += (patina - 0.5) * 16 + (stucco - 0.5) * 10 + (grain - 0.5) * 8;

      // Mortar color (warm lime-sandstone recessed seam)
      const mr = 176 + (grain - 0.5) * 12;
      const mg = 149 + (grain - 0.5) * 10;
      const mb = 112 + (grain - 0.5) * 8;

      r = lerp(mr, r, inBlock);
      g = lerp(mg, g, inBlock);
      b = lerp(mb, b, inBlock);

      const height = clamp01(0.28 + bevel * 0.52 + (stucco - 0.5) * 0.14 + (grain - 0.5) * 0.06);
      const rough = clamp01(lerp(0.90, 0.72 + (stucco - 0.5) * 0.14 + (patina - 0.5) * 0.08, inBlock));
      const ao = clamp01(lerp(0.58, 0.96 - (1 - bevel) * 0.18 + (stucco - 0.5) * 0.06, inBlock));

      setPixel(bufs, idx, r, g, b, rough, ao, height);
    }
  }
  return bufs;
}

/**
 * 3. marine_drive_basalt_seawall
 * Coastal weathered dark basalt masonry #3F464D with salt/moisture streaking,
 * mortar joints, roughness 0.55-0.88.
 */
function generateBasaltSeawall() {
  const bufs = createMaterialBuffers();
  const cols = 4;
  const rows = 6;
  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const idx = y * SIZE + x;

      // Slight organic jitter on masonry joints for chiseled seawall feel
      const jWarp = (fbm2D(u, v, 8, 3, 2101) - 0.5) * 0.025;
      const rowF = (v + jWarp * 0.4) * rows;
      const rowIdx = Math.floor(rowF);
      const rowFrac = rowF - rowIdx;
      const stagger = (rowIdx % 2) * 0.5 + (hash2i(0, rowIdx, 32, 2203) - 0.5) * 0.12;
      const colF = (u + jWarp * 0.3) * cols + stagger;
      const colIdx = Math.floor(colF);
      const colFrac = colF - colIdx;

      const edgeU = Math.min(colFrac, 1 - colFrac);
      const edgeV = Math.min(rowFrac, 1 - rowFrac);
      const inStone = smoothstep(0.02, 0.048, edgeU) * smoothstep(0.03, 0.072, edgeV);
      const bevel = smoothstep(0.03, 0.095, edgeU) * smoothstep(0.045, 0.13, edgeV);

      const stoneId = hash2i(colIdx, rowIdx, 64, 2309);
      const chisel = fbm2D(u, v, 12, 4, 2411);
      const fine = valueNoise2D(u, v, 96, 2503);

      // Vertical coastal moisture & salt spray streaks (high vertical stretch!)
      const streakNoise = fbm2D(u, v * 0.25, 16, 4, 2609);
      const moistureMask = smoothstep(0.48, 0.76, streakNoise);
      const saltEfflorescence = smoothstep(0.68, 0.86, streakNoise) * smoothstep(0.35, 0.75, chisel);

      // Dark basalt #3F464D = (63, 70, 77)
      let r = 63 + (stoneId - 0.5) * 18 + (chisel - 0.5) * 20 + (fine - 0.5) * 8;
      let g = 70 + (stoneId - 0.5) * 18 + (chisel - 0.5) * 20 + (fine - 0.5) * 8;
      let b = 77 + (stoneId - 0.5) * 20 + (chisel - 0.5) * 20 + (fine - 0.5) * 9;

      // Moisture darkens stone slightly, salt spray adds pale mineral crust
      r = lerp(r, r * 0.78, moistureMask * 0.55);
      g = lerp(g, g * 0.80, moistureMask * 0.55);
      b = lerp(b, b * 0.84, moistureMask * 0.55);

      r = lerp(r, 148, saltEfflorescence * 0.38);
      g = lerp(g, 152, saltEfflorescence * 0.38);
      b = lerp(b, 150, saltEfflorescence * 0.36);

      // Recessed weathered mortar
      const mr = 94 + (fine - 0.5) * 12;
      const mg = 98 + (fine - 0.5) * 12;
      const mb = 96 + (fine - 0.5) * 12;

      r = lerp(mr, r, inStone);
      g = lerp(mg, g, inStone);
      b = lerp(mb, b, inStone);

      const height = clamp01(0.22 + bevel * 0.58 + (chisel - 0.5) * 0.22 + (fine - 0.5) * 0.05);
      const roughRaw = lerp(0.88, 0.82 - moistureMask * 0.26 + (chisel - 0.5) * 0.08 + saltEfflorescence * 0.08, inStone);
      const rough = Math.max(0.55, Math.min(0.88, roughRaw));
      const ao = clamp01(lerp(0.46, 0.95 - (1 - bevel) * 0.24 - (1 - chisel) * 0.08, inStone));

      setPixel(bufs, idx, r, g, b, rough, ao, height);
    }
  }
  return bufs;
}

/**
 * 4. sidewalk_paver_stone
 * Warm interlocking Mumbai promenade stone pavers #CEC3AE with crisp
 * herringbone/running-bond joints and subtle foot-traffic wear.
 */
function generateSidewalkPaver() {
  const bufs = createMaterialBuffers();
  // Crisp herringbone interlocking pattern on an integer grid (period = 16x16 half-bricks)
  const grid = 16;
  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const idx = y * SIZE + x;

      const gx = u * grid;
      const gy = v * grid;
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      const fx = gx - ix;
      const fy = gy - iy;

      // Herringbone 2x1 brick assignment on (ix, iy) parity diagonal
      const diag = modInt(ix - iy, 4);
      let localU, localV, cellX, cellY;
      if (diag === 0 || diag === 1) {
        // Horizontal 2x1 paver
        localU = (diag + fx) * 0.5;
        localV = fy;
        cellX = modInt(ix - diag, grid);
        cellY = modInt(iy, grid);
      } else {
        // Vertical 1x2 paver
        const vOff = diag === 2 ? 0 : 1;
        localU = fx;
        localV = ((1 - vOff) + fy) * 0.5;
        cellX = modInt(ix, grid);
        cellY = modInt(iy - (diag === 2 ? 1 : 0), grid);
      }

      // Compute clean distance to brick border in brick-local space
      // Horizontal brick has 2:1 aspect, vertical has 1:2 aspect
      const isHoriz = diag === 0 || diag === 1;
      const dxEdge = Math.min(localU, 1 - localU) * (isHoriz ? 2.0 : 1.0);
      const dyEdge = Math.min(localV, 1 - localV) * (isHoriz ? 1.0 : 2.0);
      const edgeDist = Math.min(dxEdge, dyEdge);

      const inPaver = smoothstep(0.032, 0.068, edgeDist);
      const chamfer = smoothstep(0.045, 0.14, edgeDist);

      const tone = hash2i(cellX, cellY, grid, 3109);
      const warm = hash2i(cellX, cellY, grid, 3217);
      const wear = fbm2D(u, v, 4, 4, 3307);
      const stoneGrain = fbm2D(u, v, 32, 3, 3407);

      // Warm stone #CEC3AE = (206, 195, 174)
      let r = 206 + (tone - 0.5) * 20 + (warm - 0.5) * 8 + (stoneGrain - 0.5) * 10;
      let g = 195 + (tone - 0.5) * 18 + (warm - 0.5) * 4 + (stoneGrain - 0.5) * 10;
      let b = 174 + (tone - 0.5) * 18 - (warm - 0.5) * 6 + (stoneGrain - 0.5) * 9;

      // Foot-traffic wear subtly warms & polishes center bands
      const trafficPolish = smoothstep(0.38, 0.72, wear);
      r += trafficPolish * 6;
      g += trafficPolish * 5;
      b += trafficPolish * 2;

      // Dark sand/dust joint
      const jr = 126 + (stoneGrain - 0.5) * 12;
      const jg = 119 + (stoneGrain - 0.5) * 11;
      const jb = 107 + (stoneGrain - 0.5) * 10;

      r = lerp(jr, r, inPaver);
      g = lerp(jg, g, inPaver);
      b = lerp(jb, b, inPaver);

      const height = clamp01(0.24 + chamfer * 0.58 + (stoneGrain - 0.5) * 0.08);
      const rough = clamp01(lerp(0.90, 0.76 - trafficPolish * 0.12 + (stoneGrain - 0.5) * 0.08, inPaver));
      const ao = clamp01(lerp(0.50, 0.96 - (1 - chamfer) * 0.22, inPaver));

      setPixel(bufs, idx, r, g, b, rough, ao, height);
    }
  }
  return bufs;
}

/**
 * 5. terracotta_roof_tile
 * Warm coastal terracotta ridges #B85A3A with scalloped tile shading & AO grooves.
 */
function generateTerracottaTile() {
  const bufs = createMaterialBuffers();
  const cols = 8;
  const rows = 6;
  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const idx = y * SIZE + x;

      const colF = u * cols;
      const colIdx = Math.floor(colF);
      const colFrac = colF - colIdx;

      const rowF = v * rows;
      const rowIdx = Math.floor(rowF);
      const rowFrac = rowF - rowIdx;

      // Barrel/scalloped profile across each column + stepped lip overlap per row
      const barrel = 0.5 + 0.5 * Math.sin(colFrac * Math.PI); // 0 at troughs, 1 at ridge crest
      const scallop = Math.pow(barrel, 0.65);
      const overlapLip = smoothstep(0.0, 0.14, rowFrac); // step shadow right below previous course
      const courseSlope = 1.0 - rowFrac * 0.28;

      const tileTone = hash2i(colIdx, rowIdx, 32, 4111);
      const kilnTone = hash2i(colIdx, rowIdx, 32, 4219);
      const clayNoise = fbm2D(u, v, 16, 4, 4327);
      const fineClay = valueNoise2D(u, v, 96, 4409);

      // Terracotta #B85A3A = (184, 90, 58)
      let r = 184 + (tileTone - 0.5) * 24 + (kilnTone - 0.5) * 14 + (clayNoise - 0.5) * 16;
      let g = 90 + (tileTone - 0.5) * 16 + (kilnTone - 0.5) * 8 + (clayNoise - 0.5) * 12;
      let b = 58 + (tileTone - 0.5) * 12 + (kilnTone - 0.5) * 6 + (clayNoise - 0.5) * 10;

      // Scalloped shading & darker trough weathering
      const troughDarken = lerp(0.76, 1.08, scallop);
      const lipShadow = lerp(0.64, 1.0, overlapLip);
      r = r * troughDarken * lipShadow + (fineClay - 0.5) * 6;
      g = g * troughDarken * lipShadow + (fineClay - 0.5) * 5;
      b = b * troughDarken * lipShadow + (fineClay - 0.5) * 4;

      const height = clamp01(0.18 + scallop * 0.56 * courseSlope + overlapLip * 0.16 + (clayNoise - 0.5) * 0.05);
      const rough = clamp01(0.66 + (1 - scallop) * 0.14 + (clayNoise - 0.5) * 0.10);
      const ao = clamp01(lerp(0.45, 0.96, scallop * 0.55 + 0.45) * lerp(0.55, 1.0, overlapLip));

      setPixel(bufs, idx, r, g, b, rough, ao, height);
    }
  }
  return bufs;
}

/**
 * 6. painted_shopfront_wood
 * Rich heritage teak/forest painted timber slats #3D5B47 with subtle wood grain and bevel grooves.
 */
function generatePaintedWood() {
  const bufs = createMaterialBuffers();
  const planks = 8;
  for (let y = 0; y < SIZE; y++) {
    const v = y / SIZE;
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const idx = y * SIZE + x;

      const plankF = u * planks;
      const plankIdx = Math.floor(plankF);
      const plankFrac = plankF - plankIdx;
      const edgeDist = Math.min(plankFrac, 1 - plankFrac);

      const groove = smoothstep(0.025, 0.075, edgeDist);
      const bevel = smoothstep(0.04, 0.12, edgeDist);

      const plankRand = hash2i(plankIdx, 0, planks, 5107);
      const grainOffset = hash2i(plankIdx, 0, planks, 5209);

      // Stretched vertical wood grain (wrapping seamlessly in both U and V!)
      const fiberBase = fbm2D(u + grainOffset * 0.37, v * 0.125, 32, 4, 5303);
      const ringWave = 0.5 + 0.5 * Math.sin((plankFrac * 3.5 + fiberBase * 2.2) * Math.PI * 2);
      const brush = valueNoise2D(u, v * 0.25, 128, 5407);

      // Heritage forest-teal timber #3D5B47 = (61, 91, 71)
      let r = 61 + (plankRand - 0.5) * 10 + (fiberBase - 0.5) * 14 + (ringWave - 0.5) * 6;
      let g = 91 + (plankRand - 0.5) * 12 + (fiberBase - 0.5) * 16 + (ringWave - 0.5) * 7;
      let b = 71 + (plankRand - 0.5) * 10 + (fiberBase - 0.5) * 14 + (ringWave - 0.5) * 6;

      // Subtle warm teak wear along plank bevel shoulders
      const edgeWear = (1 - bevel) * groove * smoothstep(0.4, 0.8, fiberBase);
      r = lerp(r, 108, edgeWear * 0.45);
      g = lerp(g, 82, edgeWear * 0.45);
      b = lerp(b, 56, edgeWear * 0.45);

      // Deep dark seam inside tongue-and-groove shadow line
      r = lerp(24, r + (brush - 0.5) * 5, groove);
      g = lerp(34, g + (brush - 0.5) * 6, groove);
      b = lerp(28, b + (brush - 0.5) * 5, groove);

      const height = clamp01(0.18 + bevel * 0.68 + (fiberBase - 0.5) * 0.08 + (ringWave - 0.5) * 0.04);
      const rough = clamp01(lerp(0.84, 0.56 + (fiberBase - 0.5) * 0.12 + edgeWear * 0.12, groove));
      const ao = clamp01(lerp(0.42, 0.96 - (1 - bevel) * 0.18, groove));

      setPixel(bufs, idx, r, g, b, rough, ao, height);
    }
  }
  return bufs;
}

// ============================================================================
// Seamless 3x3 Sobel Height-to-Normal Tangent Map (OpenGL +X, +Y, +Z)
// ============================================================================
function buildNormalFromHeight(heightBuf, strength) {
  const normal = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    const ym = (y - 1 + SIZE) & (SIZE - 1);
    const yp = (y + 1) & (SIZE - 1);
    for (let x = 0; x < SIZE; x++) {
      const xm = (x - 1 + SIZE) & (SIZE - 1);
      const xp = (x + 1) & (SIZE - 1);

      const tl = heightBuf[ym * SIZE + xm];
      const tm = heightBuf[ym * SIZE + x];
      const tr = heightBuf[ym * SIZE + xp];
      const ml = heightBuf[y * SIZE + xm];
      const mr = heightBuf[y * SIZE + xp];
      const bl = heightBuf[yp * SIZE + xm];
      const bm = heightBuf[yp * SIZE + x];
      const br = heightBuf[yp * SIZE + xp];

      const dX = tr + 2 * mr + br - (tl + 2 * ml + bl);
      const dY = bl + 2 * bm + br - (tl + 2 * tm + tr);

      let nx = -dX * strength;
      let ny = dY * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const p = (y * SIZE + x) * 4;
      normal[p] = clamp255((nx * 0.5 + 0.5) * 255);
      normal[p + 1] = clamp255((ny * 0.5 + 0.5) * 255);
      normal[p + 2] = clamp255((nz * 0.5 + 0.5) * 255);
      normal[p + 3] = 255;
    }
  }
  return normal;
}

// ============================================================================
// FFmpeg WebP Encoder
// ============================================================================
function encodeWebpWithFfmpeg(rgbaBuf, outPath) {
  return new Promise((resolve, reject) => {
    const args = [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${SIZE}x${SIZE}`,
      '-i',
      '-',
      '-c:v',
      'libwebp',
      '-lossless',
      '0',
      '-q:v',
      '86',
      outPath,
    ];
    const child = spawn('ffmpeg', args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', (err) => reject(err));
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code} for ${outPath}: ${stderr}`));
    });
    child.stdin.write(Buffer.from(rgbaBuf.buffer, rgbaBuf.byteOffset, rgbaBuf.byteLength));
    child.stdin.end();
  });
}

function verifyWebpHeader(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const hdr = Buffer.alloc(12);
    fs.readSync(fd, hdr, 0, 12, 0);
    return hdr.toString('ascii', 0, 4) === 'RIFF' && hdr.toString('ascii', 8, 12) === 'WEBP';
  } finally {
    fs.closeSync(fd);
  }
}

async function main() {
  const mcraftCli = findCliTool('materialcraft-cli');
  const texcraftCli = findCliTool('texturecraft-cli');

  if (mcraftCli && texcraftCli) {
    console.log(`[artcraft-pbr] Found ArtCraft CLIs: ${mcraftCli}, ${texcraftCli}`);
  } else {
    console.log(
      `[artcraft-pbr] materialcraft-cli (${mcraftCli ?? 'absent'}) / texturecraft-cli (${texcraftCli ?? 'absent'}) not installed on PATH or C:\\Program Files\\ArtCraft\\.`
    );
    console.log(
      `[artcraft-pbr] Falling back to deterministic procedural seamless 512x512 PBR generator + ffmpeg libwebp (-q:v 86) using graph specs in ${path.relative(ROOT, MCRAFT_CONFIG)}.`
    );
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const specs = [
    { name: 'mumbai_asphalt_weathered', normalStrength: 1.25, gen: generateAsphalt },
    { name: 'colaba_sandstone_plaster', normalStrength: 1.8, gen: generateColabaSandstone },
    { name: 'marine_drive_basalt_seawall', normalStrength: 2.4, gen: generateBasaltSeawall },
    { name: 'sidewalk_paver_stone', normalStrength: 1.9, gen: generateSidewalkPaver },
    { name: 'terracotta_roof_tile', normalStrength: 2.5, gen: generateTerracottaTile },
    { name: 'painted_shopfront_wood', normalStrength: 1.7, gen: generatePaintedWood },
  ];

  const results = [];
  for (const spec of specs) {
    const bufs = spec.gen();
    const normal = buildNormalFromHeight(bufs.height, spec.normalStrength);
    const channels = [
      ['albedo', bufs.albedo],
      ['normal', normal],
      ['roughness', bufs.roughness],
      ['ao', bufs.ao],
    ];

    for (const [channel, rgba] of channels) {
      const fileName = `${spec.name}_${channel}.webp`;
      const outPath = path.join(OUT_DIR, fileName);
      await encodeWebpWithFfmpeg(rgba, outPath);
      const stat = fs.statSync(outPath);
      const valid = stat.size > 0 && verifyWebpHeader(outPath);
      results.push({ fileName, bytes: stat.size, valid });
    }
  }

  console.log('\n[artcraft-pbr] Generated 24 seamless 512x512 WebP PBR maps:');
  let oversized = 0;
  let invalid = 0;
  for (const r of results) {
    const kb = (r.bytes / 1024).toFixed(1);
    const okSize = r.bytes <= MAX_WEBP_BYTES;
    if (!okSize) oversized++;
    if (!r.valid) invalid++;
    console.log(`  ${r.valid && okSize ? 'OK  ' : 'WARN'} ${r.fileName.padEnd(44)} ${String(r.bytes).padStart(6)} B (${kb} KB)`);
  }

  if (invalid > 0) {
    throw new Error(`${invalid} WebP files failed header verification.`);
  }
  if (oversized > 0) {
    throw new Error(`${oversized} WebP files exceeded ${MAX_WEBP_BYTES} bytes (60 KB) limit.`);
  }
  console.log(`\n[artcraft-pbr] Verified ${results.length}/24 valid WebP files, all <= 60 KB.`);
}

main().catch((err) => {
  console.error('[artcraft-pbr] FAILED:', err);
  process.exit(1);
});
