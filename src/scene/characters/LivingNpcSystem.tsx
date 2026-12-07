import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TIER_Y, type LandmarkKind } from '@/data/worldLayout';
import { useWorldStore } from '@/stores/useWorldStore';
import { VoxelModel } from '@/scene/core/VoxelModel';

interface ArticulatedNpcProps {
  waypoints: Array<[number, number, number]>;
  speed?: number;
  shirtColor: string;
  pantsColor?: string;
  hatColor?: string;
  isChef?: boolean;
  carryCrate?: boolean;
  carryScanner?: boolean;
  phaseOffset?: number;
}

/**
 * Jointed Articulated Voxel Character (hips -> torso -> head + swinging arms & legs)
 * walking smoothly between waypoints or working on station tasks at 60 FPS (zero setState).
 */
const ArticulatedVoxelNpc: React.FC<ArticulatedNpcProps> = ({
  waypoints,
  speed = 1.6,
  shirtColor,
  pantsColor = '#1E293B',
  hatColor,
  isChef = false,
  carryCrate = false,
  carryScanner = false,
  phaseOffset = 0,
}) => {
  const rootRef = useRef<THREE.Group | null>(null);
  const leftArmRef = useRef<THREE.Group | null>(null);
  const rightArmRef = useRef<THREE.Group | null>(null);
  const leftLegRef = useRef<THREE.Group | null>(null);
  const rightLegRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);

  const curve = useMemo(() => {
    if (waypoints.length < 2) return null;
    return new THREE.CatmullRomCurve3(
      waypoints.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      true,
      'catmullrom',
      0.25
    );
  }, [waypoints]);

  const scratchPos = useMemo(() => new THREE.Vector3(), []);
  const scratchTan = useMemo(() => new THREE.Vector3(), []);
  const prevPos = useRef<THREE.Vector3>(new THREE.Vector3(...waypoints[0]));
  const hasPrev = useRef(false);
  const progressRef = useRef(((phaseOffset * 0.13) % 1 + 1) % 1);
  const gaitPhaseRef = useRef(phaseOffset);
  const yawRef = useRef(0);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime() + phaseOffset;
    const isWalking = !!curve;

    if (curve && rootRef.current) {
      const len = Math.max(1, curve.getLength());
      progressRef.current = (progressRef.current + (speed * dt) / len) % 1;
      curve.getPointAt(progressRef.current, scratchPos);
      curve.getTangentAt(progressRef.current, scratchTan);

      if (!hasPrev.current) {
        prevPos.current.copy(scratchPos);
        yawRef.current = Math.atan2(scratchTan.x, scratchTan.z);
        hasPrev.current = true;
      }
      const ds = scratchPos.distanceTo(prevPos.current);
      prevPos.current.copy(scratchPos);
      gaitPhaseRef.current += (ds < 1.5 ? ds : speed * dt) * 3.1;

      const targetYaw = Math.atan2(scratchTan.x, scratchTan.z);
      let dYaw = (targetYaw - yawRef.current) % (Math.PI * 2);
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      yawRef.current += dYaw * (1 - Math.exp(-10 * dt));

      rootRef.current.position.set(
        scratchPos.x,
        scratchPos.y + Math.abs(Math.sin(gaitPhaseRef.current)) * 0.05,
        scratchPos.z
      );
      rootRef.current.rotation.y = yawRef.current;
    } else if (rootRef.current) {
      const p0 = waypoints[0];
      rootRef.current.position.set(p0[0], p0[1] + Math.sin(t * 2.5) * 0.02, p0[2]);
    }

    const swing = isWalking ? Math.sin(gaitPhaseRef.current) * 0.56 : Math.sin(t * 2.6) * 0.16;
    if (leftLegRef.current) leftLegRef.current.rotation.x = isWalking ? swing : 0;
    if (rightLegRef.current) rightLegRef.current.rotation.x = isWalking ? -swing : 0;

    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = carryCrate ? -0.95 : -swing * 0.82;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = carryCrate
        ? -0.95
        : carryScanner
          ? -1.15 + Math.sin(t * 4) * 0.14
          : isChef
            ? -0.65 + Math.sin(t * 3.5) * 0.35
            : swing * 0.82;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 1.4) * 0.22;
    }
  });

  return (
    <group ref={rootRef} position={waypoints[0]}>
      {/* Grounded contact shadow disc */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.38, 12]} />
        <meshBasicMaterial color="#090D16" transparent opacity={0.34} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* Legs */}
      <group ref={leftLegRef} position={[-0.14, 0.52, 0]}>
        <mesh position={[0, -0.26, 0]} castShadow>
          <boxGeometry args={[0.2, 0.52, 0.22]} />
          <meshStandardMaterial color={pantsColor} roughness={0.85} />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.14, 0.52, 0]}>
        <mesh position={[0, -0.26, 0]} castShadow>
          <boxGeometry args={[0.2, 0.52, 0.22]} />
          <meshStandardMaterial color={pantsColor} roughness={0.85} />
        </mesh>
      </group>

      {/* Torso */}
      <mesh position={[0, 0.88, 0]} castShadow>
        <boxGeometry args={[0.5, 0.56, 0.28]} />
        <meshStandardMaterial color={shirtColor} roughness={0.78} />
      </mesh>

      {/* Head + optional cap or Mumbai Chef white toque hat */}
      <group ref={headRef} position={[0, 1.32, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.36, 0.36, 0.36]} />
          <meshStandardMaterial color="#D69E76" roughness={0.75} />
        </mesh>
        {isChef ? (
          <mesh position={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.42, 0.34, 0.42]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.7} />
          </mesh>
        ) : (
          hatColor && (
            <mesh position={[0, 0.2, 0.04]} castShadow>
              <boxGeometry args={[0.38, 0.14, 0.42]} />
              <meshStandardMaterial color={hatColor} roughness={0.75} />
            </mesh>
          )
        )}
      </group>

      {/* Arms */}
      <group ref={leftArmRef} position={[-0.34, 1.08, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <boxGeometry args={[0.16, 0.48, 0.18]} />
          <meshStandardMaterial color={shirtColor} roughness={0.8} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.34, 1.08, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <boxGeometry args={[0.16, 0.48, 0.18]} />
          <meshStandardMaterial color={shirtColor} roughness={0.8} />
        </mesh>
        {carryScanner && (
          <mesh position={[0, -0.44, 0.18]}>
            <boxGeometry args={[0.12, 0.16, 0.22]} />
            <meshStandardMaterial color="#181C20" emissive="#4ADE80" emissiveIntensity={1.2} />
          </mesh>
        )}
      </group>

      {/* Optional Carried Red Strawberry Crate */}
      {carryCrate && (
        <group position={[0, 0.9, 0.44]}>
          <mesh castShadow>
            <boxGeometry args={[0.55, 0.26, 0.38]} />
            <meshStandardMaterial color="#EAEAE6" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.46, 0.1, 0.3]} />
            <meshStandardMaterial color="#D62438" roughness={0.6} />
          </mesh>
        </group>
      )}
    </group>
  );
};

/**
 * Igatpuri Departure Exit Boom Gate + QR-04 FASTag > ₹1,000 Hard Dispatch Check:
 * - Boom rotates smoothly 0 -> 85 deg when verified, or locks RED at 0 deg during Chaos fastag_hold!
 * - Dispatch Supervisor raises scanner and fires a glowing emerald/cyan laser scan beam!
 */
export const IgatpuriExitGateAssembly: React.FC<{
  onSelect: (kind: LandmarkKind, gateCode?: string) => void;
  onSelectQr?: (stationId: string) => void;
}> = ({ onSelect, onSelectQr }) => {
  const boomRef = useRef<THREE.Group | null>(null);
  const laserRef = useRef<THREE.Mesh | null>(null);
  const lampRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const chaosScenario = useWorldStore((s) => s.chaosScenario);
  const verifiedQr04Ts = useWorldStore((s) => s.verifiedGates['QR-04'] ?? 0);
  const isBlocked = chaosScenario === 'fastag_hold';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // 10-second choreographed dispatch cycle OR immediate boom lift when player scans QR-04!
    const cycle = t % 10;
    const recentlyVerified = verifiedQr04Ts > 0 && Date.now() - verifiedQr04Ts < 9000;
    const isScanning = cycle < 3.4;
    const isOpen = !isBlocked && (recentlyVerified || (cycle >= 3.2 && cycle < 8.6));

    if (boomRef.current) {
      const targetRot = isOpen ? Math.PI * 0.45 : 0;
      boomRef.current.rotation.z = THREE.MathUtils.lerp(boomRef.current.rotation.z, targetRot, 0.12);
    }
    if (laserRef.current) {
      laserRef.current.visible = isScanning && !isBlocked;
      laserRef.current.scale.y = 0.8 + Math.sin(t * 22) * 0.25;
    }
    if (lampRef.current) {
      if (isBlocked) {
        lampRef.current.color.set('#EF4444');
        lampRef.current.emissive.set('#FF2D20');
        lampRef.current.emissiveIntensity = 1.2 + Math.sin(t * 10) * 1.0;
      } else if (isOpen) {
        lampRef.current.color.set('#4ADE80');
        lampRef.current.emissive.set('#4ADE80');
        lampRef.current.emissiveIntensity = 1.8;
      } else {
        lampRef.current.color.set('#38BDF8');
        lampRef.current.emissive.set('#38BDF8');
        lampRef.current.emissiveIntensity = 1.2;
      }
    }
  });

  const y = TIER_Y.IGATPURI + 0.08;

  return (
    <group name="igatpuri-exit-boom-gate" position={[-31.2, y, 2.5]}>
      {/* Boom Gate Pedestal & Rotating Red/White Barrier Arm */}
      <mesh
        position={[0, 0.75, 2.6]}
        castShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect('precool', 'QR-04');
        }}
      >
        <boxGeometry args={[0.7, 1.5, 0.7]} />
        <meshStandardMaterial color="#1D4B2C" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.65, 2.6]}>
        <boxGeometry args={[0.42, 0.35, 0.42]} />
        <meshStandardMaterial ref={lampRef} color="#4ADE80" emissive="#4ADE80" emissiveIntensity={1.6} />
      </mesh>
      <group ref={boomRef} position={[0, 1.25, 2.4]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[2.2, 0, 0]} castShadow>
          <boxGeometry args={[4.4, 0.18, 0.16]} />
          <meshStandardMaterial color={isBlocked ? '#EF4444' : '#F8FAFC'} roughness={0.6} />
        </mesh>
        <mesh position={[1.4, 0.01, 0]}>
          <boxGeometry args={[0.8, 0.2, 0.18]} />
          <meshStandardMaterial color="#D63333" roughness={0.6} />
        </mesh>
        <mesh position={[3.0, 0.01, 0]}>
          <boxGeometry args={[0.8, 0.2, 0.18]} />
          <meshStandardMaterial color="#D63333" roughness={0.6} />
        </mesh>
      </group>

      {/* QR-04 Pedestal right at Igatpuri Departure Exit */}
      <VoxelModel
        assetId="AST-36"
        position={[-2.4, 0, 2.4]}
        scale={1.15}
        cursorPointer
        onClick={() => (onSelectQr ? onSelectQr('QR-04') : onSelect('qr_pedestal', 'QR-04'))}
      />

      {/* Glowing QR-04 + FASTag > ₹1,000 Scan Laser Beam */}
      <mesh ref={laserRef} position={[-2.0, 1.15, 0.8]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.38, 2.8, 8]} />
        <meshBasicMaterial color="#4ADE80" transparent opacity={0.45} />
      </mesh>

      {/* Articulated Igatpuri Exit Gate Dispatch Supervisor standing cleanly beside booth */}
      <ArticulatedVoxelNpc
        waypoints={[[0.9, 0, 3.6]]}
        shirtColor="#1D4B2C"
        hatColor="#D63333"
        carryScanner
      />
    </group>
  );
};

/**
 * Spinning Rooftop HVAC/Chiller Condenser Fans atop Andheri MIDC Cold Hub (AST-28).
 */
const SpinningMidcFans: React.FC = () => {
  const fanRefs = useRef<Array<THREE.Group | null>>([]);
  const spots: Array<[number, number, number]> = [
    [17.5, TIER_Y.MIDC + 7.2, -3.2],
    [21.0, TIER_Y.MIDC + 7.2, -3.2],
    [24.5, TIER_Y.MIDC + 7.2, -3.2],
  ];

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    fanRefs.current.forEach((f, i) => {
      if (f) f.rotation.y += dt * (5.5 + i * 0.6);
    });
  });

  return (
    <group name="midc-rooftop-fans">
      {spots.map((pos, i) => (
        <group
          key={i}
          ref={(el) => {
            fanRefs.current[i] = el;
          }}
          position={pos}
        >
          <mesh>
            <boxGeometry args={[1.6, 0.08, 0.28]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[1.6, 0.08, 0.28]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.4} metalness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Complete Living NPC Ecosystem across all 6 zones:
 * - Igatpuri Farm Pickers & Dock Pallet Worker
 * - Andheri MIDC Cutaway Crew + Spinning Rooftop Fans
 * - Open-Front AST-53 Cold Annex Flow A & Flow B Clerks
 * - Mumbai Patisserie Chef NPC (white toque hat!) + Marine Drive Promenade Pedestrians
 */
export const LivingNpcWorld: React.FC = () => {
  const yIgt = TIER_Y.IGATPURI + 0.06;
  const yMidc = TIER_Y.MIDC + 0.1;
  const yMum = TIER_Y.MUMBAI + 0.06;

  return (
    <group name="living-npc-ecosystem">
      {/* ZONE 01-02: Igatpuri Farm Pickers carrying red berry crates + Pre-Cool Worker */}
      <ArticulatedVoxelNpc
        waypoints={[
          [-53, yIgt, -1.5],
          [-46, yIgt, -1.5],
          [-46, yIgt, 3.0],
          [-53, yIgt, 3.0],
        ]}
        speed={1.7}
        shirtColor="#488A0F"
        hatColor="#F59E0B"
        carryCrate
      />
      <ArticulatedVoxelNpc
        waypoints={[
          [-38, yIgt, 1.5],
          [-32, yIgt, -1.5],
          [-29.5, yIgt, -1.8],
          [-35, yIgt, 2.2],
        ]}
        speed={1.5}
        shirtColor="#1D4B2C"
        hatColor="#D63333"
        carryCrate
        phaseOffset={2.4}
      />

      {/* ZONE 04: Andheri MIDC Open Cutaway Workers + Spinning Rooftop Chiller Fans */}
      <ArticulatedVoxelNpc
        waypoints={[
          [14.5, yMidc, 1.2],
          [17.5, yMidc, -1.0],
          [22.5, yMidc, -1.0],
          [22.5, yMidc, 1.2],
        ]}
        speed={1.5}
        shirtColor="#E0F2FE"
        pantsColor="#0369A1"
        hatColor="#FFFFFF"
        carryCrate
      />
      <ArticulatedVoxelNpc
        waypoints={[
          [24.2, yMidc, 0.8],
          [27.5, yMidc, 1.2],
          [27.5, yMidc, -0.6],
          [24.2, yMidc, -0.6],
        ]}
        speed={1.3}
        shirtColor="#1D4B2C"
        hatColor="#D63333"
        carryScanner
        phaseOffset={1.8}
      />
      <SpinningMidcFans />

      {/* ZONE 06: Open-Front AST-53 Cold Annex — Flow A (Cyan) & Flow B (Amber) Reverse Clerks */}
      <ArticulatedVoxelNpc
        waypoints={[
          [17.2, yMidc + 0.36, 13.4],
          [18.8, yMidc + 0.36, 11.4],
          [17.2, yMidc + 0.36, 11.4],
        ]}
        speed={1.1}
        shirtColor="#F59E0B"
        hatColor="#1E293B"
        carryCrate
      />
      <ArticulatedVoxelNpc
        waypoints={[
          [22.2, yMidc + 0.36, 13.4],
          [24.8, yMidc + 0.36, 13.4],
          [24.8, yMidc + 0.36, 11.8],
        ]}
        speed={1.1}
        shirtColor="#0EA5E9"
        hatColor="#FFFFFF"
        carryScanner
        phaseOffset={3.1}
      />

      {/* ZONE 05: Marine Drive Promenade Pedestrians + Apollo Bunder Plaza Stroller */}
      <ArticulatedVoxelNpc
        waypoints={[
          [80.2, yMum, -18],
          [80.2, yMum, 18],
          [79.2, yMum, 18],
          [79.2, yMum, -18],
        ]}
        speed={1.6}
        shirtColor="#E07A5F"
        pantsColor="#334155"
        phaseOffset={0.5}
      />
      <ArticulatedVoxelNpc
        waypoints={[
          [79.4, yMum, 16],
          [79.4, yMum, -16],
          [80.1, yMum, -16],
          [80.1, yMum, 16],
        ]}
        speed={1.4}
        shirtColor="#3B82F6"
        pantsColor="#1E293B"
        phaseOffset={4.2}
      />
      <ArticulatedVoxelNpc
        waypoints={[
          [59.5, yMum, -5],
          [63.5, yMum, -5],
          [63.5, yMum, 3],
          [59.5, yMum, 3],
        ]}
        speed={1.3}
        shirtColor="#F59E0B"
        pantsColor="#475569"
        phaseOffset={2.1}
      />
      <ArticulatedVoxelNpc
        waypoints={[
          [72.5, yMum, -16],
          [77.5, yMum, -16],
          [77.5, yMum, -9],
          [72.5, yMum, -9],
        ]}
        speed={1.25}
        shirtColor="#10B981"
        pantsColor="#1E293B"
        hatColor="#F8FAFC"
        phaseOffset={1.3}
      />
    </group>
  );
};
