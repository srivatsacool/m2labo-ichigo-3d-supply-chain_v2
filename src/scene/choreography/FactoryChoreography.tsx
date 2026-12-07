import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TIER_Y } from '@/data/worldLayout';
import { VoxelModel } from '@/scene/core/VoxelModel';
import { useWorldStore, type WorldTooltip } from '@/stores/useWorldStore';

interface ConveyorBeltProps {
  start: [number, number, number];
  end: [number, number, number];
  crateColor?: string;
  lidColor?: string;
  crateCount?: number;
  speed?: number;
  tooltip: WorldTooltip;
}

/**
 * Reusable Animated Roller Conveyor Belt + Continuous Moving Crate/Bag Slots.
 * Zero setState, zero per-frame THREE allocations inside useFrame.
 */
const ConveyorBelt: React.FC<ConveyorBeltProps> = ({
  start,
  end,
  crateColor = '#EAEAE6',
  lidColor = '#D62438',
  crateCount = 4,
  speed = 0.22,
  tooltip,
}) => {
  const tourSpeed = useWorldStore((s) => s.tourSpeed);
  const setHoveredTooltip = useWorldStore((s) => s.setHoveredTooltip);
  const cratesRef = useRef<Array<THREE.Group | null>>([]);
  const beltTexOffset = useRef(0);
  const stripeRef = useRef<THREE.InstancedMesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { mid, length, yaw } = useMemo(() => {
    const dx = end[0] - start[0];
    const dz = end[2] - start[2];
    const len = Math.hypot(dx, dz) || 1;
    const mx = (start[0] + end[0]) * 0.5;
    const my = (start[1] + end[1]) * 0.5;
    const mz = (start[2] + end[2]) * 0.5;
    return { mid: [mx, my, mz] as [number, number, number], length: len, yaw: Math.atan2(dx, dz) };
  }, [start, end]);

  const rollerCount = Math.max(4, Math.floor(length * 2.2));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * tourSpeed;
    beltTexOffset.current = (beltTexOffset.current + dt * speed) % 1;

    for (let i = 0; i < crateCount; i++) {
      const grp = cratesRef.current[i];
      if (!grp) continue;
      const p = (beltTexOffset.current + i / crateCount) % 1;
      grp.position.set(
        THREE.MathUtils.lerp(start[0], end[0], p),
        THREE.MathUtils.lerp(start[1], end[1], p) + 0.16,
        THREE.MathUtils.lerp(start[2], end[2], p)
      );
      grp.rotation.y = yaw;
      const fade = THREE.MathUtils.smoothstep(p, 0, 0.08) * (1 - THREE.MathUtils.smoothstep(p, 0.92, 1));
      grp.scale.setScalar(Math.max(0.05, fade));
    }

    if (stripeRef.current) {
      for (let r = 0; r < rollerCount; r++) {
        const rp = (r / rollerCount + beltTexOffset.current) % 1;
        dummy.position.set(0, 0.06, (rp - 0.5) * length);
        dummy.scale.set(0.54, 0.04, 0.09);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        stripeRef.current.setMatrixAt(r, dummy.matrix);
      }
      stripeRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group
      name="voxel-conveyor-belt"
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredTooltip(tooltip);
      }}
      onPointerOut={() => setHoveredTooltip(null)}
    >
      {/* Frame, Steel Rollers & Supports */}
      <group position={mid} rotation={[0, yaw, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.12, length]} />
          <meshStandardMaterial color="#334155" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[0.56, 0.03, length - 0.08]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
        <instancedMesh ref={stripeRef} args={[undefined, undefined, rollerCount]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#64748B" roughness={0.5} metalness={0.3} />
        </instancedMesh>
        {[-length * 0.4, 0, length * 0.4].map((lz, li) => (
          <mesh key={li} position={[0, -0.32, lz]} castShadow>
            <boxGeometry args={[0.48, 0.56, 0.14]} />
            <meshStandardMaterial color="#475569" roughness={0.75} />
          </mesh>
        ))}
      </group>

      {/* Moving Crate/Bag Slots */}
      {Array.from({ length: crateCount }).map((_, idx) => (
        <group
          key={idx}
          ref={(el) => {
            cratesRef.current[idx] = el;
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.48, 0.24, 0.38]} />
            <meshStandardMaterial color={crateColor} roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <boxGeometry args={[0.4, 0.08, 0.3]} />
            <meshStandardMaterial color={lidColor} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

interface WorkerActorProps {
  from: [number, number, number];
  to: [number, number, number];
  shirtColor: string;
  hatColor: string;
  speed?: number;
  mode: 'carry_loop' | 'sort_station' | 'probe_station';
  crateColor?: string;
  tooltip: WorldTooltip;
}

/**
 * Reusable Unhurried Worker Actor (walk/carry crate/place on tray OR sort/probe berries).
 */
const WorkerActor: React.FC<WorkerActorProps> = ({
  from,
  to,
  shirtColor,
  hatColor,
  speed = 0.2,
  mode,
  crateColor = '#D62438',
  tooltip,
}) => {
  const tourSpeed = useWorldStore((s) => s.tourSpeed);
  const setHoveredTooltip = useWorldStore((s) => s.setHoveredTooltip);

  const rootRef = useRef<THREE.Group | null>(null);
  const leftArmRef = useRef<THREE.Group | null>(null);
  const rightArmRef = useRef<THREE.Group | null>(null);
  const leftLegRef = useRef<THREE.Group | null>(null);
  const rightLegRef = useRef<THREE.Group | null>(null);
  const crateRef = useRef<THREE.Group | null>(null);
  const clockRef = useRef(0);
  const yawRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * tourSpeed;
    clockRef.current += dt;
    const t = clockRef.current;

    if (!rootRef.current) return;

    if (mode === 'carry_loop') {
      const cycle = (t * speed) % 2.0; // 0..1 forward carry, 1..2 return empty
      const forward = cycle < 1.0;
      const p = forward ? cycle : cycle - 1.0;
      const ease = p * p * (3 - 2 * p);
      const ax = forward ? from[0] : to[0];
      const az = forward ? from[2] : to[2];
      const bx = forward ? to[0] : from[0];
      const bz = forward ? to[2] : from[2];
      const cx = THREE.MathUtils.lerp(ax, bx, ease);
      const cz = THREE.MathUtils.lerp(az, bz, ease);
      const targetYaw = Math.atan2(bx - ax, bz - az);
      let dYaw = (targetYaw - yawRef.current) % (Math.PI * 2);
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      yawRef.current += dYaw * Math.min(1, dt * 8);

      const gait = t * 8.5;
      rootRef.current.position.set(cx, from[1] + Math.abs(Math.sin(gait)) * 0.045, cz);
      rootRef.current.rotation.y = yawRef.current;

      const swing = Math.sin(gait) * 0.55;
      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      if (leftArmRef.current) leftArmRef.current.rotation.x = forward ? -0.92 : -swing * 0.7;
      if (rightArmRef.current) rightArmRef.current.rotation.x = forward ? -0.92 : swing * 0.7;
      if (crateRef.current) crateRef.current.visible = forward;
    } else {
      const targetYaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
      rootRef.current.position.set(from[0], from[1] + Math.sin(t * 2.4) * 0.015, from[2]);
      rootRef.current.rotation.y = targetYaw;
      if (mode === 'sort_station') {
        const pick = Math.sin(t * 3.8);
        if (leftArmRef.current) leftArmRef.current.rotation.x = -0.78 + pick * 0.32;
        if (rightArmRef.current) rightArmRef.current.rotation.x = -0.82 - pick * 0.34;
      } else {
        if (rightArmRef.current) rightArmRef.current.rotation.x = -1.1 + Math.sin(t * 3.2) * 0.22;
        if (leftArmRef.current) leftArmRef.current.rotation.x = -0.35;
      }
      if (crateRef.current) crateRef.current.visible = false;
    }
  });

  return (
    <group
      ref={rootRef}
      position={from}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredTooltip(tooltip);
      }}
      onPointerOut={() => setHoveredTooltip(null)}
    >
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.36, 12]} />
        <meshBasicMaterial color="#090D16" transparent opacity={0.32} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <group ref={leftLegRef} position={[-0.13, 0.5, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow>
          <boxGeometry args={[0.18, 0.5, 0.2]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.13, 0.5, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow>
          <boxGeometry args={[0.18, 0.5, 0.2]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} />
        </mesh>
      </group>
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[0.46, 0.54, 0.26]} />
        <meshStandardMaterial color={shirtColor} roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.28, 0]} castShadow>
        <boxGeometry args={[0.34, 0.34, 0.34]} />
        <meshStandardMaterial color="#D69E76" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.46, 0.03]} castShadow>
        <boxGeometry args={[0.36, 0.12, 0.38]} />
        <meshStandardMaterial color={hatColor} roughness={0.72} />
      </mesh>
      <group ref={leftArmRef} position={[-0.31, 1.05, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <boxGeometry args={[0.15, 0.44, 0.16]} />
          <meshStandardMaterial color={shirtColor} roughness={0.8} />
        </mesh>
      </group>
      <group ref={rightArmRef} position={[0.31, 1.05, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <boxGeometry args={[0.15, 0.44, 0.16]} />
          <meshStandardMaterial color={shirtColor} roughness={0.8} />
        </mesh>
      </group>
      <group ref={crateRef} position={[0, 0.86, 0.42]}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.24, 0.36]} />
          <meshStandardMaterial color="#EAEAE6" roughness={0.74} />
        </mesh>
        <mesh position={[0, 0.13, 0]}>
          <boxGeometry args={[0.42, 0.08, 0.28]} />
          <meshStandardMaterial color={crateColor} roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Unhurried Igatpuri Factory Line (Act 1):
 * - Polyhouse worker carries crates through AST-55 arch onto Intake Conveyor
 * - QC Inspector probes pulp <= 4.5°C into AST-26 Pre-Cool
 * - Loaded Pallet Jack (AST-38) shuttles packed EPS boxes to Reefer bay
 */
export const IgatpuriFactoryLine: React.FC = () => {
  const yIgt = TIER_Y.IGATPURI;
  const tourSpeed = useWorldStore((s) => s.tourSpeed);
  const setHoveredTooltip = useWorldStore((s) => s.setHoveredTooltip);
  const jackRef = useRef<THREE.Group | null>(null);
  const jackTime = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * tourSpeed;
    jackTime.current += dt;
    if (jackRef.current) {
      const p = 0.5 + 0.5 * Math.sin(jackTime.current * 0.75);
      jackRef.current.position.set(
        THREE.MathUtils.lerp(-31.4, -34.2, p),
        yIgt + 0.08,
        THREE.MathUtils.lerp(0.2, 2.7, p)
      );
      jackRef.current.rotation.y = Math.cos(jackTime.current * 0.75) >= 0 ? -0.75 : 2.38;
    }
  });

  return (
    <group name="igatpuri-living-factory-line">
      <ConveyorBelt
        start={[-40.2, yIgt + 0.62, -1.6]}
        end={[-32.2, yIgt + 0.62, -1.6]}
        crateColor="#EAEAE6"
        lidColor="#D62438"
        crateCount={4}
        speed={0.18}
        tooltip={{
          title: 'Igatpuri Intake & Pre-Cool Conveyor',
          badge: 'QR-01 → QR-02 · ≤ 4.5°C',
          what: 'Automated intake tray carrying farm harvest crates into AST-26 Pre-Cool.',
          happening: 'Field crates pass core-pulp probe inspection before entering 4.2°C chiller.',
          why: 'Removes field heat within 45 min of picking, slashing farm shrinkage to 3.5%.',
        }}
      />

      <WorkerActor
        from={[-46.0, yIgt + 0.05, 1.8]}
        to={[-40.4, yIgt + 0.05, -1.0]}
        shirtColor="#1D4B2C"
        hatColor="#D63333"
        speed={0.22}
        mode="carry_loop"
        tooltip={{
          title: 'Farm Custody Transfer Worker',
          badge: 'QR-01 Custody Gate',
          what: 'M²Labo intake handler receiving fresh harvest outside AST-55 arch.',
          happening: 'Carrying AST-11 ventilated strawberry crates onto the dock conveyor tray.',
          why: 'Marks exact custody handover boundary from HiMedia grower to M²Labo.',
        }}
      />

      <WorkerActor
        from={[-35.8, yIgt + 0.05, -0.5]}
        to={[-35.8, yIgt + 0.05, -1.6]}
        shirtColor="#0284C7"
        hatColor="#F8FAFC"
        mode="probe_station"
        tooltip={{
          title: 'Pre-Cool QC Pulp Prober',
          badge: 'QR-02 · Core ≤ 4.5°C',
          what: 'Quality assurance specialist checking berry core temperature.',
          happening: 'Probing incoming harvest crates before sealing EPS master boxes.',
          why: 'Server hard-blocks dispatch if core pulp exceeds 4.5°C.',
        }}
      />

      {/* Loaded Pallet Jack AST-38 carrying EPS master box AST-10 */}
      <group
        ref={jackRef}
        position={[-32.4, yIgt + 0.08, 1.2]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredTooltip({
            title: 'Pre-Cooled EPS Pallet Jack (AST-38)',
            badge: 'QR-04 Dispatch Prep',
            what: 'Electric pallet jack transferring 46×33 EPS master boxes (AST-10).',
            happening: 'Loading sealed chilled crates directly to the AST-17 Reefer bay.',
            why: 'Maintains unbroken thermal chain before QR-04 FASTag exit verification.',
          });
        }}
        onPointerOut={() => setHoveredTooltip(null)}
      >
        <VoxelModel assetId="AST-38" scale={1.08} />
        <VoxelModel assetId="AST-10" position={[0, 0.42, 0.2]} scale={1.1} />
      </group>
    </group>
  );
};

/**
 * Unhurried Andheri MIDC Conveyor & 4-Bucket Sorting Line (Act 3):
 * - Receiving conveyor from BAY 01 into AST-32 4-Bucket QC bench
 * - Side Frozen Conveyor transferring B3 secondary fruit west into recessed AST-53 (-18°C)
 * - Vegibus Packing Conveyor (AST-34) feeding Flow A bags to BAY 02
 */
export const MidcFactoryLine: React.FC = () => {
  const yMidc = TIER_Y.MIDC;
  return (
    <group name="midc-living-conveyor-sorting-line">
      {/* 1. Receiving Conveyor: BAY 01 -> AST-32 */}
      <ConveyorBelt
        start={[16.8, yMidc + 0.62, 1.2]}
        end={[18.2, yMidc + 0.62, -1.6]}
        crateColor="#EAEAE6"
        lidColor="#22C55E"
        crateCount={3}
        speed={0.2}
        tooltip={{
          title: 'MIDC BAY 01 Receiving Conveyor',
          badge: 'QR-05 Intake · 2.5°C',
          what: 'Chilled receiving belt carrying line-haul crates from Kasara Ghat reefer.',
          happening: 'Unloading batches into the AST-32 4-Bucket Mass Balance bench.',
          why: 'Enforces B1 + B2 + B3 + B4 = Received strict FIFO accountability.',
        }}
      />

      {/* 2. Side Branch Conveyor: B3 Secondary Grade -> AST-53 (-18°C Frozen Annex) */}
      <ConveyorBelt
        start={[16.4, yMidc + 0.62, -2.6]}
        end={[9.8, yMidc + 0.62, -2.6]}
        crateColor="#F59E0B"
        lidColor="#0284C7"
        crateCount={4}
        speed={0.18}
        tooltip={{
          title: 'B3 → -18°C Frozen Annex Branch Belt',
          badge: 'FSSAI B3→B2 Hard Block',
          what: 'Isolated side conveyor routing Grade B3 fruit directly into AST-53.',
          happening: 'Chilled pulp diverts automatically to -18°C Ichigo Pops processing.',
          why: 'FSSAI guardrail permanently blocks B3 fruit from re-entering fresh B2 punnets.',
        }}
      />

      {/* 3. Vegibus Packing Conveyor: AST-34 -> BAY 02 Dispatch */}
      <ConveyorBelt
        start={[25.0, yMidc + 0.62, -1.8]}
        end={[25.0, yMidc + 0.62, 1.4]}
        crateColor="#181C20"
        lidColor="#38BDF8"
        crateCount={3}
        speed={0.2}
        tooltip={{
          title: 'Vegibus Dispatch Packing Conveyor',
          badge: 'QR-08 · FIFO SEALED',
          what: 'Final punnet & Flow A insulated bag assembly belt (AST-34).',
          happening: 'Packing B1/B2 orders into matte-black AST-14 cold bags at 2.5°C.',
          why: 'Ensures strict T1/T2 FIFO lot traceability to Mumbai B2B and B2C channels.',
        }}
      />

      {/* 4. Two Articulated MIDC Sorting & Packing Employees */}
      <WorkerActor
        from={[17.2, yMidc + 0.08, -1.8]}
        to={[18.2, yMidc + 0.08, -1.8]}
        shirtColor="#F8FAFC"
        hatColor="#0284C7"
        mode="sort_station"
        tooltip={{
          title: '4-Bucket QC Sorter',
          badge: 'QR-07 Mass Balance',
          what: 'MIDC grading technician sorting crates across Buckets B1–B4.',
          happening: 'Picking firm prime berries for B1/B2 and diverting soft fruit to B3.',
          why: 'Zero untracked shrinkage and zero FSSAI cross-grade contamination.',
        }}
      />

      <WorkerActor
        from={[26.1, yMidc + 0.08, -1.0]}
        to={[25.0, yMidc + 0.08, -1.0]}
        shirtColor="#1D4B2C"
        hatColor="#4ADE80"
        mode="sort_station"
        tooltip={{
          title: 'Vegibus Fulfilment Packer',
          badge: 'QR-08 Packing Desk',
          what: 'Outbound cold-chain specialist packing Flow A insulated bags.',
          happening: 'Sealing gel-packed AST-14 bags for Colaba HoReCa & Bandra 3PL vans.',
          why: 'Locks sub-5°C core temperature during Mumbai urban last-mile transit.',
        }}
      />
    </group>
  );
};
