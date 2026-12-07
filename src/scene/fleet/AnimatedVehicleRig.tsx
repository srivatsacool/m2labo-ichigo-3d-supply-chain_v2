import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VoxelModel } from '@/scene/core/VoxelModel';
import {
  getConnectorStartU,
  getMasterCorridorLength,
  sampleMasterLaneInto,
} from '@/scene/core/Splines';
import type { AssetId } from '@/data/assetCatalog';
import { useWorldStore } from '@/stores/useWorldStore';

export interface VehicleKinematics {
  speed: number;
  isBraking: boolean;
  roll: number;
  portalScale: number;
}

export interface AnimatedVehicleRigProps {
  assetId: AssetId;
  scale?: number;
  isScooter?: boolean;
  isPaused?: boolean;
  kinematicsRef?: React.MutableRefObject<VehicleKinematics>;
  onClick?: () => void;
  children?: React.ReactNode;
}

let cachedVehicleShadowTex: THREE.CanvasTexture | null = null;
function getVehicleContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedVehicleShadowTex) return cachedVehicleShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 6, 32, 32, 30);
    grad.addColorStop(0, 'rgba(7, 11, 20, 0.85)');
    grad.addColorStop(0.55, 'rgba(7, 11, 20, 0.45)');
    grad.addColorStop(1, 'rgba(7, 11, 20, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedVehicleShadowTex = tex;
  return tex;
}

const _ambientPos = new THREE.Vector3();
const _ambientQuat = new THREE.Quaternion();

/**
 * Wraps any Froxel vehicle GLB with:
 * - Speed/displacement-driven rotating voxel wheel assemblies at exact axle coordinates
 * - Braking nose-dive, cornering body roll, suspension spring-bob & portal scale fade
 * - Grounded contact shadow ellipse + dynamic warm headlights & crimson brake lights
 * Zero setState inside useFrame, zero per-frame allocations!
 */
export const AnimatedVehicleRig: React.FC<AnimatedVehicleRigProps> = ({
  assetId,
  scale = 0.78,
  isScooter = false,
  isPaused = false,
  kinematicsRef,
  onClick,
  children,
}) => {
  const rootRef = useRef<THREE.Group | null>(null);
  const bodyRef = useRef<THREE.Group | null>(null);
  const wheelRefs = useRef<Array<THREE.Group | null>>([]);
  const brakeMatLeftRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const brakeMatRightRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const prevWorldPos = useRef(new THREE.Vector3());
  const curWorldPos = useMemo(() => new THREE.Vector3(), []);
  const initialized = useRef(false);
  const wheelAngle = useRef(0);
  const smoothPitch = useRef(0);
  const smoothRoll = useRef(0);

  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const lightsOn = timeOfDay === 'dawn' || timeOfDay === 'sunset';
  const shadowTex = useMemo(() => getVehicleContactShadowTexture(), []);

  const axles = useMemo<Array<[number, number, number]>>(
    () =>
      isScooter
        ? [
            [0, 0.24, 0.55],
            [0, 0.24, -0.55],
          ]
        : [
            [-0.86, 0.34, 1.32],
            [0.86, 0.34, 1.32],
            [-0.86, 0.34, -1.25],
            [0.86, 0.34, -1.25],
          ],
    [isScooter]
  );

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const kin = kinematicsRef?.current;
    const radius = isScooter ? 0.24 : 0.34;

    if (rootRef.current) {
      if (kin) {
        const portal = THREE.MathUtils.clamp(kin.portalScale, 0.001, 1);
        rootRef.current.scale.setScalar(portal);
        wheelAngle.current += (kin.speed * dt) / radius;
      } else {
        rootRef.current.getWorldPosition(curWorldPos);
        if (!initialized.current) {
          prevWorldPos.current.copy(curWorldPos);
          initialized.current = true;
        }
        const dist = curWorldPos.distanceTo(prevWorldPos.current);
        prevWorldPos.current.copy(curWorldPos);
        if (dist > 0.001 && dist < 4.0) {
          wheelAngle.current += dist / radius;
        }
      }

      wheelRefs.current.forEach((w) => {
        if (w) w.rotation.x = wheelAngle.current;
      });

      const effectiveSpeed = kin ? kin.speed : isPaused ? 0 : 4.5;
      const isBraking = kin ? kin.isBraking : isPaused;

      if (bodyRef.current) {
        const isMoving = effectiveSpeed > 0.22 && !isPaused;
        bodyRef.current.position.y = isMoving
          ? Math.abs(Math.sin(t * 11)) * 0.036
          : Math.sin(t * 24) * 0.01;

        const targetPitch = isBraking ? 0.042 : THREE.MathUtils.clamp(-effectiveSpeed * 0.0018, -0.018, 0);
        const targetRoll = kin ? THREE.MathUtils.clamp(kin.roll, -0.085, 0.085) : isMoving ? Math.sin(t * 4.5) * 0.016 : 0;
        const dampFactor = 1 - Math.exp(-9 * dt);
        smoothPitch.current = THREE.MathUtils.lerp(smoothPitch.current, targetPitch, dampFactor);
        smoothRoll.current = THREE.MathUtils.lerp(smoothRoll.current, targetRoll, dampFactor);

        bodyRef.current.rotation.x = smoothPitch.current;
        bodyRef.current.rotation.z = smoothRoll.current;
      }

      const brakeIntensity = isBraking ? 3.1 : lightsOn ? 1.05 : 0.16;
      if (brakeMatLeftRef.current) brakeMatLeftRef.current.emissiveIntensity = brakeIntensity;
      if (brakeMatRightRef.current) brakeMatRightRef.current.emissiveIntensity = brakeIntensity;
    }
  });

  return (
    <group ref={rootRef}>
      {/* Grounded contact shadow ellipse */}
      <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[isScooter ? 1.25 : 2.35, isScooter ? 2.0 : 4.3]} />
        <meshBasicMaterial
          map={shadowTex ?? undefined}
          color={shadowTex ? '#ffffff' : '#090D16'}
          transparent
          opacity={shadowTex ? 0.42 : 0.32}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      <group ref={bodyRef}>
        <VoxelModel assetId={assetId} scale={scale} cursorPointer={!!onClick} onClick={onClick} />
        {children}

        {/* Headlights (glow warmly at Dawn & Sunset) */}
        {!isScooter && (
          <>
            <mesh position={[-0.65, 0.72, 2.02]}>
              <boxGeometry args={[0.26, 0.18, 0.08]} />
              <meshStandardMaterial
                color="#FFF6CC"
                emissive="#FFE082"
                emissiveIntensity={lightsOn ? 2.4 : 0.2}
              />
            </mesh>
            <mesh position={[0.65, 0.72, 2.02]}>
              <boxGeometry args={[0.26, 0.18, 0.08]} />
              <meshStandardMaterial
                color="#FFF6CC"
                emissive="#FFE082"
                emissiveIntensity={lightsOn ? 2.4 : 0.2}
              />
            </mesh>
            {/* Crimson Brake Lights (flare bright when braking or paused at gates) */}
            <mesh position={[-0.65, 0.72, -2.02]}>
              <boxGeometry args={[0.24, 0.16, 0.08]} />
              <meshStandardMaterial
                ref={brakeMatLeftRef}
                color="#EF4444"
                emissive="#FF2D20"
                emissiveIntensity={isPaused ? 3.1 : lightsOn ? 1.05 : 0.16}
              />
            </mesh>
            <mesh position={[0.65, 0.72, -2.02]}>
              <boxGeometry args={[0.24, 0.16, 0.08]} />
              <meshStandardMaterial
                ref={brakeMatRightRef}
                color="#EF4444"
                emissive="#FF2D20"
                emissiveIntensity={isPaused ? 3.1 : lightsOn ? 1.05 : 0.16}
              />
            </mesh>
          </>
        )}
      </group>

      {/* True Spinning Voxel Wheel Assemblies with visible hubcap spokes */}
      {axles.map((pos, idx) => (
        <group
          key={idx}
          ref={(el) => {
            wheelRefs.current[idx] = el;
          }}
          position={pos}
        >
          <mesh castShadow>
            <boxGeometry args={[isScooter ? 0.18 : 0.24, isScooter ? 0.42 : 0.58, isScooter ? 0.42 : 0.58]} />
            <meshStandardMaterial color="#181C20" roughness={0.9} />
          </mesh>
          {/* Bright hubcap bar so wheel spin is unmistakably visible on camera */}
          <mesh>
            <boxGeometry args={[isScooter ? 0.22 : 0.28, isScooter ? 0.12 : 0.18, isScooter ? 0.3 : 0.42]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.4} metalness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Living Ambient Highway Traffic (voxel commuter cars cruising cleanly along the master corridor
 * with smooth quaternion slerp orientation, headway separation, and portal scale fade).
 */
export const AmbientHighwayTraffic: React.FC<{ tourSpeed: number }> = ({ tourSpeed }) => {
  const carRefs = useRef<Array<THREE.Group | null>>([]);
  const wheelRefs = useRef<Array<THREE.Mesh | null>>([]);
  const cars = useMemo(
    () => [
      { t0: 0.18, speed: 6.2, offset: 2.55, reverse: false, color: '#64748B' },
      { t0: 0.72, speed: 5.6, offset: -2.45, reverse: true, color: '#475569' },
      { t0: 0.26, speed: 6.0, offset: -2.45, reverse: true, color: '#CBD5E1' },
    ],
    []
  );
  const progress = useRef(cars.map((c) => c.t0));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * tourSpeed;
    const totalLen = getMasterCorridorLength();
    const uMin = 0.06;
    const uMax = Math.max(uMin + 0.1, getConnectorStartU() - 0.04);
    const spanMeters = (uMax - uMin) * totalLen;
    const slerpAlpha = 1 - Math.exp(-10 * Math.min(delta, 0.05));

    cars.forEach((c, idx) => {
      let localSpeed = c.speed;
      // Headway guard between the two westbound ambient cars (indices 1 & 2)
      if (idx === 1 || idx === 2) {
        const otherIdx = idx === 1 ? 2 : 1;
        const pSelf = progress.current[idx];
        const pOther = progress.current[otherIdx];
        const aheadGap = ((pOther - pSelf + 1) % 1) * spanMeters;
        if (aheadGap > 0 && aheadGap < 11) {
          localSpeed *= THREE.MathUtils.clamp((aheadGap - 4) / 7, 0.25, 1);
        }
      }

      progress.current[idx] = (progress.current[idx] + (localSpeed * dt) / spanMeters) % 1;
      const p = progress.current[idx];
      const u = c.reverse
        ? THREE.MathUtils.lerp(uMax, uMin, p)
        : THREE.MathUtils.lerp(uMin, uMax, p);

      sampleMasterLaneInto(u, c.offset, _ambientPos, _ambientQuat, c.reverse);
      const fadeIn = THREE.MathUtils.smoothstep(p, 0.0, 0.06);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(p, 0.94, 1.0);
      const portalScale = Math.max(0.001, Math.min(fadeIn, fadeOut));

      const grp = carRefs.current[idx];
      if (grp) {
        grp.position.set(_ambientPos.x, _ambientPos.y + 0.08, _ambientPos.z);
        grp.quaternion.slerp(_ambientQuat, slerpAlpha);
        grp.scale.setScalar(portalScale);
      }
      const w = wheelRefs.current[idx];
      if (w) w.rotation.x += (localSpeed * dt) / 0.18;
    });
  });

  return (
    <group name="ambient-highway-traffic">
      {cars.map((c, idx) => (
        <group
          key={idx}
          ref={(el) => {
            carRefs.current[idx] = el;
          }}
        >
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[1.15, 0.48, 2.2]} />
            <meshStandardMaterial color={c.color} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.85, -0.1]} castShadow>
            <boxGeometry args={[0.98, 0.42, 1.15]} />
            <meshStandardMaterial color="#E2F1FA" roughness={0.3} />
          </mesh>
          <mesh
            ref={(el) => {
              wheelRefs.current[idx] = el;
            }}
            position={[0, 0.22, 0.65]}
          >
            <boxGeometry args={[1.28, 0.36, 0.36]} />
            <meshStandardMaterial color="#181C20" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
