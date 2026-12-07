import * as THREE from 'three';

/**
 * Allocation-free shared live telemetry ref updated by DiegeticFlows and read by
 * CameraAndPlayerRig during TRANSIT_CHASE_CAM on Kasara Ghat.
 */
export const LIVE_REEFER_POSE = {
  position: new THREE.Vector3(-28, 13.7, 2.0),
  quaternion: new THREE.Quaternion(),
  forward: new THREE.Vector3(1, 0, 0),
  u: 0.06,
  speed: 5.8,
  initialized: false,
};
