import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { OVERVIEW_CAMERA, WORLD_ZONES } from '@/data/worldLayout';
import { sampleTerrainHeight } from '@/scene/terrain/ContinuousTerrain';
import { PlayerController } from '@/scene/characters/PlayerController';
import { LIVE_REEFER_POSE } from '@/scene/core/FleetTelemetryRef';
import { useWorldStore } from '@/stores/useWorldStore';

const _springTemp = new THREE.Vector3();
const _chaseRight = new THREE.Vector3();
const _chasePos = new THREE.Vector3();
const _chaseLook = new THREE.Vector3();

/**
 * 2nd-order critically damped spring damper (smooth C1 velocity continuity, zero overshoot).
 */
function springDampVec3(
  current: THREE.Vector3,
  target: THREE.Vector3,
  velocity: THREE.Vector3,
  smoothTime: number,
  dt: number
) {
  const omega = 2 / Math.max(0.02, smoothTime);
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);

  const dx = current.x - target.x;
  const dy = current.y - target.y;
  const dz = current.z - target.z;

  const tx = (velocity.x + omega * dx) * dt;
  const ty = (velocity.y + omega * dy) * dt;
  const tz = (velocity.z + omega * dz) * dt;

  velocity.x = (velocity.x - omega * tx) * exp;
  velocity.y = (velocity.y - omega * ty) * exp;
  velocity.z = (velocity.z - omega * tz) * exp;

  _springTemp.set(
    target.x + (dx + tx) * exp,
    target.y + (dy + ty) * exp,
    target.z + (dz + tz) * exp
  );
  current.copy(_springTemp);
}

/**
 * Unified 4-Mode Game Camera & Playable Articulated 3rd-Person Avatar Rig:
 * 1. journey: Smooth zero-stall cinematic orbital rail across all 6 zones (+ sub-zone camera focus)
 * 2. thirdPerson: Playable articulated Field Operator + Click-to-QR Mobile Phone Scan Choreography
 * 3. firstPerson: Eye-level walkable facility exploration inside MIDC & Igatpuri
 * 4. overview: Strategic elevated diorama view
 *
 * Strict R3F Invariant: ZERO setState calls inside useFrame, ZERO per-frame allocations!
 */
export const CameraAndPlayerRig: React.FC = () => {
  const playMode = useWorldStore((s) => s.playMode);
  const activeMilestone = useWorldStore((s) => s.activeMilestone);
  const resetSignal = useWorldStore((s) => s.resetSignal);
  const cameraFocusOverride = useWorldStore((s) => s.cameraFocusOverride);
  const directorState = useWorldStore((s) => s.directorState);
  const introSeq = useWorldStore((s) => s.introSeq);
  const xrayFirewallMode = useWorldStore((s) => s.xrayFirewallMode);

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  const basePos = useRef(new THREE.Vector3(...OVERVIEW_CAMERA.pos));
  const baseTarget = useRef(new THREE.Vector3(...OVERVIEW_CAMERA.target));
  const camPosVel = useRef(new THREE.Vector3());
  const camTargetVel = useRef(new THREE.Vector3());
  const isTransitioning = useRef(false);
  const introTimer = useRef(0);
  const lastIntroSeq = useRef(introSeq);
  const introDoneTriggered = useRef(false);
  const playerPos = useRef(new THREE.Vector3(16.0, 3.05, 5.2));
  const playerYaw = useRef(Math.PI);
  const keys = useRef<Record<string, boolean>>({});
  const userOrbiting = useRef(false);

  const scanCameraOverride = useRef({
    active: false,
    camPos: new THREE.Vector3(),
    lookAt: new THREE.Vector3(),
  });

  // Reusable scratch vectors (zero GC allocations inside useFrame)
  const scratchForward = useMemo(() => new THREE.Vector3(), []);
  const scratchRight = useMemo(() => new THREE.Vector3(), []);
  const scratchMove = useMemo(() => new THREE.Vector3(), []);
  const scratchDesired = useMemo(() => new THREE.Vector3(), []);
  const scratchTarget = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = true;
    };
    const onUp = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    if (introSeq !== lastIntroSeq.current) {
      lastIntroSeq.current = introSeq;
      introTimer.current = 0;
      introDoneTriggered.current = false;
      camera.position.set(8, 66, 36);
      if (controlsRef.current) {
        controlsRef.current.target.set(8, 5.0, -1.5);
        controlsRef.current.update();
      }
    }
  }, [introSeq, camera]);

  useEffect(() => {
    userOrbiting.current = false;
    isTransitioning.current = true;

    if (directorState === 'INTRO_CLOUDS') {
      basePos.current.set(...OVERVIEW_CAMERA.pos);
      baseTarget.current.set(...OVERVIEW_CAMERA.target);
      return;
    }

    if (cameraFocusOverride && playMode === 'journey') {
      basePos.current.set(...cameraFocusOverride.pos);
      baseTarget.current.set(...cameraFocusOverride.target);
      return;
    }

    const zone = WORLD_ZONES[activeMilestone] ?? WORLD_ZONES[0];

    if (playMode === 'overview') {
      basePos.current.set(...OVERVIEW_CAMERA.pos);
      baseTarget.current.set(...OVERVIEW_CAMERA.target);
      return;
    }

    if (playMode === 'thirdPerson') {
      // Only snap spawn when user explicitly switched to 3rd person or changed milestone without an active QR scan
      if (!useWorldStore.getState().activeQrScan) {
        const sx = zone.index === 3 ? 16.0 : zone.index === 5 ? 6.2 : zone.target[0];
        const sz = zone.index === 3 ? 5.2 : zone.index === 5 ? 6.4 : zone.target[2] + 4.0;
        const sy = sampleTerrainHeight(sx, sz);
        playerPos.current.set(sx, sy + 0.04, sz);
      }
      return;
    }

    if (playMode === 'firstPerson') {
      const sy = sampleTerrainHeight(zone.target[0] - 3, zone.target[2] + 5);
      basePos.current.set(zone.target[0] - 3, sy + 1.85, zone.target[2] + 5);
      baseTarget.current.set(zone.target[0], sy + 1.65, zone.target[2]);
      return;
    }

    if (zone.index === 3 && !xrayFirewallMode) {
      // Elevated front-open dollhouse view framing AST-28 conveyors, racks & sorting clear of foreground rail
      basePos.current.set(21.0, 14.8, 12.6);
      baseTarget.current.set(21.0, 4.3, -3.4);
      return;
    }

    if (zone.index === 5 || xrayFirewallMode || directorState === 'REVERSE_FIREWALL_XRAY') {
      // Elevated 3/4 view showing recessed AST-53 West wing + Reverse Firewall Barrier + AST-28 East Hub
      basePos.current.set(14.2, 15.2, 16.0);
      baseTarget.current.set(14.2, 3.8, -2.4);
      return;
    }

    basePos.current.set(...zone.cameraPos);
    baseTarget.current.set(...zone.target);
  }, [playMode, activeMilestone, resetSignal, cameraFocusOverride, directorState, xrayFirewallMode]);

  useFrame(({ clock }, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    // --- 0. CLOUD-DESCENT INTRO DIRECTOR RAIL ---
    if (directorState === 'INTRO_CLOUDS' && !userOrbiting.current) {
      introTimer.current += dt;
      const p = THREE.MathUtils.clamp(introTimer.current / 3.6, 0, 1);
      const ease = p * p * (3 - 2 * p);
      scratchDesired.set(
        THREE.MathUtils.lerp(8, OVERVIEW_CAMERA.pos[0], ease),
        THREE.MathUtils.lerp(66, OVERVIEW_CAMERA.pos[1], ease),
        THREE.MathUtils.lerp(36, OVERVIEW_CAMERA.pos[2], ease)
      );
      scratchTarget.set(
        THREE.MathUtils.lerp(6, OVERVIEW_CAMERA.target[0], ease),
        THREE.MathUtils.lerp(6, OVERVIEW_CAMERA.target[1], ease),
        THREE.MathUtils.lerp(-2, OVERVIEW_CAMERA.target[2], ease)
      );
      springDampVec3(camera.position, scratchDesired, camPosVel.current, 0.25, dt);
      springDampVec3(controls.target, scratchTarget, camTargetVel.current, 0.25, dt);
      camera.lookAt(controls.target);
      controls.update();

      if (introTimer.current >= 3.65 && !introDoneTriggered.current) {
        introDoneTriggered.current = true;
        useWorldStore.getState().skipIntro();
      }
      return;
    }

    // --- 0B. LOW-ANGLE KASARA GHAT CHASE-CAM FOLLOWING AST-17 REEFER ---
    if (directorState === 'TRANSIT_CHASE_CAM' && LIVE_REEFER_POSE.initialized && !userOrbiting.current) {
      _chaseRight.set(-LIVE_REEFER_POSE.forward.z, 0, LIVE_REEFER_POSE.forward.x).normalize();
      _chasePos
        .copy(LIVE_REEFER_POSE.position)
        .addScaledVector(LIVE_REEFER_POSE.forward, -8.2)
        .addScaledVector(_chaseRight, 1.8);
      _chasePos.y += 3.8;
      _chaseLook.copy(LIVE_REEFER_POSE.position).addScaledVector(LIVE_REEFER_POSE.forward, 6.8);
      _chaseLook.y += 1.05;

      controls.enableDamping = false;
      springDampVec3(camera.position, _chasePos, camPosVel.current, 0.28, dt);
      springDampVec3(controls.target, _chaseLook, camTargetVel.current, 0.22, dt);
      camera.lookAt(controls.target);
      controls.update();
      return;
    }

    // --- 3RD-PERSON EXPLORER & QR PHONE SCAN CAMERA ---
    if (playMode === 'thirdPerson') {
      if (scanCameraOverride.current.active) {
        controls.enableDamping = userOrbiting.current;
        if (!userOrbiting.current) {
          springDampVec3(camera.position, scanCameraOverride.current.camPos, camPosVel.current, 0.22, dt);
          springDampVec3(controls.target, scanCameraOverride.current.lookAt, camTargetVel.current, 0.22, dt);
          camera.lookAt(controls.target);
        }
        controls.update();
        return;
      }

      // AST-53 roof clearance guard so camera never clips inside the Frozen Annex roof!
      const nearAnnex =
        playerPos.current.x > 13 &&
        playerPos.current.x < 30 &&
        playerPos.current.z > 5 &&
        playerPos.current.z < 18;
      const camYOffset = nearAnnex ? 6.8 : 4.6;
      const camZOffset = nearAnnex ? 8.2 : 6.4;

      scratchDesired.set(
        playerPos.current.x - 3.6,
        playerPos.current.y + camYOffset,
        playerPos.current.z + camZOffset
      );
      scratchTarget.set(playerPos.current.x, playerPos.current.y + 1.25, playerPos.current.z);
      controls.enableDamping = userOrbiting.current;
      if (!userOrbiting.current) {
        springDampVec3(camera.position, scratchDesired, camPosVel.current, 0.24, dt);
        springDampVec3(controls.target, scratchTarget, camTargetVel.current, 0.2, dt);
        camera.lookAt(controls.target);
      }
      controls.update();
      return;
    }

    // --- 1ST-PERSON WALK ---
    if (playMode === 'firstPerson' && userOrbiting.current) {
      controls.enableDamping = true;
      const speed = (keys.current['shift'] ? 12 : 6.5) * dt;
      camera.getWorldDirection(scratchForward);
      scratchForward.y = 0;
      scratchForward.normalize();
      scratchRight.crossVectors(scratchForward, THREE.Object3D.DEFAULT_UP).normalize();

      scratchMove.set(0, 0, 0);
      if (keys.current['w'] || keys.current['arrowup']) scratchMove.add(scratchForward);
      if (keys.current['s'] || keys.current['arrowdown']) scratchMove.sub(scratchForward);
      if (keys.current['d'] || keys.current['arrowright']) scratchMove.add(scratchRight);
      if (keys.current['a'] || keys.current['arrowleft']) scratchMove.sub(scratchRight);

      if (scratchMove.lengthSq() > 0) {
        scratchMove.normalize().multiplyScalar(speed);
        camera.position.x = THREE.MathUtils.clamp(camera.position.x + scratchMove.x, -64, 68);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z + scratchMove.z, -18, 22);
        const gy = sampleTerrainHeight(camera.position.x, camera.position.z);
        camera.position.y = gy + 1.85;
        controls.target.add(scratchMove);
        controls.target.y = gy + 1.65;
      }
      controls.update();
      return;
    }

    // --- GUIDED JOURNEY & OVERVIEW ---
    if (!userOrbiting.current) {
      controls.enableDamping = false;
      const driftAmp = playMode === 'overview' ? 2.4 : playMode === 'firstPerson' ? 0 : 1.1;
      scratchDesired.set(
        basePos.current.x + Math.sin(t * 0.28) * driftAmp,
        basePos.current.y + Math.cos(t * 0.22) * (driftAmp * 0.22),
        basePos.current.z
      );
      const smoothTime = isTransitioning.current ? 0.32 : 0.48;
      springDampVec3(camera.position, scratchDesired, camPosVel.current, smoothTime, dt);
      springDampVec3(controls.target, baseTarget.current, camTargetVel.current, smoothTime, dt);
      camera.lookAt(controls.target);
      controls.update();

      if (camera.position.distanceTo(scratchDesired) < 0.35 && controls.target.distanceTo(baseTarget.current) < 0.35) {
        isTransitioning.current = false;
      }

      if (playMode === 'firstPerson' && camera.position.distanceTo(basePos.current) < 0.4) {
        userOrbiting.current = true;
      }
    } else {
      camPosVel.current.set(0, 0, 0);
      camTargetVel.current.set(0, 0, 0);
      controls.enableDamping = true;
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -72, 72);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -26, 26);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.5, 22);
      controls.update();
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.075}
        enablePan={true}
        enableRotate={true}
        enableZoom={true}
        minDistance={playMode === 'firstPerson' ? 2 : 4}
        maxDistance={playMode === 'firstPerson' ? 12 : 120}
        minPolarAngle={0.22}
        maxPolarAngle={playMode === 'firstPerson' ? Math.PI / 2.02 : Math.PI / 2.22}
        onStart={() => {
          userOrbiting.current = true;
        }}
      />

      <PlayerController
        visible={playMode === 'thirdPerson'}
        playerPosRef={playerPos}
        playerYawRef={playerYaw}
        keysRef={keys}
        scanCameraOverrideRef={scanCameraOverride}
      />
    </>
  );
};
