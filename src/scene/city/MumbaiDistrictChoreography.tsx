import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { VoxelModel } from '@/scene/core/VoxelModel';
import { getPbrMaterial } from '@/scene/core/MaterialRegistry';
import { getAssetScale } from '@/scene/core/AssetScaleRegistry';
import { AnimatedVehicleRig } from '@/scene/fleet/AnimatedVehicleRig';
import { TIER_Y, WORLD_SUB_CAMERAS, type LandmarkKind } from '@/data/worldLayout';
import { useWorldStore } from '@/stores/useWorldStore';

export interface MumbaiDistrictChoreographyProps {
  showLabels: boolean;
  activeMilestone: number;
  tourSpeed: number;
  onSelectLandmark: (kind: LandmarkKind, gateCode?: string) => void;
  onSelectQrStation: (stationId: string) => void;
}

function lerpAngle(from: number, to: number, alpha: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return from + diff * alpha;
}

function easeInOutQuad(p: number): number {
  return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
}

function createColdRtoSignTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#18181B';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ZERO DROP · COLD RTO', w / 2, h / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SubZonePin: React.FC<{
  position: [number, number, number];
  code: string;
  label: string;
  accent: 'crimson' | 'cyan' | 'amber';
  active: boolean;
  onClick: () => void;
}> = ({ position, code, label, accent, active, onClick }) => {
  const dot =
    accent === 'cyan' ? 'bg-[#38BDF8]' : accent === 'amber' ? 'bg-[#F59E0B]' : 'bg-[#D63333]';

  return (
    <Html position={position} center zIndexRange={[8, 0]}>
      <button
        type="button"
        onClick={onClick}
        className={`pointer-events-auto px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition hover:scale-105 ${
          active
            ? 'bg-[#0F1E17]/82 text-white ring-1 ring-[#4ADE80] backdrop-blur-md shadow-md'
            : 'bg-white/55 text-[#0F172A] border border-white/65 backdrop-blur-md shadow-sm opacity-95 hover:opacity-100'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
        <span className="font-mono-num font-bold">{code}</span>
        <span className="hidden sm:inline opacity-90">{label}</span>
      </button>
    </Html>
  );
};

/**
 * Channel A — Live B2B Direct HoReCa Choreography (useFrame only, zero setState, zero per-frame allocations):
 * - B2B Cold Van (AST-21) pulls cleanly into [58.5, yMum + 0.04, -3.8]
 * - Rider unloads AST-14 Black Bag toward Hotel Kitchen Receiving Dock pass
 * - Executive Chef walks out of Hotel Kitchen Dock ([60.8, yMum, -7.2] -> -5.8) to inspect <= 5.0°C temp
 *   and trigger emerald QR-09 POD LED flash -> empty bag returns for Flow A!
 */
const B2BDirectChoreography: React.FC<{
  tourSpeed: number;
  onSelectLandmark: (kind: LandmarkKind, gateCode?: string) => void;
}> = ({ tourSpeed, onSelectLandmark }) => {
  const yBase = TIER_Y.MUMBAI + 0.06;
  const vanRef = useRef<THREE.Group | null>(null);
  const riderRef = useRef<THREE.Group | null>(null);
  const chefRef = useRef<THREE.Group | null>(null);
  const chefArmRef = useRef<THREE.Group | null>(null);
  const podLedRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const bagRef = useRef<THREE.Group | null>(null);
  const timer = useRef(0);
  const smoothVanYaw = useRef(Math.PI * 0.5);
  const smoothRiderYaw = useRef(Math.PI);

  useFrame((_, delta) => {
    const rawDt = Math.min(delta, 0.05);
    const dt = rawDt * tourSpeed;
    timer.current = (timer.current + dt) % 12.0;
    const c = timer.current;
    const turnAlpha = 1 - Math.exp(-8.5 * rawDt);

    // 0..2.8s: B2B Cold Van pulls cleanly into [58.5, yMum + 0.04, -3.8] -> 2.8..9.4s parked -> 9.4..12s Flow A depart
    if (vanRef.current) {
      let vx = 58.5;
      let rotY = Math.PI * 0.5;
      if (c < 2.8) {
        const p = easeInOutQuad(c / 2.8);
        vx = THREE.MathUtils.lerp(49.5, 58.5, p);
      } else if (c > 9.4) {
        const p = easeInOutQuad((c - 9.4) / 2.6);
        vx = THREE.MathUtils.lerp(58.5, 48.5, p);
        rotY = -Math.PI * 0.5;
      }
      smoothVanYaw.current = lerpAngle(smoothVanYaw.current, rotY, turnAlpha);
      const fadeIn = THREE.MathUtils.smoothstep(c, 0, 0.45);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(c, 11.55, 12.0);
      // Park deep inside dedicated Colaba B2B service bay z = -5.4 clear of arterial road
      vanRef.current.position.set(vx, TIER_Y.MUMBAI + 0.04, -5.4);
      vanRef.current.rotation.set(0, smoothVanYaw.current, 0);
      vanRef.current.scale.setScalar(Math.max(0.001, Math.min(fadeIn, fadeOut)));
    }

    // Rider carries AST-14 Black Bag from van tailgate (z=-4.1) to Hotel Kitchen Dock pass (z=-5.6), returns empty bag
    if (riderRef.current) {
      let rz = -4.1;
      let ry = Math.PI;
      if (c >= 3.0 && c < 4.8) {
        const p = easeInOutQuad((c - 3.0) / 1.8);
        rz = THREE.MathUtils.lerp(-4.1, -5.6, p);
      } else if (c >= 4.8 && c < 8.0) {
        rz = -5.6;
      } else if (c >= 8.0 && c < 9.4) {
        const p = easeInOutQuad((c - 8.0) / 1.4);
        rz = THREE.MathUtils.lerp(-5.6, -4.1, p);
        ry = 0;
      }
      smoothRiderYaw.current = lerpAngle(smoothRiderYaw.current, ry, turnAlpha);
      const walking = c >= 3.0 && c < 9.4 && (c < 4.8 || c >= 8.0);
      const bob = walking ? Math.abs(Math.sin(c * 10)) * 0.06 : 0;
      riderRef.current.position.set(59.6, yBase + bob, rz);
      riderRef.current.rotation.set(0, smoothRiderYaw.current, 0);
    }

    // Executive Chef walks out of Hotel Kitchen Dock ([60.8, yMum, -7.2] -> -5.8) to inspect temp & sign QR-09 POD
    if (chefRef.current && chefArmRef.current) {
      let cz = -7.2;
      if (c >= 3.5 && c < 5.0) {
        cz = THREE.MathUtils.lerp(-7.2, -5.8, (c - 3.5) / 1.5);
      } else if (c >= 5.0 && c < 8.2) {
        cz = -5.8;
      } else if (c >= 8.2 && c < 9.8) {
        cz = THREE.MathUtils.lerp(-5.8, -7.2, (c - 8.2) / 1.6);
      }
      chefRef.current.position.set(60.8, yBase, cz);
      chefArmRef.current.rotation.x = c >= 5.0 && c < 7.8 ? -1.05 + Math.sin(c * 4) * 0.1 : -0.2;
    }

    if (bagRef.current) {
      bagRef.current.visible = c >= 3.0 && c < 9.4;
    }

    if (podLedRef.current) {
      const podVerified = c >= 6.8 && c < 8.8;
      podLedRef.current.emissiveIntensity = podVerified ? 2.8 : 0.35;
    }
  });

  return (
    <group name="b2b-direct-horeca-choreography">
      <group ref={vanRef} position={[58.5, TIER_Y.MUMBAI + 0.04, -3.8]} rotation={[0, Math.PI / 2, 0]}>
        <AnimatedVehicleRig
          assetId="AST-21"
          scale={0.72}
          onClick={() => onSelectLandmark('b2b_horeca', 'QR-09')}
        />
      </group>

      {/* B2B Delivery Rider with AST-14 Black Bag */}
      <group ref={riderRef} position={[59.6, yBase, -4.1]}>
        <mesh position={[-0.12, 0.28, 0]} castShadow>
          <boxGeometry args={[0.18, 0.56, 0.2]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
        <mesh position={[0.12, 0.28, 0]} castShadow>
          <boxGeometry args={[0.18, 0.56, 0.2]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.84, 0]} castShadow>
          <boxGeometry args={[0.48, 0.54, 0.28]} />
          <meshStandardMaterial color="#1D4B2C" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.28, 0]} castShadow>
          <boxGeometry args={[0.34, 0.34, 0.34]} />
          <meshStandardMaterial color="#D69E76" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.48, 0.04]}>
          <boxGeometry args={[0.36, 0.12, 0.4]} />
          <meshStandardMaterial color="#D63333" roughness={0.7} />
        </mesh>
        <group ref={bagRef} position={[0, 0.72, 0.38]}>
          <VoxelModel assetId="AST-14" scale={0.95} />
        </group>
      </group>

      {/* Executive Chef NPC with White Toque & Thermometer/POD Tablet */}
      <group ref={chefRef} position={[60.8, yBase, -7.2]}>
        <mesh position={[-0.12, 0.28, 0]} castShadow>
          <boxGeometry args={[0.18, 0.56, 0.2]} />
          <meshStandardMaterial color="#1F2937" roughness={0.85} />
        </mesh>
        <mesh position={[0.12, 0.28, 0]} castShadow>
          <boxGeometry args={[0.18, 0.56, 0.2]} />
          <meshStandardMaterial color="#1F2937" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.86, 0]} castShadow>
          <boxGeometry args={[0.5, 0.56, 0.28]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.72} />
        </mesh>
        <mesh position={[0, 1.32, 0]} castShadow>
          <boxGeometry args={[0.36, 0.36, 0.36]} />
          <meshStandardMaterial color="#D69E76" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.62, 0]} castShadow>
          <boxGeometry args={[0.42, 0.34, 0.42]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.7} />
        </mesh>
        <group ref={chefArmRef} position={[0.32, 1.04, 0]}>
          <mesh position={[0, -0.2, 0]}>
            <boxGeometry args={[0.14, 0.44, 0.16]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.75} />
          </mesh>
          <mesh position={[0, -0.4, 0.14]}>
            <boxGeometry args={[0.16, 0.08, 0.22]} />
            <meshStandardMaterial ref={podLedRef} color="#4ADE80" emissive="#4ADE80" emissiveIntensity={0.4} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/**
 * Channel B — Live B2C Outsourced 3PL Multi-Stop Milk Run Choreography (useFrame only, zero setState):
 * - 3PL Milk-Run Van (AST-18 + AST-14 bag) drives along Bandra Residential Street stopping sequentially at:
 *     Stop 1 (x=51.5 AST-66 Terracotta Tower) -> Resident steps out -> QR-09-B2C POD flash
 *     Stop 2 (x=60.5 AST-67 Mint Tower) -> Resident steps out -> QR-09-B2C POD flash
 *     Stop 3 (x=69.0, z=10.2 AST-68 Gatehouse) -> Resident ABSENT -> Zero Doorstep Abandonment Cold RTO!
 */
const B2CMilkRunChoreography: React.FC<{
  tourSpeed: number;
  forceAbsent: boolean;
  onSelectLandmark: (kind: LandmarkKind, gateCode?: string) => void;
}> = ({ tourSpeed, forceAbsent, onSelectLandmark }) => {
  const yBase = TIER_Y.MUMBAI + 0.06;
  const vanRef = useRef<THREE.Group | null>(null);
  const res1Ref = useRef<THREE.Group | null>(null);
  const res2Ref = useRef<THREE.Group | null>(null);
  const boomRef = useRef<THREE.Group | null>(null);
  const rtoBadgeRef = useRef<THREE.Group | null>(null);
  const rtoDomRef = useRef<HTMLDivElement | null>(null);
  const stopBeacon1 = useRef<THREE.MeshStandardMaterial | null>(null);
  const stopBeacon2 = useRef<THREE.MeshStandardMaterial | null>(null);
  const stopBeacon3 = useRef<THREE.MeshStandardMaterial | null>(null);
  const timer = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * tourSpeed;
    timer.current = (timer.current + dt) % 15.0;
    const c = timer.current;

    let vx = 51.5;
    let vz = 9.75;
    let rotY = Math.PI * 0.5;
    if (c < 2.0) {
      vx = THREE.MathUtils.lerp(47.2, 51.5, easeInOutQuad(c / 2.0));
    } else if (c < 4.5) {
      vx = 51.5;
    } else if (c < 6.2) {
      vx = THREE.MathUtils.lerp(51.5, 60.5, easeInOutQuad((c - 4.5) / 1.7));
    } else if (c < 8.7) {
      vx = 60.5;
    } else if (c < 10.4) {
      const p = easeInOutQuad((c - 8.7) / 1.7);
      vx = THREE.MathUtils.lerp(60.5, 69.0, p);
      vz = THREE.MathUtils.lerp(9.75, 10.2, p);
    } else if (c < 13.0) {
      vx = 69.0;
      vz = 10.2;
    } else {
      const p = easeInOutQuad((c - 13.0) / 2.0);
      vx = THREE.MathUtils.lerp(69.0, 48.0, p);
      vz = THREE.MathUtils.lerp(10.2, 9.75, Math.min(1, p * 2.5));
      rotY = -Math.PI * 0.5;
    }

    if (vanRef.current) {
      const fadeIn = THREE.MathUtils.smoothstep(c, 0, 0.5);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(c, 14.5, 15.0);
      vanRef.current.position.set(vx, TIER_Y.MUMBAI + 0.04, vz);
      vanRef.current.rotation.y = lerpAngle(vanRef.current.rotation.y, rotY, 0.16);
      vanRef.current.scale.setScalar(Math.max(0.001, Math.min(fadeIn, fadeOut)));
    }

    // Resident 1 steps out of AST-66 lobby at Stop 1 (x=51.5)
    if (res1Ref.current) {
      const active1 = c >= 2.1 && c < 4.4;
      const z1 = active1 ? THREE.MathUtils.lerp(13.8, 12.1, Math.sin(((c - 2.1) / 2.3) * Math.PI)) : 13.8;
      res1Ref.current.position.set(51.5, yBase, z1);
    }
    // Resident 2 steps out of AST-67 lobby at Stop 2 (x=60.5)
    if (res2Ref.current) {
      const active2 = c >= 6.3 && c < 8.6;
      const z2 = active2 ? THREE.MathUtils.lerp(13.8, 12.1, Math.sin(((c - 6.3) / 2.3) * Math.PI)) : 13.8;
      res2Ref.current.position.set(60.5, yBase, z2);
    }

    // Stop 3 boom barrier stays lowered / amber when Cold RTO triggers
    const isRtoActive = forceAbsent || (c >= 10.4 && c <= 14.8);
    if (boomRef.current) {
      const targetRot = isRtoActive ? 0 : Math.PI * 0.42;
      boomRef.current.rotation.z = THREE.MathUtils.lerp(boomRef.current.rotation.z, targetRot, 0.12);
    }
    if (rtoBadgeRef.current) {
      rtoBadgeRef.current.visible = isRtoActive;
      if (isRtoActive) {
        rtoBadgeRef.current.position.y = 2.85 + Math.sin(c * 4.5) * 0.12;
      }
    }
    if (rtoDomRef.current) {
      rtoDomRef.current.style.display = isRtoActive ? 'block' : 'none';
    }

    if (stopBeacon1.current) stopBeacon1.current.emissiveIntensity = c >= 2.8 && c < 4.5 ? 2.4 : 0.3;
    if (stopBeacon2.current) stopBeacon2.current.emissiveIntensity = c >= 7.0 && c < 8.7 ? 2.4 : 0.3;
    if (stopBeacon3.current) stopBeacon3.current.emissiveIntensity = isRtoActive ? 2.6 : 0.3;
  });

  return (
    <group name="b2c-3pl-milkrun-choreography">
      {/* 3PL Milk-Run Van carrying AST-14 Insulated Bag */}
      <group ref={vanRef} position={[51.5, TIER_Y.MUMBAI + 0.04, 9.75]} rotation={[0, Math.PI / 2, 0]}>
        <AnimatedVehicleRig
          assetId="AST-18"
          scale={0.72}
          onClick={() => onSelectLandmark('b2c_milkrun', 'QR-09-B2C')}
        >
          <VoxelModel assetId="AST-14" position={[0, 1.95, 0]} scale={1.0} />
        </AnimatedVehicleRig>

        {/* Zero Doorstep Abandonment Cold RTO Flag */}
        <group ref={rtoBadgeRef} position={[0, 2.85, 0]} visible={false}>
          <mesh>
            <boxGeometry args={[2.8, 0.68, 0.14]} />
            <meshStandardMaterial color="#B45309" emissive="#F59E0B" emissiveIntensity={1.2} />
          </mesh>
          <Html position={[0, 0.65, 0]} center zIndexRange={[9, 0]}>
            <div
              ref={rtoDomRef}
              style={{ display: 'none' }}
              className="pointer-events-none px-2 py-0.5 rounded-full bg-amber-950/90 text-amber-200 border border-amber-400/60 text-[9px] font-mono-num font-bold whitespace-nowrap shadow"
            >
              ABSENT · ZERO DROP → COLD RTO TO MIDC
            </div>
          </Html>
        </group>
      </group>

      {/* Resident Customer NPC #1 (Stop 1) */}
      <group ref={res1Ref} position={[51.5, yBase, 13.8]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[0.42, 0.85, 0.26]} />
          <meshStandardMaterial color="#0EA5E9" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.3, 0]} castShadow>
          <boxGeometry args={[0.32, 0.32, 0.32]} />
          <meshStandardMaterial color="#D69E76" roughness={0.75} />
        </mesh>
      </group>

      {/* Resident Customer NPC #2 (Stop 2) */}
      <group ref={res2Ref} position={[60.5, yBase, 13.8]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[0.42, 0.85, 0.26]} />
          <meshStandardMaterial color="#E07A5F" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.3, 0]} castShadow>
          <boxGeometry args={[0.32, 0.32, 0.32]} />
          <meshStandardMaterial color="#D69E76" roughness={0.75} />
        </mesh>
      </group>

      {/* Stop 1, 2, 3 Status Beacons */}
      <mesh position={[51.5, yBase + 1.1, 13.1]}>
        <boxGeometry args={[0.28, 0.28, 0.28]} />
        <meshStandardMaterial ref={stopBeacon1} color="#4ADE80" emissive="#4ADE80" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[60.5, yBase + 1.1, 13.1]}>
        <boxGeometry args={[0.28, 0.28, 0.28]} />
        <meshStandardMaterial ref={stopBeacon2} color="#4ADE80" emissive="#4ADE80" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[69.0, yBase + 1.1, 12.6]}>
        <boxGeometry args={[0.28, 0.28, 0.28]} />
        <meshStandardMaterial ref={stopBeacon3} color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.8} />
      </mesh>

      {/* Society Security Working Boom Barrier at Stop 3 (AST-68 Gatehouse) */}
      <group position={[67.3, yBase, 12.3]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[0.42, 1.1, 0.42]} />
          <meshStandardMaterial color="#1D4B2C" roughness={0.7} />
        </mesh>
        <group ref={boomRef} position={[0, 0.95, 0]}>
          <mesh position={[1.35, 0, 0]}>
            <boxGeometry args={[2.7, 0.12, 0.12]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.55} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/**
 * Split Mumbai Delivery Ecosystem:
 * - Channel A — B2B Colaba / Fort HoReCa Boulevard (z = -16..-2)
 * - Channel B — B2C Bandra Residential Societies (z = +5..+24)
 */
export const MumbaiDistrictChoreography: React.FC<MumbaiDistrictChoreographyProps> = ({
  showLabels,
  activeMilestone,
  tourSpeed,
  onSelectLandmark,
  onSelectQrStation,
}) => {
  const yMum = TIER_Y.MUMBAI;
  const chaosScenario = useWorldStore((s) => s.chaosScenario);
  const focusCameraAt = useWorldStore((s) => s.focusCameraAt);
  const setHoveredTooltip = useWorldStore((s) => s.setHoveredTooltip);
  const forceAbsent = chaosScenario === 'b2c_absent';
  const coldRtoTex = useMemo(() => createColdRtoSignTexture(), []);

  const qrRingB2B = useRef<THREE.Mesh | null>(null);
  const qrRingB2C = useRef<THREE.Mesh | null>(null);

  const colabaApronPbr = useMemo(() => getPbrMaterial('sidewalk_paver_stone', 6, 4), []);
  const bandraSidewalkPbr = useMemo(() => getPbrMaterial('sidewalk_paver_stone', 8, 1), []);

  useFrame(({ clock }) => {
    const s = 0.95 + Math.sin(clock.getElapsedTime() * 3.8) * 0.12;
    if (qrRingB2B.current) qrRingB2B.current.scale.set(s, 1, s);
    if (qrRingB2C.current) qrRingB2C.current.scale.set(s, 1, s);
  });

  return (
    <group name="zone-05-mumbai-b2b-b2c-districts">
      {/* =====================================================================
          CHANNEL A — B2B COLABA / FORT HORECA BOULEVARD (z = -16..-2)
         ===================================================================== */}
      <group name="mumbai-b2b-horeca-district">
        {/* Spacious Colaba Stone Sidewalk Apron + Zebra Crosswalks + Dedicated B2B Loading Bay */}
        <mesh position={[56.0, yMum + 0.03, -12.6]} material={colabaApronPbr} receiveShadow>
          <boxGeometry args={[17.8, 0.06, 13.6]} />
        </mesh>
        <mesh position={[58.5, yMum + 0.05, -5.4]} receiveShadow>
          <boxGeometry args={[11.2, 0.04, 2.8]} />
          <meshStandardMaterial color="#334155" roughness={0.84} />
        </mesh>
        {/* Crisp Striped Zebra Crosswalks across Mumbai Boulevard */}
        {[53.5, 65.5].map((cx, ci) =>
          [-1.5, -0.5, 0.5, 1.5, 2.5].map((cz, si) => (
            <mesh key={`xw-${ci}-${si}`} position={[cx, yMum + 0.08, cz]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.6, 0.45]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.75} polygonOffset polygonOffsetFactor={-1} />
            </mesh>
          ))
        )}

        {/* Luxury Patisserie & Café Umbrella Tables */}
        <group
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredTooltip({
              title: 'Colaba Heritage Patisserie (AST-29)',
              badge: 'B2B HORECA · QR-09',
              what: 'Flagship South Mumbai dessert & patisserie buyer.',
              happening: 'Direct B2B cold delivery arriving in dedicated service bay.',
              why: 'Eliminates wholesale mandi intermediaries for farm-fresh Brix 11.8° quality.',
            });
          }}
          onPointerOut={() => setHoveredTooltip(null)}
        >
          <VoxelModel
            assetId="AST-29"
            position={[52.2, yMum, -9.2]}
            rotation={[0, 0, 0]}
            scale={getAssetScale('AST-29', 0.94)}
            cursorPointer
            onClick={() => onSelectLandmark('b2b_horeca', 'QR-09')}
          />
        </group>
        <VoxelModel
          assetId="AST-74"
          position={[49.8, yMum + 0.05, -5.6]}
          scale={getAssetScale('AST-74', 1.1)}
        />

        {/* 5-Star Hotel Kitchen Receiving Dock + Grounded Contact Shadow */}
        <mesh position={[61.8, yMum + 0.02, -9.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9.4, 6.2]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.26} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
        <VoxelModel
          assetId="AST-65"
          position={[61.8, yMum, -9.6]}
          rotation={[0, 0, 0]}
          scale={getAssetScale('AST-65', 1.02)}
          cursorPointer
          onClick={() => onSelectLandmark('b2b_horeca', 'QR-09')}
        />

        {/* Flanking Heritage Buildings Behind (z = -17.5) */}
        <VoxelModel
          assetId="AST-49"
          position={[49.5, yMum, -17.5]}
          rotation={[0, 0.04, 0]}
          scale={getAssetScale('AST-49', 0.98)}
        />
        <VoxelModel
          assetId="AST-51"
          position={[58.5, yMum, -17.5]}
          rotation={[0, 0, 0]}
          scale={getAssetScale('AST-51', 0.98)}
        />

        {/* Clickable B2B QR-09 Pedestal */}
        <group position={[57.0, yMum + 0.05, -3.4]}>
          <VoxelModel assetId="AST-36" scale={1.12} cursorPointer onClick={() => onSelectQrStation('QR-09')} />
          <mesh ref={qrRingB2B} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
            <ringGeometry args={[0.68, 0.94, 16]} />
            <meshStandardMaterial color="#4ADE80" emissive="#4ADE80" emissiveIntensity={1.1} side={THREE.DoubleSide} />
          </mesh>
        </group>

        <B2BDirectChoreography tourSpeed={tourSpeed} onSelectLandmark={onSelectLandmark} />

        {showLabels && (
          <SubZonePin
            position={[57.0, yMum + 8.6, -8.5]}
            code="05A"
            label="B2B Colaba HoReCa"
            accent="crimson"
            active={activeMilestone === 4}
            onClick={() => {
              focusCameraAt(WORLD_SUB_CAMERAS.b2bHoreca.pos, WORLD_SUB_CAMERAS.b2bHoreca.target);
              onSelectLandmark('b2b_horeca', 'QR-09');
            }}
          />
        )}
      </group>

      {/* =====================================================================
          CHANNEL B — B2C BANDRA RESIDENTIAL SOCIETIES (z = +5..+24)
         ===================================================================== */}
      <group name="mumbai-b2c-residential-district">
        {/* Spacious Paver Sidewalk along z = +12.6 & Landscaped Median */}
        <mesh position={[60.5, yMum + 0.04, 12.6]} material={bandraSidewalkPbr} receiveShadow>
          <boxGeometry args={[25.6, 0.08, 2.8]} />
        </mesh>
        <mesh position={[54.8, yMum + 0.14, 6.9]} receiveShadow>
          <boxGeometry args={[12.8, 0.12, 0.85]} />
          <meshStandardMaterial color="#3F7E1C" roughness={0.86} />
        </mesh>

        {/* Stop 1: Terracotta Residential Tower (AST-66) + Grounded Contact Shadow */}
        <mesh position={[51.5, yMum + 0.02, 16.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.4, 5.2]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.26} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
        <VoxelModel
          assetId="AST-66"
          position={[51.5, yMum, 16.8]}
          rotation={[0, Math.PI, 0]}
          scale={getAssetScale('AST-66', 1.04)}
          cursorPointer
          onClick={() => onSelectLandmark('b2c_milkrun', 'QR-09-B2C')}
        />

        {/* Stop 2: Mint Residential Tower (AST-67) + Grounded Contact Shadow */}
        <mesh position={[60.5, yMum + 0.02, 16.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.4, 5.2]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.26} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
        <VoxelModel
          assetId="AST-67"
          position={[60.5, yMum, 16.8]}
          rotation={[0, Math.PI, 0]}
          scale={getAssetScale('AST-67', 1.04)}
          cursorPointer
          onClick={() => onSelectLandmark('b2c_milkrun', 'QR-09-B2C')}
        />

        {/* Stop 3: Society Security Gatehouse (AST-68) + Overhead ZERO DROP COLD RTO Gantry + Art-Deco Tower (AST-52) */}
        <mesh position={[69.5, yMum + 0.02, 14.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.2, 3.6]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.24} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
        <group
          position={[69.0, yMum + 2.85, 13.0]}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredTooltip({
              title: 'Zero Doorstep Abandonment · Cold RTO',
              badge: 'QR-09-B2C HARD RULE',
              what: 'Residential security gatehouse enforcing verified recipient handoff.',
              happening: 'If a customer is absent, parcels never sit on doorsteps — van triggers Cold RTO back to MIDC.',
              why: 'Prevents ambient spoilage and protects FSSAI cold-chain integrity.',
            });
          }}
          onPointerOut={() => setHoveredTooltip(null)}
        >
          <mesh castShadow>
            <boxGeometry args={[4.2, 0.9, 0.24]} />
            <meshStandardMaterial color="#18181B" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0, 0.13]}>
            <planeGeometry args={[4.05, 0.78]} />
            <meshStandardMaterial map={coldRtoTex} emissive="#F59E0B" emissiveMap={coldRtoTex} emissiveIntensity={0.65} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, -0.13]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[4.05, 0.78]} />
            <meshStandardMaterial map={coldRtoTex} emissive="#F59E0B" emissiveMap={coldRtoTex} emissiveIntensity={0.65} roughness={0.4} />
          </mesh>
        </group>
        <VoxelModel
          assetId="AST-68"
          position={[69.5, yMum, 14.6]}
          rotation={[0, Math.PI, 0]}
          scale={getAssetScale('AST-68', 1.05)}
          cursorPointer
          onClick={() => onSelectLandmark('b2c_milkrun', 'QR-09-B2C')}
        />
        <VoxelModel
          assetId="AST-52"
          position={[71.5, yMum, 21.0]}
          rotation={[0, Math.PI, 0]}
          scale={getAssetScale('AST-52', 0.96)}
        />

        {/* Mumbai Rider Hub Kiosk (AST-22) */}
        <VoxelModel
          assetId="AST-22"
          position={[48.5, yMum, 5.4]}
          rotation={[0, 0.2, 0]}
          scale={0.86}
          cursorPointer
          onClick={() => onSelectLandmark('b2c_milkrun', 'QR-09-B2C')}
        />

        {/* Clickable B2C QR-09-B2C Pedestal */}
        <group position={[53.8, yMum + 0.05, 10.8]}>
          <VoxelModel assetId="AST-36" scale={1.12} cursorPointer onClick={() => onSelectQrStation('QR-09-B2C')} />
          <mesh ref={qrRingB2C} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
            <ringGeometry args={[0.68, 0.94, 16]} />
            <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={1.1} side={THREE.DoubleSide} />
          </mesh>
        </group>

        <B2CMilkRunChoreography
          tourSpeed={tourSpeed}
          forceAbsent={forceAbsent}
          onSelectLandmark={onSelectLandmark}
        />

        {showLabels && (
          <SubZonePin
            position={[60.5, yMum + 10.6, 16.2]}
            code="05B"
            label="B2C Bandra Milk Run"
            accent="cyan"
            active={activeMilestone === 4}
            onClick={() => {
              focusCameraAt(WORLD_SUB_CAMERAS.b2cMilkRun.pos, WORLD_SUB_CAMERAS.b2cMilkRun.target);
              onSelectLandmark('b2c_milkrun', 'QR-09-B2C');
            }}
          />
        )}
      </group>
    </group>
  );
};
