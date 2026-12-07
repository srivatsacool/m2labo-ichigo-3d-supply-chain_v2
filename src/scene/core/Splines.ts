import * as THREE from 'three';
import { TIER_Y, getHighwayCurve, sampleHighwayLane } from '@/data/worldLayout';

export { getHighwayCurve, sampleHighwayLane };

let cachedMasterCurve: THREE.CatmullRomCurve3 | null = null;
let cachedConnectorStartU = 0.65;
let cachedConnectorEndU = 0.94;
let cachedMidcHubU = 0.56;
let cachedCorridorLength = 120;
let cachedMidcMumbaiCurve: THREE.CatmullRomCurve3 | null = null;
let cachedB2CMilkRunCurve: THREE.CatmullRomCurve3 | null = null;

/**
 * Single G1-continuous master corridor centerline from Igatpuri Farm Plateau (y = +14.0m)
 * down Kasara Ghat through Andheri MIDC (y = +3.0m) and down the Mumbai arterial ramp
 * to Apollo Bunder / Marine Drive (y = +0.55m).
 * Shared by SplineRoadNetwork, MidcMumbaiConnector, ContinuousTerrain, and DiegeticFlows.
 */
export function getMasterCorridorCurve(): THREE.CatmullRomCurve3 {
  if (!cachedMasterCurve) {
    cachedMasterCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-38.0, 14.05, 3.4),
        new THREE.Vector3(-30.0, 13.7, 2.0),
        new THREE.Vector3(-22.0, 11.2, -3.0),
        new THREE.Vector3(-14.0, 8.2, -6.2),
        new THREE.Vector3(-6.0, 5.2, -4.0),
        new THREE.Vector3(2.0, 3.25, 1.8),
        new THREE.Vector3(11.0, 3.05, 4.4),
        new THREE.Vector3(23.0, 3.05, 4.4),
        new THREE.Vector3(29.5, TIER_Y.MIDC + 0.05, 4.1),
        new THREE.Vector3(34.5, TIER_Y.MIDC + 0.02, 3.4),
        new THREE.Vector3(40.0, 2.05, 2.2),
        new THREE.Vector3(45.5, 0.78, 1.1),
        new THREE.Vector3(50.5, TIER_Y.MUMBAI + 0.05, 0.7),
        new THREE.Vector3(60.0, TIER_Y.MUMBAI + 0.05, 0.65),
        new THREE.Vector3(67.2, TIER_Y.MUMBAI + 0.05, 0.6),
        new THREE.Vector3(75.5, TIER_Y.MUMBAI + 0.05, 0.5),
      ],
      false,
      'catmullrom',
      0.42
    );
    cachedCorridorLength = cachedMasterCurve.getLength();

    // Locate exact arc-length parameters for seam-free road stitching
    const probe = new THREE.Vector3();
    for (let i = 0; i <= 400; i++) {
      const u = i / 400;
      cachedMasterCurve.getPointAt(u, probe);
      if (probe.x >= 21.5 && cachedMidcHubU === 0.56) {
        cachedMidcHubU = u;
      }
      if (probe.x >= 29.5) {
        cachedConnectorStartU = u;
        break;
      }
    }
    for (let i = 0; i <= 400; i++) {
      const u = i / 400;
      cachedMasterCurve.getPointAt(u, probe);
      if (probe.x >= 67.2) {
        cachedConnectorEndU = u;
        break;
      }
    }
  }
  return cachedMasterCurve;
}

export function getConnectorStartU(): number {
  getMasterCorridorCurve();
  return cachedConnectorStartU;
}

export function getConnectorEndU(): number {
  getMasterCorridorCurve();
  return cachedConnectorEndU;
}

export function getMidcHubU(): number {
  getMasterCorridorCurve();
  return cachedMidcHubU;
}

export function getMasterCorridorLength(): number {
  getMasterCorridorCurve();
  return cachedCorridorLength;
}

/**
 * Cached 4-lane MIDC-to-Mumbai Arterial Boulevard spline connecting Tier 2 Andheri MIDC (y = +3.0m)
 * down the smooth ramp onto Tier 3 Mumbai Coastal Grid (y = +0.5m).
 */
export function getMidcMumbaiConnectorCurve(): THREE.CatmullRomCurve3 {
  if (!cachedMidcMumbaiCurve) {
    cachedMidcMumbaiCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(29.5, TIER_Y.MIDC + 0.05, 4.1),
        new THREE.Vector3(34.5, TIER_Y.MIDC + 0.02, 3.4),
        new THREE.Vector3(40.0, 2.05, 2.2),
        new THREE.Vector3(45.5, 0.78, 1.1),
        new THREE.Vector3(50.5, TIER_Y.MUMBAI + 0.05, 0.7),
        new THREE.Vector3(60.0, TIER_Y.MUMBAI + 0.05, 0.65),
        new THREE.Vector3(67.2, TIER_Y.MUMBAI + 0.05, 0.6),
      ],
      false,
      'catmullrom',
      0.42
    );
  }
  return cachedMidcMumbaiCurve;
}

/**
 * Cached Channel B — B2C Outsourced 3PL Multi-Stop Residential Society Milk-Run spline
 * traversing Stop 1 (AST-66 Terracotta Tower), Stop 2 (AST-67 Mint Tower), and Stop 3 (AST-68 Gatehouse).
 */
export function getB2CMilkRunCurve(): THREE.CatmullRomCurve3 {
  if (!cachedB2CMilkRunCurve) {
    const yMum = TIER_Y.MUMBAI + 0.06;
    cachedB2CMilkRunCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(45.5, yMum, 4.8),
        new THREE.Vector3(46.8, yMum, 7.8),
        new THREE.Vector3(49.0, yMum, 8.2),
        new THREE.Vector3(56.5, yMum, 8.2),
        new THREE.Vector3(63.2, yMum, 8.2),
        new THREE.Vector3(65.4, yMum, 6.2),
      ],
      false,
      'catmullrom',
      0.4
    );
  }
  return cachedB2CMilkRunCurve;
}

const _scratchCenter = new THREE.Vector3();
const _scratchTan = new THREE.Vector3();
const _scratchTanAhead = new THREE.Vector3();
const _scratchRight = new THREE.Vector3();
const _scratchEuler = new THREE.Euler(0, 0, 0, 'YXZ');

/**
 * Allocation-free arc-length lane sampler on the unified master corridor.
 * Writes world position into outPos and orientation quaternion into outQuat,
 * and returns horizontal yaw, road slope pitch, and signed horizontal curvature.
 */
export function sampleMasterLaneInto(
  u: number,
  lateralOffset: number,
  outPos: THREE.Vector3,
  outQuat: THREE.Quaternion,
  reverseHeading = false
): { yaw: number; pitch: number; curvature: number } {
  const curve = getMasterCorridorCurve();
  const clamped = THREE.MathUtils.clamp(u, 0.001, 0.999);
  const uAhead = THREE.MathUtils.clamp(clamped + 0.012, 0.001, 0.999);

  curve.getPointAt(clamped, _scratchCenter);
  curve.getTangentAt(clamped, _scratchTan).normalize();
  curve.getTangentAt(uAhead, _scratchTanAhead).normalize();

  _scratchRight.set(-_scratchTan.z, 0, _scratchTan.x).normalize();
  outPos.copy(_scratchCenter).addScaledVector(_scratchRight, lateralOffset);

  if (reverseHeading) {
    _scratchTan.negate();
    _scratchTanAhead.negate();
  }

  const yaw = Math.atan2(_scratchTan.x, _scratchTan.z);
  const yawAhead = Math.atan2(_scratchTanAhead.x, _scratchTanAhead.z);
  let dYaw = yawAhead - yaw;
  while (dYaw > Math.PI) dYaw -= Math.PI * 2;
  while (dYaw < -Math.PI) dYaw += Math.PI * 2;

  const horizLen = Math.hypot(_scratchTan.x, _scratchTan.z) || 1;
  const pitch = -Math.atan2(_scratchTan.y, horizLen);
  const curvature = THREE.MathUtils.clamp(dYaw * 6.5, -1.0, 1.0);

  _scratchEuler.set(pitch, yaw, 0, 'YXZ');
  outQuat.setFromEuler(_scratchEuler);

  return { yaw, pitch, curvature };
}

/**
 * Allocation-free lane sampler for any cached CatmullRomCurve3 (safe for useFrame).
 */
export function sampleCurveLaneInto(
  curve: THREE.CatmullRomCurve3,
  t: number,
  lateralOffset: number,
  outPos: THREE.Vector3,
  reverseHeading = false
): { yaw: number; pitch: number } {
  const clamped = THREE.MathUtils.clamp(t, 0.001, 0.999);
  curve.getPointAt(clamped, _scratchCenter);
  curve.getTangentAt(clamped, _scratchTan).normalize();
  _scratchRight.set(-_scratchTan.z, 0, _scratchTan.x).normalize();

  outPos.copy(_scratchCenter).addScaledVector(_scratchRight, lateralOffset);

  if (reverseHeading) {
    _scratchTan.negate();
  }
  const yaw = Math.atan2(_scratchTan.x, _scratchTan.z);
  const horizLen = Math.hypot(_scratchTan.x, _scratchTan.z) || 1;
  const pitch = -Math.atan2(_scratchTan.y, horizLen);
  return { yaw, pitch };
}
