import type { LandmarkKind } from './worldLayout';
import { getGateByCode } from './ssot';

export interface QrStationSpec {
  id: string;
  gateCode: string;
  pedestalPos: [number, number, number];
  standPos: [number, number, number];
  approachStartPos: [number, number, number];
  faceYaw: number;
  camOffset: [number, number, number];
  milestoneIndex: number;
  landmarkKind: LandmarkKind;
  badgeText: string;
}

export const QR_STATIONS: Record<string, QrStationSpec> = {
  'QR-01': {
    id: 'QR-01',
    gateCode: 'QR-01',
    pedestalPos: [-40.5, 14.05, 4.4],
    standPos: [-40.5, 14.05, 5.95],
    approachStartPos: [-44.5, 14.05, 7.6],
    faceYaw: Math.PI,
    camOffset: [-2.4, 2.1, 3.2],
    milestoneIndex: 0,
    landmarkKind: 'precool',
    badgeText: 'QR-01 PASSED · Custody Handover Logged ✓',
  },
  'QR-02': {
    id: 'QR-02',
    gateCode: 'QR-02',
    pedestalPos: [-27.5, 14.05, -0.5],
    standPos: [-27.5, 14.05, 1.05],
    approachStartPos: [-31.0, 14.05, 3.2],
    faceYaw: Math.PI,
    camOffset: [-2.3, 2.0, 3.3],
    milestoneIndex: 1,
    landmarkKind: 'precool',
    badgeText: 'QR-02 PASSED · Pulp ≤ 4.5°C Pre-Cool ✓',
  },
  'QR-04': {
    id: 'QR-04',
    gateCode: 'QR-04',
    pedestalPos: [-33.6, 14.08, 4.9],
    standPos: [-33.6, 14.08, 6.55],
    approachStartPos: [-38.2, 14.05, 6.8],
    faceYaw: Math.PI,
    camOffset: [-2.3, 2.0, 3.3],
    milestoneIndex: 1,
    landmarkKind: 'precool',
    badgeText: 'QR-04 PASSED · FASTag > ₹1,000 ✓',
  },
  'QR-05': {
    id: 'QR-05',
    gateCode: 'QR-05',
    pedestalPos: [12.8, 3.08, 2.2],
    standPos: [12.8, 3.08, 3.8],
    approachStartPos: [15.8, 3.05, 6.4],
    faceYaw: Math.PI,
    camOffset: [-2.5, 2.1, 3.4],
    milestoneIndex: 3,
    landmarkKind: 'cold_storage',
    badgeText: 'QR-05 PASSED · MIDC 2.5°C Intake ✓',
  },
  'QR-08': {
    id: 'QR-08',
    gateCode: 'QR-08',
    pedestalPos: [29.8, 3.08, 2.2],
    standPos: [29.8, 3.08, 3.8],
    approachStartPos: [25.2, 3.05, 5.8],
    faceYaw: Math.PI,
    camOffset: [-2.4, 2.1, 3.4],
    milestoneIndex: 3,
    landmarkKind: 'packing_desk',
    badgeText: 'QR-08 PASSED · FIFO Sealed Dispatch ✓',
  },
  'QR-09': {
    id: 'QR-09',
    gateCode: 'QR-09',
    pedestalPos: [57.0, 0.55, -3.4],
    standPos: [57.0, 0.55, -1.7],
    approachStartPos: [52.5, 0.55, -0.4],
    faceYaw: Math.PI,
    camOffset: [-2.4, 2.0, 3.3],
    milestoneIndex: 4,
    landmarkKind: 'b2b_horeca',
    badgeText: 'QR-09 PASSED · B2B HoReCa POD Signed ✓',
  },
  'QR-09-B2C': {
    id: 'QR-09-B2C',
    gateCode: 'QR-09-B2C',
    pedestalPos: [53.8, 0.55, 10.8],
    standPos: [53.8, 0.55, 9.1],
    approachStartPos: [49.2, 0.55, 9.1],
    faceYaw: 0,
    camOffset: [-2.4, 2.1, -3.4],
    milestoneIndex: 4,
    landmarkKind: 'b2c_milkrun',
    badgeText: 'QR-09 PASSED · 3PL Milk-Run Verified ✓',
  },
  'QR-10': {
    id: 'QR-10',
    gateCode: 'QR-10',
    pedestalPos: [13.2, 3.08, 14.5],
    standPos: [13.2, 3.08, 16.1],
    approachStartPos: [9.5, 3.05, 16.4],
    faceYaw: Math.PI,
    camOffset: [-2.6, 2.2, 3.6],
    milestoneIndex: 5,
    landmarkKind: 'firewall',
    badgeText: 'QR-10 PASSED · Flow A/B Firewall ✓',
  },
};

const STATION_ALIASES: Record<string, string> = {
  'QR-L1': 'QR-01',
  'QR-03': 'QR-02',
  'QR-06': 'QR-10',
  'QR-07': 'QR-05',
  'GPS-5°C': 'QR-04',
};

export function resolveQrStation(stationOrGate: string): QrStationSpec {
  const key = STATION_ALIASES[stationOrGate] ?? stationOrGate;
  const found = QR_STATIONS[key] ?? QR_STATIONS['QR-04'];
  const ssotGate = getGateByCode(found.gateCode);
  return {
    ...found,
    badgeText: found.badgeText || `${found.gateCode} PASSED · ${ssotGate?.nextState ?? 'VERIFIED'} ✓`,
  };
}
