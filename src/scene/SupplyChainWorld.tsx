import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { VoxelModel, preloadAssets } from './core/VoxelModel';
import { WorldLighting } from './lighting/WorldLighting';
import { ContinuousTerrain } from './terrain/ContinuousTerrain';
import { SplineRoadNetwork } from './city/SplineRoadNetwork';
import { MumbaiCityMasterplan } from './city/MumbaiCityMasterplan';
import { DiegeticFlows } from './fleet/DiegeticFlows';
import { OpenWorldVistas } from './effects/OpenWorldVistas';
import { SahyadriWaterfall } from './effects/SahyadriWaterfall';
import { BackdropWorld360 } from './effects/BackdropWorld360';
import { ZoneMicroDetails } from './effects/ZoneMicroDetails';
import { IgatpuriExitGateAssembly, LivingNpcWorld } from './characters/LivingNpcSystem';
import { IntroCloudVeil } from './effects/IntroCloudVeil';
import { ReverseFirewallXRay } from './effects/ReverseFirewallXRay';
import { MilestoneBoards3D } from './effects/MilestoneBoards3D';
import { IgatpuriFactoryLine, MidcFactoryLine } from './choreography/FactoryChoreography';
import { TIER_Y, type FlowViewMode, type LandmarkKind } from '@/data/worldLayout';
import { SSOT } from '@/data/ssot';
import { useWorldStore, type WorldTooltip } from '@/stores/useWorldStore';

interface SupplyChainWorldProps {
  activeMilestone: number;
  midcCutaway: boolean;
  showLabels: boolean;
  flowMode: FlowViewMode;
  chaosMode: boolean;
  returnBoost: number;
  tourSpeed: number;
  onSelectLandmark: (kind: LandmarkKind, gateCode?: string) => void;
}

const MinimalGlassPin: React.FC<{
  position: [number, number, number];
  code: string;
  label: string;
  active?: boolean;
  accent?: 'green' | 'cyan' | 'amber' | 'crimson';
  onClick: () => void;
}> = ({ position, code, label, active = false, accent = 'green', onClick }) => {
  const dotColor =
    accent === 'cyan'
      ? 'bg-[#38BDF8]'
      : accent === 'amber'
        ? 'bg-[#F59E0B]'
        : accent === 'crimson'
          ? 'bg-[#D63333]'
          : 'bg-[#4ADE80]';

  return (
    <Html position={position} center zIndexRange={[8, 0]}>
      <button
        type="button"
        onClick={onClick}
        className={`pointer-events-auto px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition hover:scale-105 ${
          active
            ? 'bg-[#0F1E17]/78 text-white ring-1 ring-[#4ADE80] backdrop-blur-md shadow-md'
            : 'bg-white/45 text-[#0F172A] border border-white/60 backdrop-blur-md shadow-sm opacity-90 hover:opacity-100'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        <span className="font-mono-num font-bold">{code}</span>
        <span className="hidden sm:inline opacity-85">{label}</span>
      </button>
    </Html>
  );
};

const QrPedestalNode: React.FC<{
  position: [number, number, number];
  gateCode: string;
  active: boolean;
  onClick: () => void;
}> = ({ position, gateCode, active, onClick }) => {
  const ringRef = useRef<THREE.Mesh | null>(null);
  const setHoveredTooltip = useWorldStore((s) => s.setHoveredTooltip);

  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const t = clock.getElapsedTime();
    const s = active ? 1.0 + Math.sin(t * 4.2) * 0.18 : 0.9;
    ringRef.current.scale.set(s, 1, s);
  });

  return (
    <group
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHoveredTooltip({
          title: `QR Custody Gate ${gateCode}`,
          badge: 'CLICK TO WALK & SCAN',
          what: `Field verification kiosk (${gateCode}) wired to M²Labo ERP.`,
          happening: active ? 'Checkpoint active / verified in current custody chain.' : 'Ready for AST-76 mobile QR scan verification.',
          why: 'Click in 3rd-Person or Explore mode to make the operator walk up, scan, and wave all-clear.',
        });
      }}
      onPointerOut={() => setHoveredTooltip(null)}
    >
      <VoxelModel assetId="AST-36" scale={1.12} cursorPointer onClick={onClick} />
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[0.68, 0.96, 16]} />
        <meshStandardMaterial
          color={active ? '#4ADE80' : '#38BDF8'}
          emissive={active ? '#4ADE80' : '#38BDF8'}
          emissiveIntensity={active ? 1.25 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

/**
 * Clean-Slate 64-Asset Froxel Voxel World (AST-01..AST-64):
 * - ZERO smooth primitive filler boxes (100% Froxel voxel geometry!)
 * - True 3-tier elevation: Igatpuri (y=+14m) -> Kasara Ghat -> MIDC (y=+3m) -> Mumbai (y=+0.5m) -> Sea (y=0)
 * - Clean open cutaway on AST-28 MIDC Hub (NO murky grey glass wrapper!)
 * - Architectural Froxel AST-53 Frozen Secondary & Reverse Firewall Annex
 */
preloadAssets([
  'AST-36', 'AST-65', 'AST-66', 'AST-67', 'AST-68',
  'AST-69', 'AST-70', 'AST-71', 'AST-72', 'AST-73',
  'AST-74', 'AST-75', 'AST-76',
]);

export const SupplyChainWorld: React.FC<SupplyChainWorldProps> = ({
  activeMilestone,
  showLabels,
  flowMode,
  chaosMode,
  returnBoost,
  tourSpeed,
  onSelectLandmark,
}) => {
  const robotRef = useRef<THREE.Group | null>(null);
  const startQrScan = useWorldStore((s) => s.startQrScan);
  const verifiedGates = useWorldStore((s) => s.verifiedGates);
  const playMode = useWorldStore((s) => s.playMode);
  const activeQrScan = useWorldStore((s) => s.activeQrScan);
  const directorState = useWorldStore((s) => s.directorState);
  const setHoveredTooltip = useWorldStore((s) => s.setHoveredTooltip);
  const tip = (t: WorldTooltip | null) => setHoveredTooltip(t);
  const effectiveShowLabels =
    showLabels &&
    playMode !== 'firstPerson' &&
    !activeQrScan &&
    directorState !== 'INTRO_CLOUDS' &&
    directorState !== 'QR_GATE_CUTSCENE' &&
    directorState !== 'TRANSIT_CHASE_CAM';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (robotRef.current) {
      robotRef.current.position.y = TIER_Y.IGATPURI + 0.08 + Math.sin(t * 1.4) * 0.22;
      robotRef.current.rotation.y = Math.sin(t * 0.8) * 0.2;
    }
  });

  const yIgt = TIER_Y.IGATPURI;
  const yMidc = TIER_Y.MIDC;
  const yMum = TIER_Y.MUMBAI;

  return (
    <group name="m2labo-clean-slate-64-world">
      <WorldLighting />
      <ContinuousTerrain />
      <BackdropWorld360 />
      <SahyadriWaterfall />
      <ZoneMicroDetails />
      <OpenWorldVistas />
      <IntroCloudVeil />
      <ReverseFirewallXRay />
      <MilestoneBoards3D />
      <IgatpuriFactoryLine />
      <MidcFactoryLine />
      <SplineRoadNetwork onSelectTruck={() => onSelectLandmark('truck', 'GPS-5°C')} />
      <IgatpuriExitGateAssembly onSelect={onSelectLandmark} onSelectQr={startQrScan} />
      <LivingNpcWorld />

      {/* =====================================================================
          ZONE 01 — IGATPURI PLATEAU FARM (y = +14.0m, HiMedia OUTSIDE AST-55 Wall)
         ===================================================================== */}
      <group name="zone-01-igatpuri-farm">
        {/* Stepped Voxel Farm Retaining Wall & Gate Arch (AST-55) separating HiMedia from M2Labo */}
        <VoxelModel
          assetId="AST-55"
          position={[-43.5, yIgt, -1.5]}
          rotation={[0, Math.PI / 2, 0]}
          scale={1.15}
          cursorPointer
          onClick={() => onSelectLandmark('farm', 'QR-01')}
        />

        {/* HiMedia Hydroponic Polyhouses (AST-23) */}
        <group
          onPointerOver={(e) => {
            e.stopPropagation();
            tip({
              title: 'HiMedia / Higronics Polyhouses',
              badge: 'OUTSIDE CUSTODY FENCE',
              what: 'Protected tabletop hydroponic strawberry greenhouses at Igatpuri (+14m).',
              happening: 'Harvested crimson crates exit toward the AST-55 handover arch.',
              why: 'M²Labo custody begins strictly at QR-01 inside AST-55, never upstream.',
            });
          }}
          onPointerOut={() => tip(null)}
        >
          <VoxelModel assetId="AST-23" position={[-56, yIgt, -6]} rotation={[0, 0.06, 0]} scale={0.88} cursorPointer onClick={() => onSelectLandmark('farm', 'QR-L1')} />
          <VoxelModel assetId="AST-23" position={[-54, yIgt, 4.5]} rotation={[0, -0.05, 0]} scale={0.8} cursorPointer onClick={() => onSelectLandmark('farm', 'QR-L1')} />
        </group>

        {/* Vertical Hydroponic Strawberry Towers (AST-24) */}
        <VoxelModel assetId="AST-24" position={[-48.2, yIgt, -7.2]} scale={1.2} cursorPointer onClick={() => onSelectLandmark('farm')} />
        <VoxelModel assetId="AST-24" position={[-46.5, yIgt, -4.6]} scale={1.2} cursorPointer onClick={() => onSelectLandmark('farm')} />
        <VoxelModel assetId="AST-24" position={[-46.5, yIgt, -1.8]} scale={1.2} cursorPointer onClick={() => onSelectLandmark('farm')} />
        <VoxelModel assetId="AST-24" position={[-48.2, yIgt, 1.2]} scale={1.2} cursorPointer onClick={() => onSelectLandmark('farm')} />

        {/* Animated Red Robotic Harvester Arm (AST-06) outside custody wall */}
        <group ref={robotRef} position={[-45.8, yIgt + 0.08, -6.2]}>
          <VoxelModel assetId="AST-06" scale={1.12} cursorPointer onClick={() => onSelectLandmark('farm', 'QR-L1')} />
        </group>

        {/* Natural-Scale Staged Harvest Crates (AST-11) & Hero Berry Display Planter (AST-47/07) */}
        <VoxelModel assetId="AST-11" position={[-45.5, yIgt, 2.8]} scale={1.2} cursorPointer onClick={() => onSelectLandmark('strawberries')} />
        <VoxelModel assetId="AST-11" position={[-45.5, yIgt + 0.34, 2.8]} scale={1.2} cursorPointer onClick={() => onSelectLandmark('strawberries')} />
        <VoxelModel assetId="AST-47" position={[-45.8, yIgt, 5.2]} scale={1.15} cursorPointer onClick={() => onSelectLandmark('strawberries', 'QR-L1')} />
        <VoxelModel assetId="AST-07" position={[-44.6, yIgt, 5.4]} scale={0.95} cursorPointer onClick={() => onSelectLandmark('strawberries', 'QR-L1')} />

        {effectiveShowLabels && activeMilestone === 0 && (
          <MinimalGlassPin
            position={[-53, yIgt + 6.4, -3.5]}
            code="01"
            label="Igatpuri Farm"
            active={true}
            accent="crimson"
            onClick={() => onSelectLandmark('farm', 'QR-L1')}
          />
        )}
      </group>

      {/* =====================================================================
          ZONE 02 — FARM COLLECTION & PRE-COOLING (y = +14.0m, QR-01 / QR-02)
         ===================================================================== */}
      <group name="zone-02-collection-precool">
        {/* Grounded contact shadows for Collection & Pre-Cool structures */}
        <mesh position={[-36.5, yIgt + 0.02, -2.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.2, 5.2]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.26} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
        <mesh position={[-29.5, yIgt + 0.02, -4.6]} rotation={[-Math.PI / 2, 0, -0.22]}>
          <planeGeometry args={[6.8, 5.6]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.26} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
        <VoxelModel assetId="AST-25" position={[-36.5, yIgt, -2.5]} scale={0.88} cursorPointer onClick={() => onSelectLandmark('precool', 'QR-01')} />
        <group
          onPointerOver={(e) => {
            e.stopPropagation();
            tip({
              title: 'Igatpuri 4.2°C Pre-Cool Chamber',
              badge: 'HARD GATE ≤ 4.5°C',
              what: 'Blast-cooling intake & EPS master packing station (AST-26).',
              happening: 'Intake conveyor feeds freshly harvested berries into chilled racks.',
              why: 'Hard-blocks any batch above 4.5°C before QR-04 FASTag dispatch.',
            });
          }}
          onPointerOut={() => tip(null)}
        >
          <VoxelModel assetId="AST-26" position={[-29.5, yIgt, -4.6]} rotation={[0, -0.22, 0]} scale={0.94} cursorPointer onClick={() => onSelectLandmark('precool', 'QR-02')} />
        </group>
        <pointLight position={[-29.5, yIgt + 2.4, -3.2]} color="#7FE3F5" intensity={3.2} distance={9} decay={2} />

        <VoxelModel assetId="AST-37" position={[-29.5, yIgt + 3.0, -2.2]} scale={0.86} />
        <VoxelModel assetId="AST-02" position={[-35.0, yIgt + 0.05, 2.0]} rotation={[0, 0.5, 0]} scale={1.08} cursorPointer onClick={() => onSelectLandmark('precool', 'QR-01')} />
        <VoxelModel assetId="AST-38" position={[-33.2, yIgt + 0.05, 2.2]} rotation={[0, 1.1, 0]} scale={1.05} />
        <VoxelModel assetId="AST-16" position={[-36.8, yIgt + 1.15, 0.6]} scale={1.4} />

        <VoxelModel assetId="AST-08" position={[-38.5, yIgt + 0.08, 4.4]} scale={1.45} cursorPointer onClick={() => onSelectLandmark('strawberries')} />
        <VoxelModel assetId="AST-09" position={[-37.2, yIgt + 0.08, 4.5]} scale={1.45} cursorPointer onClick={() => onSelectLandmark('strawberries')} />
        <VoxelModel assetId="AST-10" position={[-32.5, yIgt + 0.08, 0.4]} scale={1.55} cursorPointer onClick={() => onSelectLandmark('precool', 'QR-03')} />
        <VoxelModel assetId="AST-12" position={[-34.0, yIgt + 0.08, 0.4]} scale={1.55} cursorPointer onClick={() => onSelectLandmark('strawberries')} />

        <QrPedestalNode position={[-40.5, yIgt + 0.05, 4.4]} gateCode="QR-01" active={activeMilestone === 1 || !!verifiedGates['QR-01']} onClick={() => startQrScan('QR-01')} />
        <QrPedestalNode position={[-27.5, yIgt + 0.05, -0.5]} gateCode="QR-02" active={activeMilestone === 1 || !!verifiedGates['QR-02']} onClick={() => startQrScan('QR-02')} />

        {effectiveShowLabels && activeMilestone === 1 && (
          <MinimalGlassPin
            position={[-33, yIgt + 5.8, -1.5]}
            code="02"
            label={`Pre-Cool ≤${SSOT.hardGates.precoolMaxC}°C · QR-04 FASTag >₹${SSOT.hardGates.fastagMinInr}`}
            active={true}
            accent="cyan"
            onClick={() => onSelectLandmark('precool', 'QR-04')}
          />
        )}
      </group>

      {/* =====================================================================
          ZONE 03 — KASARA GHAT & SAMRUDDHI DESCENT (y = +14m -> +3m)
         ===================================================================== */}
      <group name="zone-03-kasara-ghat">
        <VoxelModel assetId="AST-03" position={[-6.8, 5.2, 2.0]} rotation={[0, 0.5, 0]} scale={1.08} cursorPointer onClick={() => onSelectLandmark('truck', 'GPS-5°C')} />

        <VoxelModel
          assetId="AST-19"
          position={[-13.8, 7.6, 3.8]}
          rotation={[0, 0.45, 0]}
          scale={0.78}
          cursorPointer
          onClick={() => onSelectLandmark('truck', 'QR-04')}
        />
        <VoxelModel assetId="AST-44" position={[-10.8, 6.6, 1.5]} scale={chaosMode ? 1.35 : 0.9} />
        {chaosMode && (
          <pointLight position={[-10.8, 8.8, 1.5]} color="#FF3B30" intensity={6} distance={10} decay={2} />
        )}

        {effectiveShowLabels && activeMilestone === 2 && (
          <MinimalGlassPin
            position={[-6.5, 11.4, -4.2]}
            code="03"
            label="Kasara Ghat · 5.0°C Transit"
            active={true}
            accent="green"
            onClick={() => onSelectLandmark('truck', 'GPS-5°C')}
          />
        )}
      </group>

      {/* =====================================================================
          ZONE 04 — ANDHERI MIDC COLD HUB (y = +3.0m, Unobstructed Dollhouse Cutaway!)
         ===================================================================== */}
      <group name="zone-04-andheri-midc">
        {/* MIDC Perimeter Wall & Security Booth (AST-61) */}
        <VoxelModel assetId="AST-61" position={[7.8, yMidc, -10.5]} scale={1.05} />
        <VoxelModel assetId="AST-61" position={[22.0, yMidc, -10.5]} scale={1.05} />

        {/* Grounded contact shadow beneath AST-28 MIDC Cold Hub */}
        <mesh position={[21, yMidc + 0.02, -3.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[14.2, 9.8]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.26} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>

        {/* AST-28 MIDC Cold Hub rendered cleanly opaque (unobstructed front cutaway!) */}
        <group
          onPointerOver={(e) => {
            e.stopPropagation();
            tip({
              title: 'Andheri MIDC Cold Hub (AST-28)',
              badge: '2.5°C · STRICT FIFO',
              what: 'Central sorting, 4-Bucket QC & Vegibus fulfillment hub.',
              happening: 'Crates unload at BAY 01, sort B1–B4, and pack for B2B/B2C dispatch.',
              why: 'Core processing heart bridging Sahyadri farms to Mumbai last-mile delivery.',
            });
          }}
          onPointerOut={() => tip(null)}
        >
          <VoxelModel
            assetId="AST-28"
            position={[21, yMidc + 0.05, -3.2]}
            scale={1.08}
            cursorPointer
            onClick={() => onSelectLandmark('cold_storage', 'QR-05')}
          />
        </group>
        <pointLight position={[21, yMidc + 3.8, -2.5]} color="#7FE3F5" intensity={5.2} distance={16} decay={2} />

        {/* Interior Cold Storage Racks (AST-31), 4-Bucket QC (AST-32), Vegibus Desk (AST-34) */}
        <VoxelModel assetId="AST-31" position={[16.5, yMidc + 0.1, -5.2]} scale={1.02} cursorPointer onClick={() => onSelectLandmark('cold_storage', 'QR-05')} />
        <VoxelModel assetId="AST-31" position={[20.2, yMidc + 0.1, -5.2]} scale={1.02} cursorPointer onClick={() => onSelectLandmark('cold_storage', 'QR-05')} />
        <VoxelModel assetId="AST-31" position={[23.9, yMidc + 0.1, -5.2]} scale={1.02} cursorPointer onClick={() => onSelectLandmark('cold_storage', 'QR-05')} />

        <VoxelModel assetId="AST-32" position={[18.2, yMidc + 0.1, -0.8]} scale={1.02} cursorPointer onClick={() => onSelectLandmark('cold_storage', 'QR-07')} />
        <VoxelModel assetId="AST-34" position={[26.2, yMidc + 0.1, -0.8]} rotation={[0, -0.35, 0]} scale={1.02} cursorPointer onClick={() => onSelectLandmark('packing_desk', 'QR-08')} />

        {/* Flow A Matte-Black Bags (AST-14) & ColdCube 35L (AST-15) */}
        <VoxelModel assetId="AST-14" position={[28.8, yMidc + 0.1, 0.8]} scale={1.12} cursorPointer onClick={() => onSelectLandmark('packing_desk', 'QR-08')} />
        <VoxelModel assetId="AST-15" position={[30.0, yMidc + 0.1, -0.2]} scale={1.12} cursorPointer onClick={() => onSelectLandmark('packing_desk', 'QR-08')} />

        <VoxelModel assetId="AST-04" position={[18.5, yMidc + 0.1, 1.0]} rotation={[0, 3.1, 0]} scale={1.08} cursorPointer onClick={() => onSelectLandmark('cold_storage', 'QR-07')} />
        <VoxelModel assetId="AST-01" position={[25.5, yMidc + 0.1, 1.5]} rotation={[0, -0.8, 0]} scale={1.08} cursorPointer onClick={() => onSelectLandmark('packing_desk', 'QR-08')} />
        <VoxelModel assetId="AST-38" position={[14.2, yMidc + 0.1, 1.0]} rotation={[0, 0.4, 0]} scale={1.05} />
        {/* Compact fascia-mounted 4.5C/2.5C readout clear of the cutaway interior */}
        <VoxelModel assetId="AST-37" position={[25.6, yMidc + 6.4, -1.6]} scale={0.62} />

        <QrPedestalNode position={[14.6, yMidc + 0.08, 2.2]} gateCode="QR-05" active={activeMilestone === 3 || !!verifiedGates['QR-05']} onClick={() => startQrScan('QR-05')} />
        <QrPedestalNode position={[29.8, yMidc + 0.08, 2.2]} gateCode="QR-08" active={activeMilestone === 3 || !!verifiedGates['QR-08']} onClick={() => startQrScan('QR-08')} />

        {effectiveShowLabels && activeMilestone === 3 && (
          <MinimalGlassPin
            position={[21, yMidc + 7.8, -3.2]}
            code="04"
            label="MIDC Hub 2.5°C"
            active={true}
            accent="cyan"
            onClick={() => onSelectLandmark('cold_storage', 'QR-05')}
          />
        )}
      </group>

      {/* =====================================================================
          ZONE 06 — FROXEL AST-53 FROZEN SECONDARY & REVERSE FIREWALL ANNEX (y = +3.0m)
          Tucked cleanly into recessed West wing [7.6, yMidc+0.05, -3.4]
         ===================================================================== */}
      <group
        name="zone-06-ast53-frozen-annex"
        position={[7.6, yMidc + 0.05, -3.4]}
        onPointerOver={(e) => {
          e.stopPropagation();
          tip({
            title: 'Frozen Annex (-18°C) & Firewall',
            badge: 'QR-06 / QR-10 ZERO-MIX',
            what: 'Recessed deep-freeze wing housing AST-33, Ichigo Pops & AST-35 Firewall.',
            happening: 'Receives Grade B3 side-conveyor berries; isolates Flow B EPS from Flow A bags.',
            why: 'Zero Doorstep Abandonment + strict Flow A (MIDC) vs Flow B (Igatpuri) firewall.',
          });
        }}
        onPointerOut={() => tip(null)}
      >
        <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[12.0, 7.6]} />
          <meshBasicMaterial color="#090D16" transparent opacity={0.26} depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
        <VoxelModel
          assetId="AST-53"
          position={[0, 0, 0]}
          rotation={[0, 0, 0]}
          scale={0.96}
          cursorPointer
          onClick={() => onSelectLandmark('value_add', 'QR-06')}
        />
        <pointLight position={[2.2, 3.0, -0.5]} color="#7FE3F5" intensity={4.0} distance={11} decay={2} />

        {/* Dual Reverse Firewall (AST-35), -18C Freezer (AST-33), ICHIGO POPS (AST-13) & Fresh Punnets */}
        <VoxelModel assetId="AST-35" position={[4.8, 0.45, 0.2]} scale={0.92} cursorPointer onClick={() => onSelectLandmark('firewall', 'QR-10')} />
        <VoxelModel assetId="AST-33" position={[-2.2, 0.45, -1.0]} scale={0.96} cursorPointer onClick={() => onSelectLandmark('value_add', 'QR-06')} />
        <VoxelModel assetId="AST-13" position={[-1.4, 0.45, 1.4]} scale={2.5} cursorPointer onClick={() => onSelectLandmark('value_add', 'QR-06')} />
        <VoxelModel assetId="AST-13" position={[0.4, 0.45, 1.4]} rotation={[0, 0.3, 0]} scale={2.5} cursorPointer onClick={() => onSelectLandmark('value_add', 'QR-06')} />
        <VoxelModel assetId="AST-08" position={[2.0, 0.45, -0.4]} scale={1.4} cursorPointer onClick={() => onSelectLandmark('strawberries')} />
        <VoxelModel assetId="AST-07" position={[2.0, 0.45, 1.3]} scale={1.05} cursorPointer onClick={() => onSelectLandmark('strawberries')} />
      </group>

      <QrPedestalNode position={[6.2, yMidc + 0.08, 3.6]} gateCode="QR-10" active={activeMilestone === 5 || !!verifiedGates['QR-10']} onClick={() => startQrScan('QR-10')} />
      {effectiveShowLabels && activeMilestone === 5 && (
        <MinimalGlassPin
          position={[7.8, yMidc + 5.6, -2.6]}
          code="06"
          label="AST-53 Annex -18°C · Flow A/B"
          active={true}
          accent="amber"
          onClick={() => onSelectLandmark('value_add', 'QR-06')}
        />
      )}

      {/* =====================================================================
          ZONE 05 — MUMBAI COASTAL CITY (Apollo Bunder + B2B Colaba + B2C Bandra + Marine Drive)
         ===================================================================== */}
      <MumbaiCityMasterplan
        showLabels={effectiveShowLabels && activeMilestone === 4}
        activeMilestone={activeMilestone}
        tourSpeed={tourSpeed}
        onSelectLandmark={onSelectLandmark}
        onSelectQrStation={startQrScan}
      />

      {/* Elevation-Aware Spline-Locked Fleet + Flush Road Chevrons + Parabolic ERP Arcs */}
      <DiegeticFlows
        flowMode={flowMode}
        onSelectLandmark={onSelectLandmark}
        returnBoost={returnBoost}
        tourSpeed={tourSpeed}
      />
    </group>
  );
};
