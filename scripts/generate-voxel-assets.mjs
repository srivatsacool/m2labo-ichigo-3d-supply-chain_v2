/**
 * M2Labo Bharat — Batch 8 & 9 Froxel Voxel Asset Generator (AST-49 through AST-64)
 * Reuses the exact Froxel v0.4.0 greedy-mesher + baked hemisphere AO + gltf-transform
 * meshopt+webp pipeline so AST-49..64 match AST-01..48 seamlessly (<= 80 KB each).
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  VoxelGrid,
  C,
  RAMPS,
  EXPORTS_DIR,
  compileAsset,
} from '../assets-pipeline/froxel/scripts/_froxel-lib.mjs';

const PUBLIC_MODELS_DIR = path.resolve('public/models');
fs.mkdirSync(PUBLIC_MODELS_DIR, { recursive: true });

/**
 * Helper: Build a detailed Mumbai Sunlit Voxel City Building (AST-49..52)
 * with stepped cornices, recessed shuttered windows, balconies, striped awning & rooftop garden.
 */
function buildMumbaiBuilding({ w, d, h, wallRamp, trimCol, awningA, awningB, shutterCol, stories }) {
  const g = new VoxelGrid();
  // Ground sidewalk plinth
  g.shadedBox(0, 0, 0, w - 1, d - 1, 1, RAMPS.EPS);
  // Main architectural body
  g.shadedBox(1, 2, 2, w - 2, d - 2, h - 2, wallRamp);
  // Stepped voxel roof cornice & parapet
  g.shadedBox(0, 1, h - 2, w - 1, d - 1, h - 1, [trimCol, trimCol, trimCol, trimCol]);
  g.hollowBox(1, 2, h, w - 2, d - 2, h + 1, 1, wallRamp, ['+z']);

  // Ground-floor storefront awning (front -Y face)
  for (let x = 2; x <= w - 3; x++) {
    const col = Math.floor(x / 2) % 2 === 0 ? awningA : awningB;
    g.set(x, 1, 7, col);
    g.set(x, 0, 6, col);
  }
  // Storefront glass & warm interior glow
  g.box(3, 2, 2, w - 4, 2, 5, C.GLASS_HI);
  g.box(4, 3, 2, w - 5, 3, 4, C.WARM_GLOW);

  // Upper stories: recessed shuttered windows & balconies
  const floorH = Math.floor((h - 10) / stories);
  for (let s = 0; s < stories; s++) {
    const z0 = 9 + s * floorH;
    // Floor stringcourse molding
    g.box(1, 1, z0 - 1, w - 2, 1, z0 - 1, trimCol);
    for (let wx = 4; wx <= w - 7; wx += 6) {
      // Recessed window glass
      g.box(wx, 2, z0 + 1, wx + 2, 2, z0 + 4, C.GLASS);
      g.set(wx + 1, 2, z0 + 3, C.GLASS_HI);
      // Shutters
      g.box(wx - 1, 1, z0 + 1, wx - 1, 1, z0 + 4, shutterCol);
      g.box(wx + 3, 1, z0 + 1, wx + 3, 1, z0 + 4, shutterCol);
      // Balcony slab & railing
      g.box(wx - 1, 0, z0, wx + 3, 1, z0, trimCol);
      g.set(wx - 1, 0, z0 + 1, C.CHARCOAL_HI);
      g.set(wx + 3, 0, z0 + 1, C.CHARCOAL_HI);
    }
  }

  // Rooftop garden planters + AC condenser units
  g.shadedBox(3, 4, h, 8, 8, h + 1, RAMPS.WOOD);
  g.box(4, 5, h + 2, 7, 7, h + 3, C.GREEN_MID);
  g.set(5, 6, h + 4, C.GREEN_HI);
  g.set(6, 5, h + 4, C.CRIMSON_HI); // Bougainvillea accent
  g.shadedBox(w - 8, d - 8, h, w - 4, d - 4, h + 2, RAMPS.STEEL);
  g.set(w - 6, d - 6, h + 2, C.CHARCOAL_MID);

  return g;
}

/**
 * AST-53: MIDC Frozen Secondary & Reverse Firewall Annex
 * Ribbed insulated panels, rooftop condenser fans, -18C LED header, open cutaway front.
 */
function buildAST53() {
  const g = new VoxelGrid();
  const W = 54, D = 30, H = 20;
  // Concrete wash-bay drain floor & dock apron
  g.shadedBox(0, 0, 0, W - 1, D - 1, 1, RAMPS.EPS);
  // Subtle Flow B (Amber left) & Flow A (Cyan right) bay floor stripes
  g.box(4, 6, 1, 16, 22, 1, C.AMBER);
  g.box(19, 6, 1, 31, 22, 1, C.ICE_BLUE);
  // Drain grates
  for (let x = 6; x <= 48; x += 6) {
    g.box(x, 2, 1, x + 2, 3, 1, C.STEEL_SH);
  }
  // Ribbed insulated back wall (+Y), left (-X) and right (+X) walls — front (-Y) cleanly OPEN cutaway!
  g.shadedBox(0, D - 2, 2, W - 1, D - 1, H - 1, RAMPS.WHITE);
  g.shadedBox(0, 2, 2, 1, D - 1, H - 1, RAMPS.WHITE);
  g.shadedBox(W - 2, 2, 2, W - 1, D - 1, H - 1, RAMPS.WHITE);
  // Ribbed vertical panel seams & glacier cyan thermal stripe
  for (let x = 2; x < W - 2; x += 4) {
    g.box(x, D - 1, 3, x, D - 1, H - 2, C.EPS_SH);
  }
  g.box(0, D - 1, H - 4, W - 1, D - 1, H - 3, C.CYAN_MID);
  g.box(0, 2, H - 4, 1, D - 1, H - 3, C.CYAN_MID);
  g.box(W - 2, 2, H - 4, W - 1, D - 1, H - 3, C.CYAN_MID);

  // Partial top cornice beam (keeps front cutaway 100% open to view AST-33, AST-13, AST-35 inside)
  g.shadedBox(0, D - 7, H, W - 1, D - 1, H + 1, RAMPS.STEEL);
  // Two rooftop condenser fans on the back roof strip
  for (const fx of [14, 38]) {
    g.shadedBox(fx, D - 6, H + 2, fx + 6, D - 2, H + 4, RAMPS.STEEL);
    g.box(fx + 1, D - 5, H + 4, fx + 5, D - 3, H + 4, C.CHARCOAL_MID);
    g.set(fx + 3, D - 4, H + 4, C.ICE_BLUE);
  }
  // Glowing -18C LED sign on inner back wall above freezer bay
  g.box(36, D - 3, 13, 47, D - 3, 16, C.CHARCOAL_AO);
  g.box(37, D - 3, 14, 46, D - 3, 15, C.FROST);

  return g;
}

/**
 * AST-54: Sahyadri Misty Mountain Peak & Terrace Ridge (stepped rocky crags + sunlit grass + stairs)
 */
function buildAST54() {
  const g = new VoxelGrid();
  const W = 52, D = 44, H = 34;
  for (let z = 0; z < H; z++) {
    const t = z / H;
    const rx = Math.round((W / 2) * (1 - t * 0.78));
    const ry = Math.round((D / 2) * (1 - t * 0.78));
    const cx = Math.floor(W / 2) + Math.round(Math.sin(t * 2.2) * 3);
    const cy = Math.floor(D / 2);
    for (let x = cx - rx; x <= cx + rx; x++) {
      for (let y = cy - ry; y <= cy + ry; y++) {
        if (x < 0 || x >= W || y < 0 || y >= D) continue;
        const dx = (x - cx) / Math.max(1, rx);
        const dy = (y - cy) / Math.max(1, ry);
        const dist = dx * dx + dy * dy;
        const crag = Math.sin(x * 0.35) * Math.cos(y * 0.35) * 0.16;
        if (dist + crag <= 1.0) {
          // Stepped grass terrace top every 5 voxels, rocky Sahyadri cliff sides
          const isTerraceTop = z % 5 === 4 || z === H - 1;
          const isEdge = dist + crag > 0.78;
          let col = C.SOIL;
          if (isTerraceTop) col = (x + y) % 3 === 0 ? C.GREEN_HI : C.GREEN_MID;
          else if (isEdge) col = z % 2 === 0 ? C.STEEL_SH : C.SOIL;
          else col = C.GREEN_SH;
          g.set(x, y, z, col);
        }
      }
    }
  }
  // Winding stone stair steps climbing the front slope
  for (let s = 0; s < 16; s++) {
    const sx = Math.floor(W / 2) - 4 + Math.round(Math.sin(s * 0.4) * 3);
    const sy = 5 + s;
    const sz = Math.min(H - 2, Math.floor(s * 1.4));
    g.box(sx, sy, sz, sx + 2, sy + 1, sz, C.SAND_MID);
  }
  return g;
}

/**
 * AST-55: Stepped Voxel Farm Retaining Wall & Gate Arch
 */
function buildAST55() {
  const g = new VoxelGrid();
  // Stone-and-timber retaining wall along X (width 44, depth 8, height 16)
  g.shadedBox(0, 2, 0, 14, 5, 8, RAMPS.SANDSTONE);
  g.shadedBox(29, 2, 0, 43, 5, 8, RAMPS.SANDSTONE);
  // Timber fence rails atop walls
  g.shadedBox(0, 3, 9, 14, 4, 10, RAMPS.WOOD);
  g.shadedBox(29, 3, 9, 43, 4, 10, RAMPS.WOOD);
  // Gate arch columns + overhead timber/forest beam (QR-01 Custody Entry)
  g.shadedBox(14, 1, 0, 17, 6, 15, RAMPS.WOOD);
  g.shadedBox(26, 1, 0, 29, 6, 15, RAMPS.WOOD);
  g.shadedBox(13, 1, 14, 30, 6, 16, RAMPS.FOREST);
  // Crimson M2 badge on center arch beam
  g.box(19, 1, 15, 24, 1, 15, C.CRIMSON_MID);
  return g;
}

/**
 * AST-56: Kasara Ghat Viaduct Pillar & Cliffside Embankment
 */
function buildAST56() {
  const g = new VoxelGrid();
  // Stepped stone foundation
  g.shadedBox(0, 0, 0, 15, 11, 5, RAMPS.SANDSTONE);
  // Twin reinforced concrete viaduct piers
  g.shadedBox(2, 2, 6, 5, 9, 22, RAMPS.STEEL);
  g.shadedBox(10, 2, 6, 13, 9, 22, RAMPS.STEEL);
  // Cross-cap beam supporting the elevated highway deck
  g.shadedBox(0, 1, 21, 15, 10, 24, RAMPS.EPS);
  return g;
}

/**
 * AST-57: Kasara Ghat Guardrail Retaining Curve
 */
function buildAST57() {
  const g = new VoxelGrid();
  g.shadedBox(0, 0, 0, 31, 5, 5, RAMPS.SANDSTONE);
  g.shadedBox(0, 1, 6, 31, 3, 8, RAMPS.EPS);
  // Yellow/black safety chevron markings along concrete barrier
  for (let x = 2; x < 30; x += 6) {
    g.box(x, 1, 7, x + 2, 1, 8, C.AMBER);
    g.box(x + 3, 1, 7, x + 4, 1, 8, C.CHARCOAL_MID);
  }
  return g;
}

/**
 * AST-58: Marine Drive Voxel Sea-Wall, Balustrade & Coastal Palm Tree
 */
function buildAST58() {
  const g = new VoxelGrid();
  // Art-Deco sandstone sea wall & promenade coping
  g.shadedBox(0, 0, 0, 27, 7, 4, RAMPS.SANDSTONE);
  g.shadedBox(0, 0, 5, 27, 2, 6, RAMPS.EPS);
  // Iconic Marine Drive tetrapod rocks at base
  for (let x = 2; x < 26; x += 6) {
    g.shadedBox(x, 0, 0, x + 2, 1, 2, RAMPS.STEEL);
  }
  // Curved coastal palm tree on right end
  for (let z = 5; z < 21; z++) {
    const sway = Math.round(Math.sin((z - 5) * 0.14) * 2);
    g.box(20 + sway, 4, z, 21 + sway, 5, z, z % 2 === 0 ? C.WOOD_MID : C.WOOD_SH);
  }
  // Lush voxel palm fronds
  const cx = 22, cy = 4, cz = 21;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    for (let r = 1; r <= 5; r++) {
      const droop = r >= 4 ? -1 : 0;
      g.set(cx + dx * r, cy + dy * r, cz + droop, r <= 2 ? C.GREEN_HI : C.GREEN_MID);
    }
  }
  return g;
}

/**
 * AST-59: Lush Multi-Tone Sahyadri Voxel Forest Clump (3 varied trees)
 */
function buildAST59() {
  const g = new VoxelGrid();
  const trees = [
    { x: 6, y: 6, h: 16, r: 5 },
    { x: 16, y: 11, h: 20, r: 6 },
    { x: 11, y: 18, h: 14, r: 4 },
  ];
  // Mossy soil mound
  g.shadedBox(2, 2, 0, 21, 21, 1, RAMPS.GREEN);
  for (const t of trees) {
    g.box(t.x, t.y, 1, t.x + 1, t.y + 1, t.h - 5, C.WOOD_SH);
    for (let dz = -t.r; dz <= t.r; dz++) {
      for (let dx = -t.r; dx <= t.r; dx++) {
        for (let dy = -t.r; dy <= t.r; dy++) {
          if (dx * dx + dy * dy + dz * dz <= t.r * t.r + 1) {
            const col = dz > 1 ? C.GREEN_HI : dz < -1 ? C.GREEN_AO : C.GREEN_MID;
            g.set(t.x + dx, t.y + dy, t.h - 3 + dz, col);
          }
        }
      }
    }
  }
  return g;
}

/**
 * AST-60: Sahyadri Flowering Hedge & Strawberry Shrub Cluster
 */
function buildAST60() {
  const g = new VoxelGrid();
  g.shadedBox(1, 1, 0, 19, 9, 4, RAMPS.GREEN);
  g.shadedBox(3, 2, 5, 17, 8, 7, RAMPS.GREEN);
  // White blossoms & ripe crimson berry accents
  for (let x = 3; x <= 17; x += 3) {
    g.set(x, 2, 5, x % 2 === 0 ? C.WHITE : C.CRIMSON_HI);
    g.set(x + 1, 7, 6, x % 2 === 0 ? C.SAKURA : C.GREEN_MINT);
  }
  return g;
}

/**
 * AST-61: MIDC Logistics Campus Perimeter Wall, Security Booth & Bay Striping
 */
function buildAST61() {
  const g = new VoxelGrid();
  // Perimeter wall segments
  g.shadedBox(0, 2, 0, 38, 4, 7, RAMPS.EPS);
  g.box(0, 2, 6, 38, 4, 6, C.FOREST);
  // Security Gate Booth on left
  g.shadedBox(2, 1, 0, 11, 9, 12, RAMPS.WHITE);
  g.box(3, 1, 6, 10, 1, 9, C.GLASS_HI);
  g.shadedBox(1, 0, 12, 12, 10, 13, RAMPS.FOREST);
  // Yellow safety bollards
  for (const bx of [16, 24, 32]) {
    g.box(bx, 1, 0, bx, 1, 4, C.AMBER);
  }
  return g;
}

/**
 * AST-62: Voxel Highway Overhead Gantry Sign (IGATPURI -> SAMRUDDHI -> MIDC -> MUMBAI)
 */
function buildAST62() {
  const g = new VoxelGrid();
  // Twin steel truss pillars
  g.shadedBox(0, 2, 0, 3, 5, 22, RAMPS.STEEL);
  g.shadedBox(44, 2, 0, 47, 5, 22, RAMPS.STEEL);
  // Overhead steel cross-truss
  g.shadedBox(0, 2, 18, 47, 5, 21, RAMPS.STEEL);
  // Green Indian Expressway Signboard (front -Y)
  g.box(6, 1, 16, 41, 1, 22, C.FOREST);
  g.hollowBox(6, 1, 16, 41, 1, 22, 1, RAMPS.WHITE, ['+y', '-y']);
  // Crisp white pixel legend stripes simulating route arrows
  g.box(9, 1, 20, 21, 1, 20, C.WHITE);
  g.box(26, 1, 20, 38, 1, 20, C.WHITE);
  g.box(14, 1, 18, 33, 1, 18, C.AMBER);
  return g;
}

/**
 * AST-63: Mumbai Voxel Auto-Rickshaw (Iconic Black-and-Yellow)
 */
function buildAST63() {
  const g = new VoxelGrid();
  // 3 wheels (1 front, 2 rear)
  g.box(4, 1, 0, 5, 3, 2, C.CHARCOAL_AO);
  g.box(1, 11, 0, 2, 13, 2, C.CHARCOAL_AO);
  g.box(7, 11, 0, 8, 13, 2, C.CHARCOAL_AO);
  // Iconic lower yellow skirt + upper black body & canopy
  g.shadedBox(1, 2, 2, 8, 14, 5, RAMPS.AMBER);
  g.shadedBox(1, 3, 6, 8, 14, 11, RAMPS.CHARCOAL);
  // Front windshield glass & headlight
  g.box(2, 2, 6, 7, 2, 9, C.GLASS_HI);
  g.box(4, 1, 4, 5, 1, 5, C.GOLD_HI);
  // Canopy roof
  g.shadedBox(1, 4, 12, 8, 14, 13, RAMPS.AMBER);
  return g;
}

/**
 * AST-64: Arabian Sea Voxel Ferry & Harbor Sailboat
 */
function buildAST64() {
  const g = new VoxelGrid();
  // Boat hull (white + navy blue trim)
  g.shadedBox(3, 2, 0, 12, 24, 3, RAMPS.WHITE);
  g.box(4, 0, 1, 11, 2, 3, C.WHITE);
  g.box(3, 2, 2, 12, 24, 2, C.SOLAR_BLUE);
  // Passenger cabin
  g.shadedBox(4, 8, 4, 11, 19, 8, RAMPS.WHITE);
  g.box(4, 9, 6, 11, 18, 7, C.GLASS_HI);
  g.shadedBox(4, 8, 9, 11, 19, 9, RAMPS.CRIMSON);
  // Mast & crisp white triangular sail
  g.box(7, 11, 10, 8, 11, 22, C.WOOD_MID);
  for (let z = 11; z <= 21; z++) {
    const span = Math.max(1, Math.round((22 - z) * 0.7));
    g.box(7, 12, z, 7, 12 + span, z, C.WHITE);
  }
  return g;
}

const SPECS = [
  {
    id: 'AST-49',
    slug: 'mumbai_building_sandstone',
    title: 'Mumbai Sunlit Sandstone Apartment',
    scale: 0.22,
    zone: 'Zone 5 Mumbai',
    grid: buildMumbaiBuilding({ w: 28, d: 22, h: 32, wallRamp: RAMPS.SANDSTONE, trimCol: C.CREAM, awningA: C.CRIMSON_MID, awningB: C.WHITE, shutterCol: C.FOREST, stories: 2 }),
  },
  {
    id: 'AST-50',
    slug: 'mumbai_building_terracotta',
    title: 'Mumbai Blush Terracotta Corner Block',
    scale: 0.22,
    zone: 'Zone 5 Mumbai',
    grid: buildMumbaiBuilding({ w: 26, d: 20, h: 28, wallRamp: RAMPS.WOOD, trimCol: C.CREAM, awningA: C.AMBER, awningB: C.WHITE, shutterCol: C.TEAL_SH, stories: 2 }),
  },
  {
    id: 'AST-51',
    slug: 'mumbai_building_cream',
    title: 'Mumbai Pale Cream Heritage Flats',
    scale: 0.22,
    zone: 'Zone 5 Mumbai',
    grid: buildMumbaiBuilding({ w: 30, d: 22, h: 36, wallRamp: RAMPS.CREAM, trimCol: C.SAND_MID, awningA: C.FOREST, awningB: C.WHITE, shutterCol: C.CRIMSON_SH, stories: 3 }),
  },
  {
    id: 'AST-52',
    slug: 'mumbai_building_artdeco',
    title: 'Colaba Art-Deco Marine Drive Apartment',
    scale: 0.22,
    zone: 'Zone 5 Mumbai',
    grid: buildMumbaiBuilding({ w: 28, d: 22, h: 34, wallRamp: RAMPS.EPS, trimCol: C.CYAN_MID, awningA: C.CYAN_MID, awningB: C.WHITE, shutterCol: C.SOLAR_BLUE, stories: 3 }),
  },
  { id: 'AST-53', slug: 'midc_frozen_reverse_annex', title: 'MIDC Frozen Secondary & Reverse Firewall Annex', scale: 0.22, zone: 'Zone 6 Cold Annex', grid: buildAST53() },
  { id: 'AST-54', slug: 'sahyadri_misty_peak', title: 'Sahyadri Misty Mountain Peak & Terrace Ridge', scale: 0.38, zone: 'Zones 1-3 Sahyadri', grid: buildAST54() },
  { id: 'AST-55', slug: 'farm_retaining_wall_arch', title: 'Stepped Voxel Farm Retaining Wall & Gate Arch', scale: 0.22, zone: 'Zone 1-2 Boundary', grid: buildAST55() },
  { id: 'AST-56', slug: 'kasara_viaduct_pillar', title: 'Kasara Ghat Viaduct Pillar', scale: 0.24, zone: 'Zone 3 Kasara Ghat', grid: buildAST56() },
  { id: 'AST-57', slug: 'kasara_guardrail_curve', title: 'Kasara Ghat Guardrail Retaining Curve', scale: 0.22, zone: 'Zone 3 Kasara Ghat', grid: buildAST57() },
  { id: 'AST-58', slug: 'marine_drive_seawall_palm', title: 'Marine Drive Sea-Wall & Palm Tree', scale: 0.24, zone: 'Zone 5 Waterfront', grid: buildAST58() },
  { id: 'AST-59', slug: 'sahyadri_forest_clump', title: 'Sahyadri Multi-Tone Voxel Forest Clump', scale: 0.24, zone: 'Zones 1-3 Slopes', grid: buildAST59() },
  { id: 'AST-60', slug: 'sahyadri_flowering_hedge', title: 'Sahyadri Flowering Hedge & Shrub', scale: 0.16, zone: 'Zones 1-3 Slopes', grid: buildAST60() },
  { id: 'AST-61', slug: 'midc_perimeter_security', title: 'MIDC Perimeter Wall & Security Booth', scale: 0.22, zone: 'Zone 4 MIDC', grid: buildAST61() },
  { id: 'AST-62', slug: 'highway_overhead_sign', title: 'Highway Overhead Gantry Sign', scale: 0.22, zone: 'Zone 3 Samruddhi', grid: buildAST62() },
  { id: 'AST-63', slug: 'mumbai_auto_rickshaw', title: 'Mumbai Black-and-Yellow Auto-Rickshaw', scale: 0.14, zone: 'Zone 5 Mumbai', grid: buildAST63() },
  { id: 'AST-64', slug: 'arabian_sea_ferry', title: 'Arabian Sea Voxel Ferry & Sailboat', scale: 0.22, zone: 'Zone 5 Arabian Sea', grid: buildAST64() },
];

async function main() {
  console.log(`[generate-voxel-assets] Compiling ${SPECS.length} Froxel assets (AST-49..AST-64)...`);
  for (const spec of SPECS) {
    const meta = compileAsset({
      ...spec,
      batch: 8,
      samples: 16,
      width: 320,
      height: 320,
    });
    const srcOpt = path.join(EXPORTS_DIR, path.basename(meta.files.optGlb));
    const dstOpt = path.join(PUBLIC_MODELS_DIR, path.basename(meta.files.optGlb));
    fs.copyFileSync(srcOpt, dstOpt);
  }
  console.log('[generate-voxel-assets] ALL 16 NEW ASSETS (AST-49..64) GENERATED & COPIED TO public/models/!');
}

main().catch((err) => {
  console.error('[generate-voxel-assets] FAILED:', err);
  process.exit(1);
});
