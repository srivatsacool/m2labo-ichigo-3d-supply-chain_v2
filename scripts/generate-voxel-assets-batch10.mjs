/**
 * M2Labo Bharat — Batch 10 Froxel Voxel Asset Generator (AST-65 through AST-76)
 * Reuses the exact Froxel v0.4.0 greedy-mesher + baked hemisphere AO + gltf-transform
 * meshopt+webp pipeline so AST-65..76 match AST-01..64 seamlessly (<= 80 KB each).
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
 * AST-65: 5-Star Mumbai Hotel Kitchen Receiving Dock & Service Canopy
 */
function buildAST65() {
  const g = new VoxelGrid();
  const W = 38, D = 24, H = 30;
  // Sandstone paved receiving plinth
  g.shadedBox(0, 0, 0, W - 1, D - 1, 1, RAMPS.EPS);
  // Warm sandstone/cream grand hotel facade
  g.shadedBox(2, 4, 2, W - 3, D - 2, H - 3, RAMPS.SANDSTONE);
  // Brass/gold cornice bands
  g.box(1, 3, 10, W - 2, D - 1, 11, C.BRASS);
  g.box(1, 3, H - 3, W - 2, D - 1, H - 2, C.GOLD_SH);
  // Rooftop parapet & hotel crown signage
  g.hollowBox(2, 4, H - 1, W - 3, D - 2, H + 1, 1, RAMPS.CREAM, ['+z']);
  g.box(12, 3, H - 1, 25, 3, H + 1, C.CRIMSON_MID);
  g.box(14, 3, H, 23, 3, H, C.GOLD_HI);

  // Recessed arched service bay on left-center (x = 5..18)
  g.box(5, 4, 2, 18, 6, 8, C.CHARCOAL_AO);
  // Steel roll-up service door (half open showing warm kitchen glow inside)
  g.box(6, 5, 5, 17, 5, 8, C.STEEL_MID);
  g.box(6, 6, 2, 17, 6, 5, C.WARM_GLOW);
  // Service bay canopy projecting forward (-Y)
  g.shadedBox(4, 0, 9, 19, 4, 10, RAMPS.FOREST);
  g.box(4, 0, 9, 19, 0, 9, C.GOLD_HI);
  // Stainless-steel receiving pass table & red service bell right in front of bay
  g.shadedBox(8, 1, 2, 15, 3, 4, RAMPS.STEEL);
  g.set(14, 2, 5, C.CRIMSON_HI); // Service bell
  g.set(10, 2, 5, C.CRIMSON_MID); // Sample berry punnet

  // Right-side hotel lobby arch & warm glowing windows
  g.box(23, 4, 2, 31, 4, 7, C.GLASS_HI);
  g.box(24, 5, 2, 30, 5, 6, C.WARM_GLOW);
  g.shadedBox(22, 1, 8, 32, 4, 9, RAMPS.CRIMSON);

  // Upper guest suites with glowing warm evening windows
  for (const z0 of [14, 21]) {
    for (let wx = 5; wx <= W - 9; wx += 7) {
      g.box(wx, 4, z0, wx + 3, 4, z0 + 4, C.GLASS_HI);
      g.box(wx + 1, 5, z0 + 1, wx + 2, 5, z0 + 3, C.WARM_GLOW);
      g.box(wx - 1, 3, z0 - 1, wx + 4, 3, z0 - 1, C.CREAM);
    }
  }
  return g;
}

/**
 * Helper: Modern Mumbai Coastal Residential Society Tower (AST-66 Terracotta / AST-67 Mint)
 */
function buildSocietyTower({ w, d, h, wallRamp, accentCol, balconyCol, stories }) {
  const g = new VoxelGrid();
  // Ground plinth & landscaped podium
  g.shadedBox(0, 0, 0, w - 1, d - 1, 1, RAMPS.EPS);
  g.box(2, 0, 2, 5, 1, 2, C.GREEN_MID);
  g.box(w - 6, 0, 2, w - 3, 1, 2, C.GREEN_MID);
  g.set(3, 0, 3, C.CRIMSON_HI);
  g.set(w - 4, 0, 3, C.SAKURA);

  const midX = Math.floor(w / 2);

  // Tower body with warm plinth & corner architectural pilasters
  g.shadedBox(2, 3, 2, w - 3, d - 2, h - 2, wallRamp);
  g.box(2, 2, 2, 3, 3, h - 2, accentCol);
  g.box(w - 4, 2, 2, w - 3, 3, h - 2, accentCol);
  g.box(midX - 1, 2, 8, midX, 3, h - 2, accentCol);

  // Roof cornice + penthouse pergola + rooftop water tank & solar panels
  g.shadedBox(1, 2, h - 2, w - 2, d - 1, h - 1, [accentCol, accentCol, accentCol, C.WHITE]);
  g.hollowBox(2, 3, h, w - 3, d - 2, h + 1, 1, RAMPS.CREAM, ['+z']);
  g.shadedBox(4, 6, h, 9, 11, h + 4, RAMPS.STEEL); // Overhead water tank
  g.shadedBox(w - 11, 6, h, w - 5, 11, h + 1, RAMPS.SOLAR); // Rooftop solar array

  // Ground-floor society lobby striped awning, portico & warm glass doors
  g.shadedBox(midX - 5, 0, 6, midX + 4, 3, 7, RAMPS.CREAM);
  for (let ax = midX - 5; ax <= midX + 4; ax++) {
    g.box(ax, 0, 6, ax, 1, 6, ax % 2 === 0 ? accentCol : C.WHITE);
  }
  g.box(midX - 3, 3, 2, midX + 2, 3, 5, C.GLASS_HI);
  g.box(midX - 2, 4, 2, midX + 1, 4, 4, C.WARM_GLOW);
  // Courtyard corner planters flanking lobby
  g.shadedBox(2, 1, 2, 4, 2, 3, RAMPS.SANDSTONE);
  g.box(2, 1, 4, 4, 2, 4, C.GREEN_HI);
  g.shadedBox(w - 5, 1, 2, w - 3, 2, 3, RAMPS.SANDSTONE);
  g.box(w - 5, 1, 4, w - 3, 2, 4, C.GREEN_HI);

  // Upper residential floors with recessed shadow interiors, mullions, balconies & side windows
  const floorH = Math.floor((h - 10) / stories);
  for (let s = 0; s < stories; s++) {
    const z0 = 9 + s * floorH;
    g.box(2, 2, z0 - 1, w - 3, 2, z0 - 1, accentCol);
    for (let wx = 4; wx <= w - 8; wx += 8) {
      // Recessed window frame + vertical mullion divider
      g.box(wx, 3, z0 + 1, wx + 4, 3, z0 + 4, C.CHARCOAL_AO);
      g.box(wx + 1, 3, z0 + 1, wx + 3, 3, z0 + 4, C.GLASS_HI);
      g.box(wx + 2, 3, z0 + 1, wx + 2, 3, z0 + 4, accentCol);
      g.box(wx + 1, 4, z0 + 2, wx + 3, 4, z0 + 3, C.WARM_GLOW);
      // Deeper projecting sun-shaded balcony + crisp glass railing + potted shrubs
      g.box(wx - 1, 0, z0, wx + 5, 2, z0, balconyCol);
      g.box(wx - 1, 0, z0 + 1, wx + 5, 0, z0 + 1, C.GLASS);
      g.box(wx - 1, 0, z0 + 2, wx + 5, 0, z0 + 2, accentCol);
      g.set(wx, 1, z0 + 1, C.GREEN_HI);
      g.set(wx + 4, 1, z0 + 1, C.GREEN_MID);
    }
    // Side facade recessed windows (-X and +X) so angled views never see blank boxes
    for (const sy of [6, 12]) {
      g.box(2, sy, z0 + 1, 2, sy + 3, z0 + 4, C.GLASS_HI);
      g.box(3, sy + 1, z0 + 2, 3, sy + 2, z0 + 3, C.WARM_GLOW);
      g.box(w - 3, sy, z0 + 1, w - 3, sy + 3, z0 + 4, C.GLASS_HI);
      g.box(w - 4, sy + 1, z0 + 2, w - 4, sy + 2, z0 + 3, C.WARM_GLOW);
    }
  }
  return g;
}

/**
 * AST-68: Mumbai Residential Society Security Gatehouse, Portico & Parcel Bench
 */
function buildAST68() {
  const g = new VoxelGrid();
  // Paved gate apron
  g.shadedBox(0, 0, 0, 27, 15, 1, RAMPS.EPS);
  // Cream plaster security guard cabin (left) with mullion & awning
  g.shadedBox(2, 3, 2, 11, 11, 11, RAMPS.CREAM);
  g.box(3, 3, 6, 10, 3, 9, C.GLASS_HI);
  g.box(6, 3, 6, 7, 3, 9, C.STEEL_SH);
  g.box(4, 4, 6, 9, 4, 8, C.WARM_GLOW);
  // Overhanging forest-green striped canopy roof across drop-off lane
  g.shadedBox(1, 2, 12, 26, 12, 13, RAMPS.FOREST);
  for (let ax = 1; ax <= 26; ax++) {
    g.box(ax, 2, 12, ax, 2, 12, ax % 3 === 0 ? C.AMBER : C.CREAM);
  }
  // Hanging gatehouse drop-off lantern
  g.box(16, 4, 11, 17, 5, 11, C.WARM_GLOW);
  // Right support pillar + sandstone courtyard planters
  g.shadedBox(23, 4, 2, 25, 10, 11, RAMPS.SANDSTONE);
  g.shadedBox(0, 1, 2, 1, 3, 4, RAMPS.SANDSTONE);
  g.box(0, 1, 5, 1, 3, 5, C.GREEN_HI);
  g.shadedBox(25, 1, 2, 27, 3, 4, RAMPS.SANDSTONE);
  g.box(25, 1, 5, 27, 3, 5, C.GREEN_MID);
  // Timber parcel bench & society noticeboard
  g.shadedBox(14, 9, 2, 21, 11, 4, RAMPS.WOOD);
  g.box(15, 11, 5, 20, 11, 8, C.FOREST);
  g.box(16, 11, 6, 19, 11, 7, C.CREAM);
  // Safety yellow/black bollards
  for (const bx of [13, 21]) {
    g.box(bx, 2, 2, bx, 2, 5, C.AMBER);
    g.set(bx, 2, 5, C.CHARCOAL_AO);
  }
  return g;
}

/**
 * AST-69: Andheri MIDC Neighboring Industrial Logistics Warehouse
 */
function buildAST69() {
  const g = new VoxelGrid();
  const W = 44, D = 26, H = 20;
  g.shadedBox(0, 0, 0, W - 1, D - 1, 1, RAMPS.ASPHALT);
  g.shadedBox(2, 2, 2, W - 3, D - 3, H - 4, RAMPS.EPS);
  // Corporate slate-blue stripe
  g.box(2, 2, H - 6, W - 3, D - 3, H - 5, C.SOLAR_BLUE);
  // Sawtooth industrial skylight roof
  for (let x = 2; x < W - 4; x += 10) {
    for (let step = 0; step < 5; step++) {
      g.box(x + step, 2, H - 3 + step, x + 9, D - 3, H - 3 + step, C.STEEL_MID);
    }
    g.box(x, 3, H - 3, x, D - 4, H + 1, C.GLASS_HI);
  }
  // 3 Loading shutter bays on front (-Y)
  for (const bx of [6, 18, 30]) {
    g.box(bx, 2, 2, bx + 7, 2, 9, C.STEEL_SH);
    g.box(bx + 1, 1, 10, bx + 6, 1, 10, C.AMBER);
  }
  return g;
}

/**
 * AST-70: Andheri MIDC Elevated Concrete Water Tower & Factory Rooftop Silhouette
 */
function buildAST70() {
  const g = new VoxelGrid();
  // Factory shed base
  g.shadedBox(0, 0, 0, 31, 23, 12, RAMPS.STEEL);
  g.box(3, 0, 7, 28, 0, 9, C.GLASS);
  g.box(3, 23, 7, 28, 23, 9, C.GLASS);
  // 4 concrete tower columns rising from roof
  for (const [cx, cy] of [[10, 7], [20, 7], [10, 15], [20, 15]]) {
    g.shadedBox(cx, cy, 13, cx + 1, cy + 1, 25, RAMPS.EPS);
  }
  // Cross-braces
  g.box(10, 7, 19, 21, 7, 19, C.EPS_SH);
  g.box(10, 16, 19, 21, 16, 19, C.EPS_SH);
  // Elevated cylindrical/octagonal water tank
  g.cylinderZ(15.5, 11.5, 25, 33, 6.5, RAMPS.WHITE);
  g.box(9, 10, 29, 22, 13, 30, C.CYAN_MID);
  g.cylinderZ(15.5, 11.5, 34, 35, 5.5, RAMPS.STEEL);
  return g;
}

/**
 * AST-71: Sleek Elevated Mumbai Metro Coach (oriented along +X for clean viaduct runs)
 */
function buildAST71() {
  const g = new VoxelGrid();
  // Dark bogie & undercarriage (length 32 along X, width 10 along Y)
  g.shadedBox(2, 2, 0, 29, 7, 2, RAMPS.CHARCOAL);
  g.box(5, 1, 0, 8, 8, 2, C.CHARCOAL_AO);
  g.box(23, 1, 0, 26, 8, 2, C.CHARCOAL_AO);
  // Aerodynamic silver-white coach body
  g.shadedBox(1, 1, 3, 30, 8, 10, RAMPS.WHITE);
  // Tapered nose & tail
  g.shadedBox(0, 2, 3, 1, 7, 8, RAMPS.WHITE);
  g.shadedBox(30, 2, 3, 31, 7, 8, RAMPS.WHITE);
  // Vibrant Mumbai Metro coastal blue + cyan livery stripe
  g.box(1, 1, 4, 30, 8, 5, C.CYAN_MID);
  g.box(0, 2, 4, 31, 7, 4, C.SOLAR_BLUE);
  // Panoramic tinted windows along both sides (-Y and +Y) + front cab glass
  for (let wx = 4; wx <= 25; wx += 4) {
    g.box(wx, 1, 6, wx + 2, 1, 8, C.GLASS_HI);
    g.box(wx, 8, 6, wx + 2, 8, 8, C.GLASS_HI);
  }
  g.box(0, 3, 6, 0, 6, 8, C.GLASS_HI);
  g.box(31, 3, 6, 31, 6, 8, C.GLASS_HI);
  // Headlights / taillights
  g.set(0, 2, 3, C.GOLD_HI);
  g.set(0, 7, 3, C.GOLD_HI);
  g.set(31, 2, 3, C.LED_RED);
  g.set(31, 7, 3, C.LED_RED);
  // Rooftop AC pods
  g.shadedBox(7, 3, 11, 12, 6, 12, RAMPS.STEEL);
  g.shadedBox(19, 3, 11, 24, 6, 12, RAMPS.STEEL);
  return g;
}

/**
 * AST-72: Distant Bandra / BKC Tiered Coastal High-Rise
 */
function buildAST72() {
  const g = new VoxelGrid();
  // Podium
  g.shadedBox(0, 0, 0, 23, 21, 8, RAMPS.SANDSTONE);
  // Lower tower shaft
  g.shadedBox(3, 3, 9, 20, 18, 34, RAMPS.CREAM);
  // Glass curtain wall bands
  for (let z = 11; z <= 32; z += 4) {
    g.box(4, 3, z, 19, 18, z + 1, C.GLASS);
  }
  // Upper setback crown
  g.shadedBox(6, 5, 35, 17, 16, 48, RAMPS.WHITE);
  for (let z = 37; z <= 45; z += 4) {
    g.box(7, 5, z, 16, 16, z + 1, C.GLASS_HI);
  }
  // Spire
  g.box(11, 10, 49, 12, 11, 55, C.STEEL_HI);
  g.set(11, 10, 56, C.LED_RED);
  return g;
}

/**
 * AST-73: Distant Worli Sea-Face Twin-Crown Residential Tower
 */
function buildAST73() {
  const g = new VoxelGrid();
  g.shadedBox(0, 0, 0, 25, 19, 6, RAMPS.EPS);
  // Left & Right twin shafts linked by skybridge
  g.shadedBox(2, 3, 7, 10, 16, 42, RAMPS.CREAM);
  g.shadedBox(15, 3, 7, 23, 16, 46, RAMPS.CREAM);
  g.shadedBox(10, 6, 26, 15, 13, 29, RAMPS.GLASS);
  // Sky-glass window bands
  for (let z = 10; z <= 40; z += 4) {
    g.box(3, 3, z, 9, 16, z + 1, C.GLASS_HI);
    g.box(16, 3, z, 22, 16, z + 1, C.GLASS_HI);
  }
  // Crown terraces
  g.shadedBox(3, 4, 43, 9, 15, 45, RAMPS.SANDSTONE);
  g.shadedBox(16, 4, 47, 22, 15, 49, RAMPS.SANDSTONE);
  return g;
}

/**
 * AST-74: Mumbai Street Furniture Pack (BEST Bus Shelter + Striped Café Umbrella & Bistro Table + Planter)
 */
function buildAST74() {
  const g = new VoxelGrid();
  // Sidewalk paving base
  g.shadedBox(0, 0, 0, 29, 15, 1, RAMPS.CREAM);
  // Left: Red-and-Cream BEST Bus Stop Shelter (x = 1..15)
  g.shadedBox(2, 10, 2, 14, 13, 10, RAMPS.CRIMSON);
  g.box(3, 10, 3, 13, 12, 8, C.GLASS_HI);
  g.shadedBox(1, 5, 11, 15, 13, 12, RAMPS.CRIMSON);
  g.box(4, 11, 12, 12, 11, 12, C.AMBER);
  g.shadedBox(3, 7, 2, 12, 9, 4, RAMPS.STEEL); // Waiting bench
  // Right: Café Bistro Table + Striped Umbrella (x = 18..27)
  g.box(22, 6, 2, 23, 7, 4, C.WOOD_SH);
  g.box(20, 4, 5, 25, 9, 5, C.WHITE); // Table top
  g.box(22, 6, 6, 23, 7, 11, C.WOOD_MID); // Umbrella pole
  for (let dx = -4; dx <= 4; dx++) {
    for (let dy = -4; dy <= 4; dy++) {
      if (dx * dx + dy * dy <= 18) {
        const stripe = Math.abs(dx + dy) % 2 === 0 ? C.CRIMSON_MID : C.WHITE;
        const dz = Math.abs(dx) + Math.abs(dy) > 4 ? 11 : 12;
        g.set(22 + dx, 6 + dy, dz, stripe);
      }
    }
  }
  // Bougainvillea planter box
  g.shadedBox(16, 2, 2, 19, 5, 4, RAMPS.SANDSTONE);
  g.box(16, 2, 5, 19, 5, 6, C.GREEN_MID);
  g.set(17, 3, 7, C.SAKURA);
  g.set(18, 4, 7, C.CRIMSON_HI);
  return g;
}

/**
 * AST-75: Sahyadri Rural Farmhouse & Electric Transmission Pylon
 */
function buildAST75() {
  const g = new VoxelGrid();
  // Stone terrace base
  g.shadedBox(0, 0, 0, 33, 21, 2, RAMPS.SANDSTONE);
  // Whitewashed farmhouse (left)
  g.shadedBox(2, 4, 3, 17, 16, 11, RAMPS.CREAM);
  g.box(5, 4, 3, 8, 4, 8, C.WOOD_SH); // Timber door
  g.box(11, 4, 6, 14, 4, 8, C.WARM_GLOW); // Warm window
  // Pitched terracotta tile roof
  for (let step = 0; step < 5; step++) {
    g.box(1 + step, 3 + step, 12 + step, 18 - step, 17 - step, 12 + step, step % 2 === 0 ? C.CRIMSON_SH : C.WOOD_MID);
  }
  // Electric transmission steel lattice pylon (right, x = 23..31)
  g.shadedBox(24, 7, 3, 25, 8, 22, RAMPS.STEEL);
  g.shadedBox(29, 7, 3, 30, 8, 22, RAMPS.STEEL);
  g.shadedBox(24, 12, 3, 25, 13, 22, RAMPS.STEEL);
  g.shadedBox(29, 12, 3, 30, 13, 22, RAMPS.STEEL);
  g.box(24, 7, 10, 30, 13, 10, C.STEEL_MID);
  g.box(24, 7, 17, 30, 13, 17, C.STEEL_MID);
  g.box(21, 9, 21, 33, 11, 22, C.STEEL_HI); // Cross-arm
  g.box(23, 9, 23, 31, 11, 26, C.STEEL_MID); // Top spire
  return g;
}

/**
 * AST-76: Detailed 3D Handheld Smartphone + QR Scanner Prop
 */
function buildAST76() {
  const g = new VoxelGrid();
  // Slim matte-charcoal phone body (7 x 2 x 13)
  g.shadedBox(0, 0, 0, 6, 1, 12, RAMPS.CHARCOAL);
  // Bright glowing QR viewfinder screen on front (-Y)
  g.box(1, 0, 1, 5, 0, 11, C.LED_GREEN);
  // Crisp white QR corner reticle brackets inside viewfinder
  g.set(1, 0, 10, C.WHITE);
  g.set(5, 0, 10, C.WHITE);
  g.set(1, 0, 2, C.WHITE);
  g.set(5, 0, 2, C.WHITE);
  g.box(2, 0, 5, 4, 0, 7, C.FROST);
  // Rear camera bump on back (+Y)
  g.box(1, 1, 9, 3, 1, 11, C.STEEL_SH);
  g.set(2, 1, 10, C.ICE_BLUE);
  return g;
}

const SPECS = [
  { id: 'AST-65', slug: 'mumbai_hotel_kitchen_dock', title: '5-Star Mumbai Hotel Kitchen Receiving Dock', scale: 0.22, zone: 'Zone 5B2B Mumbai', grid: buildAST65() },
  {
    id: 'AST-66',
    slug: 'mumbai_society_tower_terracotta',
    title: 'Mumbai Residential Society Tower A (Terracotta)',
    scale: 0.22,
    zone: 'Zone 5B2C Mumbai',
    grid: buildSocietyTower({ w: 26, d: 20, h: 36, wallRamp: RAMPS.WOOD, accentCol: C.CREAM, balconyCol: C.SAND_MID, stories: 3 }),
  },
  {
    id: 'AST-67',
    slug: 'mumbai_society_tower_mint',
    title: 'Mumbai Residential Society Tower B (Mint)',
    scale: 0.22,
    zone: 'Zone 5B2C Mumbai',
    grid: buildSocietyTower({ w: 26, d: 20, h: 38, wallRamp: RAMPS.CREAM, accentCol: C.TEAL_MID, balconyCol: C.EPS_HI, stories: 3 }),
  },
  { id: 'AST-68', slug: 'society_gatehouse_portico', title: 'Mumbai Society Security Gatehouse & Portico', scale: 0.16, zone: 'Zone 5B2C Mumbai', grid: buildAST68() },
  { id: 'AST-69', slug: 'midc_neighbor_warehouse', title: 'Andheri MIDC Neighboring Logistics Warehouse', scale: 0.26, zone: 'Backdrop MIDC', grid: buildAST69() },
  { id: 'AST-70', slug: 'midc_water_tower_factory', title: 'Andheri MIDC Water Tower & Factory Silhouette', scale: 0.26, zone: 'Backdrop MIDC', grid: buildAST70() },
  { id: 'AST-71', slug: 'mumbai_metro_viaduct_train', title: 'Elevated Mumbai Metro Coach', scale: 0.20, zone: 'Backdrop Metro', grid: buildAST71() },
  { id: 'AST-72', slug: 'bandra_worli_highrise_a', title: 'Bandra BKC Tiered Coastal High-Rise', scale: 0.30, zone: 'Backdrop Skyline', grid: buildAST72() },
  { id: 'AST-73', slug: 'bandra_worli_highrise_b', title: 'Worli Sea-Face Twin-Crown Tower', scale: 0.30, zone: 'Backdrop Skyline', grid: buildAST73() },
  { id: 'AST-74', slug: 'mumbai_street_furniture', title: 'Mumbai Street Furniture Pack (BEST Stop + Café)', scale: 0.10, zone: 'Zone 5 Street', grid: buildAST74() },
  { id: 'AST-75', slug: 'sahyadri_farmhouse_pylon', title: 'Sahyadri Rural Farmhouse & Transmission Pylon', scale: 0.24, zone: 'Backdrop Sahyadri', grid: buildAST75() },
  { id: 'AST-76', slug: 'handheld_smartphone_qr', title: '3D Handheld Smartphone + QR Scanner Prop', scale: 0.025, zone: 'Player Prop', grid: buildAST76() },
];

async function main() {
  const onlyArg = process.argv.find((arg) => arg.startsWith('--only='));
  const onlySet = onlyArg
    ? new Set(
        onlyArg
          .replace('--only=', '')
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      )
    : null;
  const targets = onlySet ? SPECS.filter((s) => onlySet.has(s.id.toUpperCase())) : SPECS;

  console.log(`[generate-voxel-assets-batch10] Compiling ${targets.length} Froxel assets...`);
  for (const spec of targets) {
    const meta = compileAsset({
      ...spec,
      batch: 10,
      samples: 16,
      width: 320,
      height: 320,
    });
    const srcOpt = path.join(EXPORTS_DIR, path.basename(meta.files.optGlb));
    const dstOpt = path.join(PUBLIC_MODELS_DIR, path.basename(meta.files.optGlb));
    fs.copyFileSync(srcOpt, dstOpt);
    const sizeKb = (fs.statSync(dstOpt).size / 1024).toFixed(1);
    console.log(`  -> ${spec.id} (${path.basename(dstOpt)}): ${sizeKb} KB`);
  }
  console.log('[generate-voxel-assets-batch10] COMPLETED!');
}

main().catch((err) => {
  console.error('[generate-voxel-assets-batch10] FAILED:', err);
  process.exit(1);
});
