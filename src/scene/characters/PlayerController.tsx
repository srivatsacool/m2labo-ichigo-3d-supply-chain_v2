import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { VoxelModel } from '@/scene/core/VoxelModel';
import { sampleTerrainHeight } from '@/scene/terrain/ContinuousTerrain';
import { resolveQrStation } from '@/data/qrStations';
import { useWorldStore } from '@/stores/useWorldStore';
import { soundEngine } from '@/audio/SoundEngine';

function resolveWorldQrStation(stationOrGate: string) {
  const station = resolveQrStation(stationOrGate);
  if (station.gateCode === 'QR-10' || station.id === 'QR-10') {
    return {
      ...station,
      pedestalPos: [6.2, 3.08, 3.6] as [number, number, number],
      standPos: [6.2, 3.08, 5.1] as [number, number, number],
      approachStartPos: [10.0, 3.08, 6.2] as [number, number, number],
      faceYaw: Math.PI,
      camOffset: [-3.2, 2.3, 4.4] as [number, number, number],
    };
  }
  return station;
}

function playScanConfirmTone() {
  soundEngine.playQrChime();
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 739.99, 987.77].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, now + idx * 0.065);
      g.gain.exponentialRampToValueAtTime(0.075, now + idx * 0.065 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.32);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.35);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // ignore autoplay restriction
  }
}

function normalizeAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

function lerpAngle(a: number, b: number, t: number): number {
  const diff = normalizeAngle(b - a);
  return a + diff * t;
}

export interface PlayerControllerProps {
  visible: boolean;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
  keysRef: React.MutableRefObject<Record<string, boolean>>;
  scanCameraOverrideRef: React.MutableRefObject<{
    active: boolean;
    camPos: THREE.Vector3;
    lookAt: THREE.Vector3;
  }>;
}

/**
 * Lifelike Articulated M²Labo Field Operator + Click-to-QR Mobile Phone Scan Choreography:
 * - Pelvis -> Torso -> Head (cap + eyes + look-at + nod) + Upper/Forearm/Hand + Thigh/Shin/Foot
 * - Distance-driven stride + knee bend + counter-rotated hips/shoulders (zero ice-skating!)
 * - Soft dark contact shadow disc under boots (zero bright neon foot ring!)
 * - Click ANY QR pedestal -> walks up -> pulls out glowing AST-76 smartphone -> laser scan beam + chime -> badge + ERP/gate trigger!
 */
export const PlayerController: React.FC<PlayerControllerProps> = ({
  visible,
  playerPosRef,
  playerYawRef,
  keysRef,
  scanCameraOverrideRef,
}) => {
  const { camera } = useThree();
  const activeQrScan = useWorldStore((s) => s.activeQrScan);
  const completeQrScan = useWorldStore((s) => s.completeQrScan);
  const cancelQrScan = useWorldStore((s) => s.cancelQrScan);

  const [badgeInfo, setBadgeInfo] = useState<{ text: string; pos: [number, number, number] } | null>(null);

  // Articulated rig refs
  const rootRef = useRef<THREE.Group | null>(null);
  const pelvisRef = useRef<THREE.Group | null>(null);
  const torsoRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const leftUpperArmRef = useRef<THREE.Group | null>(null);
  const leftForearmRef = useRef<THREE.Group | null>(null);
  const rightUpperArmRef = useRef<THREE.Group | null>(null);
  const rightForearmRef = useRef<THREE.Group | null>(null);
  const phoneGroupRef = useRef<THREE.Group | null>(null);
  const scanBeamRef = useRef<THREE.Group | null>(null);
  const scanLaserBarRef = useRef<THREE.Mesh | null>(null);
  const phoneScreenMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const leftThighRef = useRef<THREE.Group | null>(null);
  const leftShinRef = useRef<THREE.Group | null>(null);
  const rightThighRef = useRef<THREE.Group | null>(null);
  const rightShinRef = useRef<THREE.Group | null>(null);
  const destRingRef = useRef<THREE.Mesh | null>(null);
  const dustRef = useRef<THREE.InstancedMesh | null>(null);

  // Motion & choreography state (strictly refs inside useFrame!)
  const velocity = useRef(new THREE.Vector3());
  const stridePhase = useRef(0);
  const prevStepSign = useRef(1);
  const lastSeq = useRef(0);

  const scanState = useRef<{
    phase: 'idle' | 'walking' | 'scanning';
    timer: number;
    confirmed: boolean;
    station: ReturnType<typeof resolveQrStation> | null;
  }>({
    phase: 'idle',
    timer: 0,
    confirmed: false,
    station: null,
  });

  // Dust particle pool (12 puffs)
  const dustPool = useMemo(
    () =>
      Array.from({ length: 12 }, () => ({
        active: false,
        life: 0,
        pos: new THREE.Vector3(0, -100, 0),
        vel: new THREE.Vector3(),
      })),
    []
  );
  const dustCursor = useRef(0);

  // Scratch vectors (zero per-frame allocations)
  const scratchForward = useMemo(() => new THREE.Vector3(), []);
  const scratchRight = useMemo(() => new THREE.Vector3(), []);
  const scratchInput = useMemo(() => new THREE.Vector3(), []);
  const scratchDesiredVel = useMemo(() => new THREE.Vector3(), []);
  const scratchDummy = useMemo(() => new THREE.Object3D(), []);

  // React to new startQrScan requests
  useEffect(() => {
    if (!activeQrScan || activeQrScan.seq === lastSeq.current) return;
    lastSeq.current = activeQrScan.seq;
    const station = resolveWorldQrStation(activeQrScan.stationId);

    // If far from target station (> 18m), start gracefully along the clear approach sidewalk (~6m away)
    const dist = Math.hypot(
      playerPosRef.current.x - station.standPos[0],
      playerPosRef.current.z - station.standPos[2]
    );
    if (dist > 18) {
      playerPosRef.current.set(...station.approachStartPos);
      velocity.current.set(0, 0, 0);
    }

    scanState.current = {
      phase: 'walking',
      timer: 0,
      confirmed: false,
      station,
    };
    setBadgeInfo(null);
  }, [activeQrScan, playerPosRef]);

  const spawnDust = (x: number, y: number, z: number) => {
    const p = dustPool[dustCursor.current];
    dustCursor.current = (dustCursor.current + 1) % dustPool.length;
    p.active = true;
    p.life = 0;
    p.pos.set(x, y + 0.08, z);
    p.vel.set((Math.random() - 0.5) * 0.4, 0.45 + Math.random() * 0.25, (Math.random() - 0.5) * 0.4);
  };

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const st = scanState.current;

    if (!visible) {
      scanCameraOverrideRef.current.active = false;
      return;
    }

    // Check manual WASD / Arrow input — cancels active auto-scan immediately!
    const k = keysRef.current;
    const manualInputActive = !!(
      k['w'] || k['s'] || k['a'] || k['d'] ||
      k['arrowup'] || k['arrowdown'] || k['arrowleft'] || k['arrowright']
    );
    if (manualInputActive && st.phase !== 'idle') {
      st.phase = 'idle';
      st.station = null;
      scanCameraOverrideRef.current.active = false;
      if (phoneGroupRef.current) phoneGroupRef.current.visible = false;
      if (scanBeamRef.current) scanBeamRef.current.visible = false;
      if (destRingRef.current) destRingRef.current.visible = false;
      cancelQrScan();
    }

    // 1. Compute desired horizontal velocity (either manual WASD or auto-walk to QR pedestal)
    scratchDesiredVel.set(0, 0, 0);

    if (st.phase === 'walking' && st.station) {
      const dx = st.station.standPos[0] - playerPosRef.current.x;
      const dz = st.station.standPos[2] - playerPosRef.current.z;
      const dist = Math.hypot(dx, dz);

      // Update destination ring
      if (destRingRef.current) {
        destRingRef.current.visible = true;
        destRingRef.current.position.set(st.station.standPos[0], st.station.standPos[1] + 0.06, st.station.standPos[2]);
        const rs = 0.85 + Math.sin(t * 5) * 0.14;
        destRingRef.current.scale.set(rs, 1, rs);
      }

      // Over-the-shoulder scan camera framing engages smoothly during walk-up
      scanCameraOverrideRef.current.active = true;
      scanCameraOverrideRef.current.camPos.set(
        st.station.standPos[0] + st.station.camOffset[0],
        st.station.standPos[1] + st.station.camOffset[1],
        st.station.standPos[2] + st.station.camOffset[2]
      );
      scanCameraOverrideRef.current.lookAt.set(
        (st.station.standPos[0] + st.station.pedestalPos[0]) * 0.5,
        st.station.standPos[1] + 1.25,
        (st.station.standPos[2] + st.station.pedestalPos[2]) * 0.5
      );

      if (dist > 0.28) {
        const walkSpeed = dist > 1.6 ? 6.6 : THREE.MathUtils.lerp(2.4, 6.6, dist / 1.6);
        scratchDesiredVel.set((dx / dist) * walkSpeed, 0, (dz / dist) * walkSpeed);
      } else {
        // Arrived cleanly at QR pedestal! Transition to smartphone scan phase
        playerPosRef.current.x = st.station.standPos[0];
        playerPosRef.current.z = st.station.standPos[2];
        velocity.current.set(0, 0, 0);
        st.phase = 'scanning';
        st.timer = 0;
        st.confirmed = false;
        if (destRingRef.current) destRingRef.current.visible = false;
      }
    } else if (st.phase === 'scanning' && st.station) {
      scanCameraOverrideRef.current.active = true;
      playerYawRef.current = lerpAngle(playerYawRef.current, st.station.faceYaw, 1 - Math.exp(-12 * dt));
      st.timer += dt;

      if (st.timer >= 1.55 && !st.confirmed) {
        st.confirmed = true;
        playScanConfirmTone();
        completeQrScan(st.station.id, st.station.gateCode);
        setBadgeInfo({
          text: st.station.badgeText,
          pos: [st.station.pedestalPos[0], st.station.pedestalPos[1] + 2.35, st.station.pedestalPos[2]],
        });
        window.setTimeout(() => setBadgeInfo(null), 2600);
      }

      if (st.timer >= 3.1) {
        const scannedGate = st.station.gateCode;
        st.phase = 'idle';
        st.station = null;
        scanCameraOverrideRef.current.active = false;
        const storeState = useWorldStore.getState();
        if (scannedGate === 'QR-04' && storeState.directorMode === 'cinema') {
          storeState.startChaseCam();
        } else if (storeState.directorState === 'QR_GATE_CUTSCENE') {
          storeState.setDirectorState('ZONE_IDLE');
        }
      }
    } else {
      // Manual WASD / Arrow movement
      if (destRingRef.current) destRingRef.current.visible = false;
      scanCameraOverrideRef.current.active = false;

      camera.getWorldDirection(scratchForward);
      scratchForward.y = 0;
      scratchForward.normalize();
      scratchRight.crossVectors(scratchForward, THREE.Object3D.DEFAULT_UP).normalize();

      scratchInput.set(0, 0, 0);
      if (k['w'] || k['arrowup']) scratchInput.add(scratchForward);
      if (k['s'] || k['arrowdown']) scratchInput.sub(scratchForward);
      if (k['d'] || k['arrowright']) scratchInput.add(scratchRight);
      if (k['a'] || k['arrowleft']) scratchInput.sub(scratchRight);

      if (scratchInput.lengthSq() > 0) {
        scratchInput.normalize();
        const maxSpeed = k['shift'] ? 9.5 : 5.4;
        scratchDesiredVel.copy(scratchInput).multiplyScalar(maxSpeed);
      }
    }

    // Smooth acceleration / deceleration damping
    const damp = 1 - Math.exp(-11 * dt);
    velocity.current.lerp(scratchDesiredVel, damp);

    const horizSpeed = Math.hypot(velocity.current.x, velocity.current.z);
    if (horizSpeed > 0.04) {
      playerPosRef.current.x = THREE.MathUtils.clamp(playerPosRef.current.x + velocity.current.x * dt, -64, 68);
      playerPosRef.current.z = THREE.MathUtils.clamp(playerPosRef.current.z + velocity.current.z * dt, -18, 22);
      if (st.phase !== 'scanning') {
        const targetYaw = Math.atan2(velocity.current.x, velocity.current.z);
        playerYawRef.current = lerpAngle(playerYawRef.current, targetYaw, 1 - Math.exp(-12 * dt));
      }
    }

    const groundY = sampleTerrainHeight(playerPosRef.current.x, playerPosRef.current.z);
    playerPosRef.current.y = THREE.MathUtils.lerp(playerPosRef.current.y, groundY + 0.02, 1 - Math.exp(-16 * dt));

    if (rootRef.current) {
      rootRef.current.position.copy(playerPosRef.current);
      rootRef.current.rotation.y = playerYawRef.current;
    }

    // 2. Articulated Gait & Mobile Phone Scan Animation
    const speedRatio = THREE.MathUtils.clamp(horizSpeed / 5.4, 0, 1.5);
    if (horizSpeed > 0.25) {
      stridePhase.current += horizSpeed * dt * 2.55;
      const curSign = Math.sin(stridePhase.current) >= 0 ? 1 : -1;
      if (curSign !== prevStepSign.current) {
        prevStepSign.current = curSign;
        spawnDust(playerPosRef.current.x, groundY, playerPosRef.current.z);
      }
    }

    const p = stridePhase.current;
    const isWalking = horizSpeed > 0.25;
    const swing = isWalking ? Math.sin(p) * 0.65 * Math.min(1.15, speedRatio) : 0;

    // Pelvis bounce + counter-rotation + breathing idle
    if (pelvisRef.current) {
      const walkBob = isWalking ? Math.abs(Math.sin(p)) * 0.075 : Math.sin(t * 2.2) * 0.018;
      pelvisRef.current.position.y = 0.62 + walkBob;
      pelvisRef.current.rotation.y = isWalking ? Math.sin(p) * 0.1 : Math.sin(t * 1.2) * 0.02;
    }

    // Torso lean & counter-twist (extra anticipation lean while sprinting)
    if (torsoRef.current) {
      const sprintLean = horizSpeed > 6.5 ? 0.15 : 0.08 * speedRatio;
      torsoRef.current.rotation.x = isWalking ? sprintLean : Math.sin(t * 2.2) * 0.015;
      torsoRef.current.rotation.y = isWalking ? -Math.sin(p) * 0.12 : 0;
    }

    // Legs & knees (genuine knee flexion on backswing!)
    if (leftThighRef.current && leftShinRef.current) {
      leftThighRef.current.rotation.x = swing;
      leftShinRef.current.rotation.x = isWalking ? Math.max(0, -Math.sin(p)) * 0.92 : 0;
    }
    if (rightThighRef.current && rightShinRef.current) {
      rightThighRef.current.rotation.x = -swing;
      rightShinRef.current.rotation.x = isWalking ? Math.max(0, Math.sin(p)) * 0.92 : 0;
    }

    // Arms + AST-76 Smartphone Pull-Out + Holographic Scan Beam + Head Nod + Overhead Wave All-Clear
    if (st.phase === 'scanning') {
      const scanT = st.timer;
      // 0..0.45s raise phone | 0.45..1.65s laser scan | 1.55..2.65s wave all-clear | 2.65..3.10s lower
      let raise = 0;
      if (scanT < 0.45) {
        raise = scanT / 0.45;
      } else if (scanT < 2.2) {
        raise = 1;
      } else {
        raise = Math.max(0, 1 - (scanT - 2.2) / 0.75);
      }
      const smoothRaise = raise < 0.5
        ? 4 * raise * raise * raise
        : 1 - Math.pow(-2 * raise + 2, 3) / 2;

      if (rightUpperArmRef.current && rightForearmRef.current) {
        rightUpperArmRef.current.rotation.x = THREE.MathUtils.lerp(0.1, -0.95, smoothRaise);
        rightUpperArmRef.current.rotation.z = THREE.MathUtils.lerp(-0.08, 0.2, smoothRaise);
        rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(-0.15, -0.88, smoothRaise);
      }

      // Left arm: assists during scan, then rises overhead for an unmistakable All-Clear Hand Wave!
      if (leftUpperArmRef.current && leftForearmRef.current) {
        if (scanT >= 1.55 && scanT <= 2.75) {
          const wBlend = Math.min(1, (scanT - 1.55) / 0.25) * (scanT > 2.45 ? Math.max(0, (2.75 - scanT) / 0.3) : 1);
          const waveOsc = Math.sin((scanT - 1.55) * 14) * 0.28;
          leftUpperArmRef.current.rotation.x = THREE.MathUtils.lerp(-0.55, -2.42, wBlend);
          leftUpperArmRef.current.rotation.z = THREE.MathUtils.lerp(0.06, 0.36 + waveOsc, wBlend);
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(-0.75, -0.32, wBlend);
        } else {
          leftUpperArmRef.current.rotation.x = THREE.MathUtils.lerp(0.08, -0.55, smoothRaise);
          leftUpperArmRef.current.rotation.z = 0.06;
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(-0.1, -0.75, smoothRaise);
        }
      }
      if (phoneGroupRef.current) {
        phoneGroupRef.current.visible = scanT > 0.14 && scanT < 2.65;
      }
      const beamActive = scanT >= 0.45 && scanT <= 1.65;
      if (scanBeamRef.current) {
        scanBeamRef.current.visible = beamActive;
      }
      if (scanLaserBarRef.current && beamActive) {
        scanLaserBarRef.current.position.y = Math.sin(scanT * 14) * 0.25;
      }
      if (phoneScreenMatRef.current) {
        phoneScreenMatRef.current.emissiveIntensity = st.confirmed ? 3.2 : 1.5;
      }
      if (headRef.current) {
        const nod = scanT >= 1.55 && scanT <= 2.0 ? Math.sin(((scanT - 1.55) / 0.45) * Math.PI * 2) * 0.24 : 0;
        headRef.current.rotation.x = 0.18 * smoothRaise + nod;
        headRef.current.rotation.y = -0.1 * smoothRaise;
      }
    } else {
      if (phoneGroupRef.current) phoneGroupRef.current.visible = false;
      if (scanBeamRef.current) scanBeamRef.current.visible = false;

      if (leftUpperArmRef.current && leftForearmRef.current) {
        leftUpperArmRef.current.rotation.x = isWalking ? -swing * 0.72 : Math.sin(t * 2.0) * 0.04;
        leftForearmRef.current.rotation.x = isWalking ? -0.35 : -0.12;
      }
      if (rightUpperArmRef.current && rightForearmRef.current) {
        rightUpperArmRef.current.rotation.x = isWalking ? swing * 0.72 : -Math.sin(t * 2.0) * 0.04;
        rightUpperArmRef.current.rotation.z = -0.06;
        rightForearmRef.current.rotation.x = isWalking ? -0.35 : -0.12;
      }
      if (headRef.current) {
        headRef.current.rotation.x = isWalking ? -0.04 : Math.sin(t * 1.5) * 0.04;
        headRef.current.rotation.y = isWalking ? 0 : Math.sin(t * 0.9) * 0.22;
      }
    }

    // 3. Update Footstep Dust Puffs
    if (dustRef.current) {
      dustPool.forEach((dp, i) => {
        if (!dp.active) {
          scratchDummy.position.set(0, -100, 0);
          scratchDummy.scale.set(0.001, 0.001, 0.001);
          scratchDummy.updateMatrix();
          dustRef.current!.setMatrixAt(i, scratchDummy.matrix);
          return;
        }
        dp.life += dt;
        if (dp.life >= 0.48) {
          dp.active = false;
        } else {
          dp.pos.addScaledVector(dp.vel, dt);
          const norm = dp.life / 0.48;
          const sc = Math.sin(norm * Math.PI) * 0.28;
          scratchDummy.position.copy(dp.pos);
          scratchDummy.scale.set(sc, sc * 0.65, sc);
          scratchDummy.rotation.set(0, norm * 2, 0);
          scratchDummy.updateMatrix();
          dustRef.current!.setMatrixAt(i, scratchDummy.matrix);
        }
      });
      dustRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={rootRef} visible={visible} position={[16, 3.05, 5.2]}>
        {/* Soft Dark Ground Contact Shadow Disc (replaces harsh bright green ring!) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[0.46, 18]} />
          <meshBasicMaterial color="#0F172A" transparent opacity={0.3} depthWrite={false} />
        </mesh>

        {/* Pelvis / Hip Root */}
        <group ref={pelvisRef} position={[0, 0.62, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.16, 0.24]} />
            <meshStandardMaterial color="#1E293B" roughness={0.85} />
          </mesh>

          {/* Left Leg (Thigh -> Knee/Shin -> Boot) */}
          <group ref={leftThighRef} position={[-0.12, -0.04, 0]}>
            <mesh position={[0, -0.15, 0]} castShadow>
              <boxGeometry args={[0.17, 0.3, 0.19]} />
              <meshStandardMaterial color="#1E293B" roughness={0.85} />
            </mesh>
            <group ref={leftShinRef} position={[0, -0.29, 0]}>
              <mesh position={[0, -0.14, 0]} castShadow>
                <boxGeometry args={[0.15, 0.26, 0.17]} />
                <meshStandardMaterial color="#0F172A" roughness={0.85} />
              </mesh>
              <mesh position={[0, -0.28, 0.04]} castShadow>
                <boxGeometry args={[0.16, 0.08, 0.24]} />
                <meshStandardMaterial color="#14171A" roughness={0.9} />
              </mesh>
            </group>
          </group>

          {/* Right Leg (Thigh -> Knee/Shin -> Boot) */}
          <group ref={rightThighRef} position={[0.12, -0.04, 0]}>
            <mesh position={[0, -0.15, 0]} castShadow>
              <boxGeometry args={[0.17, 0.3, 0.19]} />
              <meshStandardMaterial color="#1E293B" roughness={0.85} />
            </mesh>
            <group ref={rightShinRef} position={[0, -0.29, 0]}>
              <mesh position={[0, -0.14, 0]} castShadow>
                <boxGeometry args={[0.15, 0.26, 0.17]} />
                <meshStandardMaterial color="#0F172A" roughness={0.85} />
              </mesh>
              <mesh position={[0, -0.28, 0.04]} castShadow>
                <boxGeometry args={[0.16, 0.08, 0.24]} />
                <meshStandardMaterial color="#14171A" roughness={0.9} />
              </mesh>
            </group>
          </group>

          {/* Upper Torso + M²Labo Forest Uniform + Crimson Badge + Head + Arms */}
          <group ref={torsoRef} position={[0, 0.08, 0]}>
            <mesh position={[0, 0.26, 0]} castShadow>
              <boxGeometry args={[0.48, 0.5, 0.26]} />
              <meshStandardMaterial color="#1D4B2C" roughness={0.78} />
            </mesh>
            {/* Hi-vis M2 pocket stripe */}
            <mesh position={[0.12, 0.32, 0.135]}>
              <boxGeometry args={[0.14, 0.08, 0.02]} />
              <meshStandardMaterial color="#D63333" roughness={0.7} />
            </mesh>

            {/* Neck & Head + Crimson Cap */}
            <group ref={headRef} position={[0, 0.56, 0]}>
              <mesh position={[0, 0.16, 0]} castShadow>
                <boxGeometry args={[0.34, 0.34, 0.34]} />
                <meshStandardMaterial color="#D69E76" roughness={0.75} />
              </mesh>
              {/* Eyes facing +Z */}
              <mesh position={[-0.08, 0.18, 0.172]}>
                <boxGeometry args={[0.05, 0.05, 0.02]} />
                <meshStandardMaterial color="#181C20" />
              </mesh>
              <mesh position={[0.08, 0.18, 0.172]}>
                <boxGeometry args={[0.05, 0.05, 0.02]} />
                <meshStandardMaterial color="#181C20" />
              </mesh>
              {/* Crimson Operator Cap + Brim */}
              <mesh position={[0, 0.36, -0.01]} castShadow>
                <boxGeometry args={[0.36, 0.13, 0.36]} />
                <meshStandardMaterial color="#D63333" roughness={0.72} />
              </mesh>
              <mesh position={[0, 0.32, 0.2]} castShadow>
                <boxGeometry args={[0.34, 0.05, 0.14]} />
                <meshStandardMaterial color="#B91C1C" roughness={0.72} />
              </mesh>
            </group>

            {/* Left Arm */}
            <group ref={leftUpperArmRef} position={[-0.31, 0.44, 0]}>
              <mesh position={[0, -0.13, 0]} castShadow>
                <boxGeometry args={[0.14, 0.26, 0.16]} />
                <meshStandardMaterial color="#1D4B2C" roughness={0.8} />
              </mesh>
              <group ref={leftForearmRef} position={[0, -0.26, 0]}>
                <mesh position={[0, -0.12, 0]} castShadow>
                  <boxGeometry args={[0.12, 0.24, 0.14]} />
                  <meshStandardMaterial color="#D69E76" roughness={0.75} />
                </mesh>
              </group>
            </group>

            {/* Right Arm + Hand-Mounted AST-76 Glowing 3D Smartphone + Holographic Scan Beam */}
            <group ref={rightUpperArmRef} position={[0.31, 0.44, 0]}>
              <mesh position={[0, -0.13, 0]} castShadow>
                <boxGeometry args={[0.14, 0.26, 0.16]} />
                <meshStandardMaterial color="#1D4B2C" roughness={0.8} />
              </mesh>
              <group ref={rightForearmRef} position={[0, -0.26, 0]}>
                <mesh position={[0, -0.12, 0]} castShadow>
                  <boxGeometry args={[0.12, 0.24, 0.14]} />
                  <meshStandardMaterial color="#D69E76" roughness={0.75} />
                </mesh>

                {/* Hand-mounted AST-76 Smartphone Prop (visible during QR scan) */}
                <group ref={phoneGroupRef} position={[0, -0.22, 0.14]} rotation={[-0.2, 0, 0]} visible={false}>
                  <VoxelModel assetId="AST-76" scale={1.35} castShadow={false} />
                  {/* Glowing emissive viewfinder screen face */}
                  <mesh position={[0, 0.17, -0.028]}>
                    <planeGeometry args={[0.11, 0.2]} />
                    <meshStandardMaterial
                      ref={phoneScreenMatRef}
                      color="#4ADE80"
                      emissive="#4ADE80"
                      emissiveIntensity={1.6}
                    />
                  </mesh>

                  {/* Holographic Emerald Scan Beam Cone aimed straight forward (+Z) at QR plaque */}
                  <group ref={scanBeamRef} position={[0, 0.17, 0.65]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
                    <mesh>
                      <coneGeometry args={[0.32, 1.2, 4, 1, true]} />
                      <meshBasicMaterial
                        color="#4ADE80"
                        transparent
                        opacity={0.34}
                        side={THREE.DoubleSide}
                        depthWrite={false}
                      />
                    </mesh>
                    <mesh ref={scanLaserBarRef}>
                      <boxGeometry args={[0.52, 0.045, 0.045]} />
                      <meshStandardMaterial color="#BBF7D0" emissive="#4ADE80" emissiveIntensity={3.0} />
                    </mesh>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* Subtle Expanding Emerald Destination Ring ONLY while walking to a clicked QR station */}
      <mesh ref={destRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.45, 0.68, 20]} />
        <meshBasicMaterial color="#4ADE80" transparent opacity={0.65} depthWrite={false} />
      </mesh>

      {/* Footstep Dust Puffs */}
      <instancedMesh ref={dustRef} args={[undefined, undefined, dustPool.length]}>
        <dodecahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#E2D9C5" transparent opacity={0.55} roughness={1} depthWrite={false} />
      </instancedMesh>

      {/* Rising 3D Scan Confirmation Badge */}
      {badgeInfo && (
        <Html position={badgeInfo.pos} center zIndexRange={[15, 0]}>
          <div className="pointer-events-none px-3 py-1 rounded-full bg-emerald-950/92 text-emerald-200 border border-emerald-400/70 text-xs font-mono-num font-bold whitespace-nowrap shadow-xl animate-bounce">
            {badgeInfo.text}
          </div>
        </Html>
      )}
    </>
  );
};
