import * as THREE from 'three';
import { SSOT, getGateByCode, getHubByCode } from './ssot';

export type LandmarkKind =
  | 'farm'
  | 'strawberries'
  | 'qr_pedestal'
  | 'precool'
  | 'truck'
  | 'cold_storage'
  | 'packing_desk'
  | 'value_add'
  | 'rider'
  | 'b2b_horeca'
  | 'b2c_milkrun'
  | 'return_truck'
  | 'firewall';

export type FlowViewMode = 'material' | 'info' | 'combined';
export type CameraMode = 'overview' | 'follow' | 'cutaway' | 'fps';

export interface ZoneCameraPreset {
  index: number;
  id: string;
  zoneLabel: string;
  stageId: string;
  primaryGate: string;
  shortTitle: string;
  subtitle: string;
  cameraPos: [number, number, number];
  target: [number, number, number];
  landmarkFocus: LandmarkKind;
  tempReadout: string;
}

export interface InspectorTarget {
  kind: LandmarkKind;
  title: string;
  zoneLabel: string;
  gateCode?: string;
  assetIds: string[];
  summary: string;
  metrics: Array<{ label: string; value: string; tone?: 'green' | 'red' | 'blue' | 'amber' }>;
  rules: string[];
}

/**
 * True 3-Tier Stepped-Voxel Elevation Constants:
 * - Tier 1 Igatpuri Plateau: y = +14.0m
 * - Tier 2 Andheri MIDC Campus: y = +3.0m
 * - Tier 3 Mumbai Coastal Grid: y = +0.5m
 * - Tier 4 Endless Arabian Sea: y = 0.0m
 */
export const TIER_Y = {
  IGATPURI: 14.0,
  MIDC: 3.0,
  MUMBAI: 0.5,
  SEA: 0.0,
} as const;

export const OVERVIEW_CAMERA: { pos: [number, number, number]; target: [number, number, number] } = {
  pos: [8, 36, 72],
  target: [10, 5.5, -2],
};

export const WORLD_SUB_CAMERAS = {
  waterfall: {
    pos: [-5.5, 14.2, 1.5] as [number, number, number],
    target: [-14.5, 6.2, -14.5] as [number, number, number],
  },
  connector: {
    pos: [37.5, 13.5, 21.5] as [number, number, number],
    target: [40.5, 2.2, 2.2] as [number, number, number],
  },
  apolloBunder: {
    pos: [64.0, 13.5, 8.5] as [number, number, number],
    target: [75.5, 3.2, -13.5] as [number, number, number],
  },
  b2bHoreca: {
    pos: [57.5, 13.5, 10.5] as [number, number, number],
    target: [57.5, 2.4, -8.5] as [number, number, number],
  },
  b2cMilkRun: {
    pos: [59.5, 16.2, -2.5] as [number, number, number],
    target: [60.2, 2.2, 14.5] as [number, number, number],
  },
  marineDrive: {
    pos: [94.0, 14.0, 26.0] as [number, number, number],
    target: [75.0, 2.5, -2.0] as [number, number, number],
  },
} as const;

/**
 * Six connected zones along the 3-tier elevation corridor.
 * Thermal readouts locked strictly to M2L-ERP-MASTER-2026 physics (zero corrupted values).
 */
export const WORLD_ZONES: ZoneCameraPreset[] = [
  {
    index: 0,
    id: 'zone-01-farm',
    zoneLabel: 'ZONE 01 — IGATPURI PLATEAU FARM',
    stageId: SSOT.stages[0]?.id ?? 'STG-01',
    primaryGate: 'QR-L1',
    shortTitle: 'Igatpuri Farm',
    subtitle: 'HiMedia hydroponic polyhouses outside AST-55 custody wall (y=+14m)',
    cameraPos: [-56, 31, 22],
    target: [-52, 16, -3],
    landmarkFocus: 'farm',
    tempReadout: '18.4°C',
  },
  {
    index: 1,
    id: 'zone-02-precool',
    zoneLabel: 'ZONE 02 — PRE-COOL & IGATPURI EXIT GATE',
    stageId: SSOT.stages[1]?.id ?? 'STG-02',
    primaryGate: 'QR-04',
    shortTitle: 'Pre-Cool & Exit Gate',
    subtitle: `Pre-cool ≤ ${SSOT.hardGates.precoolMaxC}°C · QR-04 + FASTag > ₹${SSOT.hardGates.fastagMinInr.toLocaleString('en-IN')} hard dispatch gate`,
    cameraPos: [-32, 26, 20],
    target: [-32, 15.2, 1.5],
    landmarkFocus: 'precool',
    tempReadout: '4.2°C',
  },
  {
    index: 2,
    id: 'zone-03-kasara',
    zoneLabel: 'ZONE 03 — KASARA GHAT · 5.0°C TRANSIT',
    stageId: SSOT.stages[2]?.id ?? 'STG-03',
    primaryGate: 'GPS-5°C',
    shortTitle: 'Kasara Ghat Transit',
    subtitle: `Elevated viaduct gorge & Samruddhi tunnel · Auto toll plaza (-₹150) · 4.9°C hold`,
    cameraPos: [-8, 24, 24],
    target: [-8, 7.5, -4],
    landmarkFocus: 'truck',
    tempReadout: '4.9°C',
  },
  {
    index: 3,
    id: 'zone-04-midc',
    zoneLabel: 'ZONE 04 — ANDHERI MIDC COLD HUB',
    stageId: SSOT.stages[3]?.id ?? 'STG-04',
    primaryGate: 'QR-05',
    shortTitle: SSOT.stages[3]?.label ?? 'MIDC Hub',
    subtitle: 'Open cutaway cold hub (y=+3m): 2L/L/M/S racks, 4-Bucket QC & Vegibus',
    cameraPos: [21, 19, 23],
    target: [21, 5.2, -3],
    landmarkFocus: 'cold_storage',
    tempReadout: '2.5°C',
  },
  {
    index: 4,
    id: 'zone-05-mumbai',
    zoneLabel: 'ZONE 05 — MUMBAI COASTAL CITY',
    stageId: SSOT.stages[4]?.id ?? 'STG-05',
    primaryGate: 'QR-09',
    shortTitle: SSOT.stages[4]?.label ?? 'Mumbai City',
    subtitle: 'Apollo Bunder Gateway plaza, B2B Colaba HoReCa, B2C Bandra Milk-Run & Marine Drive sea-wall',
    cameraPos: [56, 20, 30],
    target: [63, 2.8, -1],
    landmarkFocus: 'rider',
    tempReadout: '4.7°C',
  },
  {
    index: 5,
    id: 'zone-06-annex',
    zoneLabel: 'ZONE 06 — AST-53 FROZEN ANNEX & FIREWALL',
    stageId: SSOT.stages[5]?.id ?? 'STG-06',
    primaryGate: 'QR-10',
    shortTitle: 'Cold Annex & Reverse',
    subtitle: `Open-front AST-53 (-18.0°C) · Flow A (MIDC Bags) vs Flow B (Igatpuri EPS)`,
    cameraPos: [21.5, 13.5, 27.5],
    target: [21.5, 4.6, 12.2],
    landmarkFocus: 'value_add',
    tempReadout: '-18.0°C',
  },
];

/**
 * True Elevation-Aware Dual-Carriageway Highway Centerline:
 * Drops smoothly from Igatpuri Plateau (y=+14.0m) down Kasara Ghat S-curve
 * onto Andheri MIDC (y=+3.0m) and into Mumbai Coastal Grid (y=+0.5m).
 */
export const HIGHWAY_CENTER_POINTS: [number, number, number][] = [
  [-38, 14.05, 3.4],
  [-30, 13.7, 2.0],
  [-22, 11.2, -3.0],
  [-14, 8.2, -6.2],
  [-6, 5.2, -4.0],
  [2, 3.25, 1.8],
  [11, 3.05, 4.4],
  [23, 3.05, 4.4],
  [33, 3.02, 3.6],
  [39, 2.15, 2.4],
  [45, 0.95, 1.3],
  [51, 0.56, 0.8],
  [62, 0.56, 0.6],
  [76, 0.56, 0.5],
];

let cachedHighwayCurve: THREE.CatmullRomCurve3 | null = null;

export function getHighwayCurve(): THREE.CatmullRomCurve3 {
  if (!cachedHighwayCurve) {
    cachedHighwayCurve = new THREE.CatmullRomCurve3(
      HIGHWAY_CENTER_POINTS.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      false,
      'catmullrom',
      0.42
    );
  }
  return cachedHighwayCurve;
}

/**
 * Computes world position, horizontal yaw, and road slope pitch strictly inside
 * either the Eastbound (+offset) or Westbound (-offset) asphalt carriageway lane.
 */
export function sampleHighwayLane(
  t: number,
  lateralOffset: number,
  reverseHeading = false
): { pos: THREE.Vector3; yaw: number; pitch: number; tangent: THREE.Vector3 } {
  const curve = getHighwayCurve();
  const clamped = THREE.MathUtils.clamp(t, 0.001, 0.999);
  const center = curve.getPointAt(clamped);
  const tangent = curve.getTangentAt(clamped).normalize();
  const horizRight = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
  const pos = center.clone().addScaledVector(horizRight, lateralOffset);
  const dir = reverseHeading ? tangent.clone().negate() : tangent;
  const yaw = Math.atan2(dir.x, dir.z);
  const horizLen = Math.hypot(dir.x, dir.z) || 1;
  const pitch = -Math.atan2(dir.y, horizLen);
  return { pos, yaw, pitch, tangent: dir };
}

/**
 * Build SSOT-driven inspector details for any clicked 3D landmark.
 */
export function buildInspectorTarget(kind: LandmarkKind, gateOverride?: string): InspectorTarget {
  const hg = SSOT.hardGates;
  const himedia = getHubByCode('HIMEDIA_IGT');
  const igtDock = getHubByCode('IGT_DOCK');
  const midc = getHubByCode('MIDC_ANDHERI');
  const popsSku = SSOT.skus.find((s) => s.code === 'ICHIGO_POPS');
  const freshSkus = SSOT.skus.filter((s) => s.channel === 'B2C');

  switch (kind) {
    case 'farm': {
      const gate = getGateByCode('QR-L1');
      return {
        kind,
        title: himedia?.name ?? 'Igatpuri Hydroponic Farm',
        zoneLabel: 'ZONE 01 — IGATPURI PLATEAU (y = +14m)',
        gateCode: 'QR-L1',
        assetIds: ['AST-23', 'AST-24', 'AST-06', 'AST-55', 'AST-54', 'AST-59'],
        summary:
          himedia?.notes ??
          'Hydroponic greenhouse towers, SAKURA & HARUHI cultivation, and red robotic harvester operating outside the AST-55 stone-and-timber custody wall.',
        metrics: [
          { label: 'Ambient Temp', value: '18.4°C (Igatpuri)', tone: 'green' },
          { label: 'Custody Boundary', value: 'OUTSIDE AST-55 WALL', tone: 'amber' },
          { label: 'Target Brix', value: '11.0 – 12.3 °Brix', tone: 'green' },
          { label: 'Origin Tag', value: 'QR-L1 (T1 Pick)', tone: 'blue' },
        ],
        rules: [
          SSOT.entity.ownershipBoundary,
          gate?.hardGateRule ?? 'Punnet origin tags record T1 picking timestamp and grade.',
        ],
      };
    }

    case 'strawberries':
      return {
        kind,
        title: 'ICHIGO® Fresh Strawberry Batches',
        zoneLabel: 'PRODUCT HERO — ALL ZONES',
        gateCode: 'QR-L1',
        assetIds: ['AST-47', 'AST-07', 'AST-08', 'AST-11', 'AST-12'],
        summary:
          'Single-layer calyx-up 250g matte-black window punnets across 4 core grades, plus HiMedia extra reshuffle tray for MIDC QA.',
        metrics: freshSkus.map((sku) => ({
          label: `${sku.grade} · ${sku.name}`,
          value: `₹${sku.b2cMrpInr} (${sku.berryCount} berries)`,
          tone: 'red' as const,
        })),
        rules: [
          `Biological clock target: ≤ ${hg.biologicalClockMaxMin} min harvest-to-cool.`,
          `Strict FIFO allocation (${hg.strictFifo ? 'T1 primary / T2 fallback' : 'Standard'}).`,
        ],
      };

    case 'precool': {
      const gate1 = getGateByCode('QR-01');
      const gate4 = getGateByCode('QR-04');
      return {
        kind,
        title: igtDock?.name ?? 'Igatpuri Pre-Cool & QR-04 FASTag Exit Gate',
        zoneLabel: 'ZONE 02 — PRE-COOL & IGATPURI EXIT GATE',
        gateCode: gateOverride ?? 'QR-04',
        assetIds: ['AST-25', 'AST-26', 'AST-36', 'AST-37', 'AST-38', 'AST-02', 'AST-03'],
        summary:
          'M²Labo custody begins at QR-01 handover dock. After ≤4.5°C pre-cooling and L1–L3 packing, the Dispatch Supervisor verifies Driver Auth + FASTag > ₹1,000 (QR-04) at the Igatpuri Exit Boom Gate before releasing the truck.',
        metrics: [
          { label: 'Core Pulp Gate', value: '4.2°C (≤ 4.5°C)', tone: 'blue' },
          { label: 'Exit FASTag Gate', value: `> ₹${hg.fastagMinInr.toLocaleString('en-IN')} PASS`, tone: 'green' },
          { label: 'Driver Auth', value: 'QR-04 Verified at Exit', tone: 'green' },
          { label: 'Chaos Hold', value: 'Boom Locks if ≤ ₹1,000', tone: 'amber' },
        ],
        rules: [
          gate1?.hardGateRule ?? 'Custody starts at QR-01.',
          gate4?.hardGateRule ?? 'HOLD DISPATCH at Igatpuri Exit if FASTag <= ₹1,000 or Driver Auth fails.',
        ],
      };
    }

    case 'truck': {
      return {
        kind,
        title: 'Kasara Ghat Viaduct & Samruddhi 5.0°C Transit',
        zoneLabel: 'ZONE 03 — KASARA GHAT · 5.0°C TRANSIT',
        gateCode: 'GPS-5°C',
        assetIds: ['AST-17', 'AST-18', 'AST-19', 'AST-27', 'AST-56', 'AST-62'],
        summary:
          'Pre-verified M² Reefer Cold Van and Closed Normal Van descend the Kasara Ghat viaduct gorge and cruise straight through the automated Samruddhi toll plaza (-₹150 auto-deduct, zero stop) maintaining 4.9°C.',
        metrics: [
          { label: 'Line-Haul Cabin', value: '4.9°C (≤ 5.0°C Gate)', tone: 'blue' },
          { label: 'Auto Toll Plaza', value: 'FASTag OK · -₹150', tone: 'green' },
          { label: 'GPS Telemetry', value: 'Live Heartbeat Active', tone: 'green' },
          { label: 'Mumbai Entry Bans', value: hg.mumbaiTruckEntryBans.join(' · '), tone: 'amber' },
        ],
        rules: [
          'QR-04 + FASTag > ₹1,000 is verified BEFORE departure at Igatpuri Exit Gate.',
          'AST-27 operates strictly as an automated high-speed highway toll plaza.',
        ],
      };
    }

    case 'cold_storage': {
      const gate5 = getGateByCode('QR-05');
      const gate7 = getGateByCode('QR-07');
      return {
        kind,
        title: midc?.name ?? 'Andheri MIDC Cold Hub',
        zoneLabel: 'ZONE 04 — ANDHERI MIDC CAMPUS (y = +3m)',
        gateCode: 'QR-05',
        assetIds: ['AST-28', 'AST-31', 'AST-32', 'AST-34', 'AST-37', 'AST-61'],
        summary:
          'Walled industrial cold-chain campus with cleanly open cutaway front revealing size-separated racks (2L/L/M/S), 4-Bucket QC bench, and Vegibus fulfilment.',
        metrics: [
          { label: 'MIDC Prime Hold', value: '2.5°C (2.0–4.5°C)', tone: 'blue' },
          { label: 'Annex Deep Freeze', value: '-18.0°C (AST-53)', tone: 'blue' },
          { label: '4-Bucket Balance', value: 'B1+B2+B3+B4 = Recv', tone: 'green' },
          { label: 'FSSAI Guardrail', value: 'B3 → B2 BLOCKED', tone: 'red' },
        ],
        rules: [
          gate5?.hardGateRule ?? 'Verify transit thermal logs on MIDC arrival.',
          gate7?.hardGateRule ?? 'B3 Bio-Waste can never be reclassified to B2 Frozen Secondary.',
        ],
      };
    }

    case 'packing_desk': {
      const gate8 = getGateByCode('QR-08');
      return {
        kind,
        title: 'Vegibus Order Packing & Fulfilment Desk',
        zoneLabel: 'ZONE 04 — MIDC FULFILMENT',
        gateCode: 'QR-08',
        assetIds: ['AST-34', 'AST-14', 'AST-15', 'AST-08', 'AST-09'],
        summary:
          'Strict FIFO order allocation into Flow A matte-black insulated bags (3L–100L) and ColdCube 35L active chillers for Mumbai dispatch.',
        metrics: [
          { label: 'Allocation Policy', value: 'Strict FIFO (T1 → T2)', tone: 'green' },
          { label: 'Flow A Gear', value: 'Black Bags + ColdCube 35L', tone: 'blue' },
          { label: 'Brand Channels', value: SSOT.entity.brands.join(' · '), tone: 'red' },
          { label: 'FSSAI License', value: SSOT.entity.fssai, tone: 'green' },
        ],
        rules: [
          gate8?.hardGateRule ?? 'Allocate oldest compliant T1 batch first; seal insulated dispatch bags.',
          'Legacy yellow ICBOX is permanently retired.',
        ],
      };
    }

    case 'value_add': {
      const gate6 = getGateByCode('QR-06');
      return {
        kind,
        title: `${popsSku?.name ?? 'ICHIGO POPS'} — AST-53 Frozen Annex & Firewall`,
        zoneLabel: 'ZONE 06 — FROZEN SECONDARY ANNEX (-18.0°C)',
        gateCode: 'QR-06',
        assetIds: ['AST-53', 'AST-33', 'AST-13', 'AST-35', 'AST-14'],
        summary:
          'Dedicated Froxel architectural cold-room annex (AST-53) with ribbed insulated panels, rooftop condenser fans, -18°C freezer, ICHIGO POPS boxes, and AST-35 Zero-Mixing Firewall.',
        metrics: [
          { label: 'Frozen Annex Temp', value: '-18.0°C Locked', tone: 'blue' },
          { label: 'Ichigo Pops MRP', value: `₹${popsSku?.b2cMrpInr ?? 349} / ₹${popsSku?.luxuryMrpInr ?? 449}`, tone: 'red' },
          { label: 'Flow A (Cyan)', value: 'MIDC Bags (AST-14/15)', tone: 'blue' },
          { label: 'Flow B (Amber)', value: 'Igatpuri EPS (AST-10/11)', tone: 'amber' },
        ],
        rules: [
          gate6?.hardGateRule ?? `Store value-added Ichigo Pops strictly at ≤ ${hg.frozenMaxC}°C.`,
          'Flow A (MIDC Bags) and Flow B (Igatpuri EPS) are physically partitioned by AST-35.',
        ],
      };
    }

    case 'rider':
    case 'b2b_horeca': {
      const gate9 = getGateByCode('QR-09');
      return {
        kind: kind === 'b2b_horeca' ? 'b2b_horeca' : 'rider',
        title: 'Channel A — B2B Direct HoReCa & Luxury Patisserie',
        zoneLabel: 'ZONE 05A — B2B DIRECT DELIVERY (SOP-06 LANE 5)',
        gateCode: 'QR-09',
        assetIds: ['AST-29', 'AST-65', 'AST-21', 'AST-20', 'AST-14', 'AST-15'],
        summary:
          'M²Labo Cold Van & B2B Express Scooter deliver matte-black insulated bags (AST-14) and ColdCube 35L active chillers (AST-15) directly to Luxury Mumbai Patisserie (AST-29) and 5-Star Hotel Kitchen Receiving Dock (AST-65). Executive Chef checks ≤5.0°C thermometer, signs QR-09 POD, and returns empty bags to MIDC via Flow A.',
        metrics: [
          { label: 'B2B Bag Hold', value: '4.7°C (≤ 5.0°C Gate)', tone: 'blue' },
          { label: 'Receiving Check', value: '30s Aroma + Temp', tone: 'green' },
          { label: 'Flow A Return', value: 'Same-Day MIDC Loop', tone: 'blue' },
          { label: 'Vehicles', value: 'Cold Van + B2B Scooter', tone: 'amber' },
        ],
        rules: [
          gate9?.hardGateRule ?? 'Chef signs QR-09 POD after 30-second visual/thermal check.',
          'Empty AST-14 Black Bags & ColdCube 35L return strictly via Flow A (Cyan) to MIDC.',
        ],
      };
    }

    case 'b2c_milkrun': {
      const gate9 = getGateByCode('QR-09');
      return {
        kind: 'b2c_milkrun',
        title: 'Channel B — B2C Outsourced 3PL Multi-Stop Milk Run',
        zoneLabel: 'ZONE 05B — B2C RESIDENTIAL SOCIETIES (SOP-06 LANE 7)',
        gateCode: 'QR-09-B2C',
        assetIds: ['AST-66', 'AST-67', 'AST-68', 'AST-18', 'AST-14', 'AST-08'],
        summary:
          'Outsourced 3PL Milk-Run fleet executes a 3-stop residential society loop across Mumbai Apartment Towers (AST-66/67) and Society Gatehouse (AST-68). Enforces strict Zero Doorstep Abandonment: if a resident is absent at Stop 3, the chilled sleeve executes Cold RTO straight back to MIDC.',
        metrics: [
          { label: '3PL Route', value: '3-Stop Society Milk Run', tone: 'green' },
          { label: 'Doorstep Policy', value: hg.zeroDoorstepAbandonment ? 'ZERO ABANDONMENT' : 'Standard', tone: 'red' },
          { label: 'Absent Protocol', value: 'COLD RTO → MIDC', tone: 'amber' },
          { label: 'Chilled Hold', value: '4.7°C Insulated Sleeve', tone: 'blue' },
        ],
        rules: [
          gate9?.hardGateRule ?? 'Never leave strawberries unattended at doorstep; execute Cold RTO.',
          '3PL hands off at MIDC QR-08 and captures QR-09 POD at each residential stop.',
        ],
      };
    }

    case 'return_truck':
    case 'firewall': {
      const gate10 = getGateByCode('QR-10');
      return {
        kind,
        title:
          kind === 'return_truck'
            ? 'Flow B — Igatpuri Return Assets (Empty 46×33 EPS & Crates)'
            : 'Dual Reverse Zero-Mixing Firewall (QR-10)',
        zoneLabel: 'REVERSE LOGISTICS — FLOW A & FLOW B',
        gateCode: 'QR-10',
        assetIds: ['AST-35', 'AST-53', 'AST-10', 'AST-11', 'AST-14', 'AST-15'],
        summary:
          'Strict M2L-ERP-MASTER-2026 zero-mixing firewall: Flow A (Cyan) returns MIDC-tethered Black Cold Bags & ColdCube 35L from Mumbai; Flow B (Amber) returns Empty 46×33 EPS Boxes, Ice Packs & Loggers to Igatpuri.',
        metrics: [
          { label: 'Flow A (Cyan)', value: 'Mumbai → MIDC (Black Bags)', tone: 'blue' },
          { label: 'Flow B (Amber)', value: 'MIDC → Igatpuri (EPS/Crates)', tone: 'amber' },
          { label: 'Firewall Status', value: 'ZERO-MIXING ENFORCED', tone: 'green' },
          { label: 'Gate Code', value: 'QR-10 Reconciliation', tone: 'green' },
        ],
        rules: [
          gate10?.hardGateRule ?? 'Flow A (Mumbai↔MIDC) and Flow B (MIDC↔Igatpuri) must never cross-mix.',
          'Click Flow B Convoy to accelerate empty EPS & crate return to Igatpuri.',
        ],
      };
    }

    case 'qr_pedestal':
    default: {
      const code = gateOverride ?? 'QR-01';
      const gate = getGateByCode(code);
      return {
        kind: 'qr_pedestal',
        title: `${code} — ${gate?.title ?? 'QR Scan Checkpoint'}`,
        zoneLabel: `CHECKPOINT · ${gate?.sopRef ?? 'SOP'}`,
        gateCode: code,
        assetIds: ['AST-36'],
        summary:
          gate?.hardGateRule ??
          'Scan this checkpoint QR from mobile Presentation Mode to advance the main display milestone automatically.',
        metrics: [
          { label: 'Gate Code', value: code, tone: 'green' },
          { label: 'Next State', value: gate?.nextState ?? 'ADVANCE', tone: 'blue' },
          { label: 'Station Role', value: gate?.role ?? 'OPERATOR', tone: 'amber' },
          { label: 'Presentation Mode', value: 'Zero-Form Auto-Advance', tone: 'green' },
        ],
        rules: (gate?.checklist ?? []).slice(0, 3).map((c) => c.label),
      };
    }
  }
}
