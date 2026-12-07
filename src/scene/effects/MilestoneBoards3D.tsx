import React, { useMemo } from 'react';
import * as THREE from 'three';
import { TIER_Y, WORLD_ZONES, type LandmarkKind } from '@/data/worldLayout';
import { useWorldStore } from '@/stores/useWorldStore';

interface BoardSpec {
  zoneIdx: number;
  code: string;
  title: string;
  subtitle: string;
  accent: string;
  pos: [number, number, number];
  rotY: number;
  what: string;
  happening: string;
  why: string;
}

const BOARD_SPECS: BoardSpec[] = [
  {
    zoneIdx: 0,
    code: 'ACT 01 · FARM',
    title: 'Igatpuri Polyhouses',
    subtitle: 'QR-L1 Custody Boundary',
    accent: '#D63333',
    pos: [-44.2, TIER_Y.IGATPURI, 8.2],
    rotY: 0.28,
    what: 'Diegetic Milestone Signboard for Act 1 Highland Farm.',
    happening: 'Growers harvest ICHIGO® berries outside the M²Labo AST-55 custody wall.',
    why: 'Click to open Milestone Atlas for farm yield, Brix 11.8°, and handover rules.',
  },
  {
    zoneIdx: 1,
    code: 'ACT 02 · PRE-COOL',
    title: 'Pre-Cool & QR-04 Gate',
    subtitle: '≤4.5°C · FASTag >₹1k',
    accent: '#38BDF8',
    pos: [-29.4, TIER_Y.IGATPURI, 7.6],
    rotY: 0.15,
    what: 'Diegetic Milestone Signboard for Act 2 Pre-Cool & Dispatch.',
    happening: 'Conveyor feeds 4.2°C chiller before QR-04 FASTag boom verification.',
    why: 'Click to inspect pre-cool hard gate thresholds & dispatch telemetry.',
  },
  {
    zoneIdx: 2,
    code: 'ACT 03 · GHAT',
    title: 'Kasara Ghat Corridor',
    subtitle: 'GPS ≤5.0°C · AST-19',
    accent: '#4ADE80',
    pos: [-4.2, 5.2, 6.4],
    rotY: 0.25,
    what: 'Diegetic Milestone Signboard for Act 3 Mountain Transit.',
    happening: 'AST-17 Reefer descends Samruddhi viaduct past Sahyadri waterfall.',
    why: 'Click to launch Ghat Chase-Cam or inspect transit hold rules.',
  },
  {
    zoneIdx: 3,
    code: 'ACT 04 · MIDC',
    title: 'Andheri Cold Hub',
    subtitle: '2.5°C · FIFO 4-Bucket',
    accent: '#38BDF8',
    pos: [21.0, TIER_Y.MIDC, 7.8],
    rotY: 0,
    what: 'Diegetic Milestone Signboard for Act 4 MIDC Cutaway Hub.',
    happening: 'Receiving, B1–B4 sorting, B3 frozen split & Vegibus packing conveyors run live.',
    why: 'Click to inspect 4-Bucket Mass Balance and FIFO allocation.',
  },
  {
    zoneIdx: 4,
    code: 'ACT 05 · MUMBAI',
    title: 'B2B Colaba & B2C',
    subtitle: 'QR-09 POD & Cold RTO',
    accent: '#F59E0B',
    pos: [67.8, TIER_Y.MUMBAI, -3.8],
    rotY: -0.35,
    what: 'Diegetic Milestone Signboard for Act 5 Mumbai Coastal Deliveries.',
    happening: 'Colaba Chef POD verifies B2B direct; Bandra enforces zero-drop Cold RTO.',
    why: 'Click to open Mumbai dual-channel splits & Apollo Bunder milestones.',
  },
  {
    zoneIdx: 5,
    code: 'ACT 06 · ANNEX',
    title: 'Frozen -18°C & Firewall',
    subtitle: 'Flow A / B Zero-Mix',
    accent: '#F59E0B',
    pos: [4.2, TIER_Y.MIDC, 4.6],
    rotY: 0.35,
    what: 'Diegetic Milestone Signboard for Act 6 Reverse Firewall.',
    happening: 'AST-53 (-18°C) isolates Flow B Igatpuri EPS from Flow A MIDC cold bags.',
    why: 'Click to inspect Thermal X-Ray isolation rules and reverse logistics.',
  },
];

function createBoardTexture(spec: BoardSpec): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F1B16';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = spec.accent;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(spec.code, 18, 36);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(spec.title, 18, 72);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(spec.subtitle, 18, 104);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Diegetic 3D Architectural Milestone Signboards flanking each of the 6 Cold-Chain Zones.
 * Hover triggers Smart Help Tooltip; Click opens Milestone Atlas + flies to zone.
 */
export const MilestoneBoards3D: React.FC<{ onSelectLandmark?: (kind: LandmarkKind, gateCode?: string) => void }> = () => {
  const activeMilestone = useWorldStore((s) => s.activeMilestone);
  const selectMilestone = useWorldStore((s) => s.selectMilestone);
  const toggleMilestoneAtlas = useWorldStore((s) => s.toggleMilestoneAtlas);
  const setHoveredTooltip = useWorldStore((s) => s.setHoveredTooltip);

  const textures = useMemo(() => BOARD_SPECS.map((s) => createBoardTexture(s)), []);

  return (
    <group name="milestone-boards-3d">
      {BOARD_SPECS.map((b, i) => {
        const active = activeMilestone === b.zoneIdx;
        return (
          <group
            key={b.code}
            position={b.pos}
            rotation={[0, b.rotY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              setHoveredTooltip({
                title: b.title,
                badge: b.code,
                what: b.what,
                happening: b.happening,
                why: b.why,
              });
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'default';
              setHoveredTooltip(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              selectMilestone(b.zoneIdx);
              toggleMilestoneAtlas(true);
            }}
          >
            {/* Steel Dual Support Posts */}
            <mesh position={[-0.75, 0.75, 0]} castShadow>
              <boxGeometry args={[0.12, 1.5, 0.12]} />
              <meshStandardMaterial color="#334155" roughness={0.65} />
            </mesh>
            <mesh position={[0.75, 0.75, 0]} castShadow>
              <boxGeometry args={[0.12, 1.5, 0.12]} />
              <meshStandardMaterial color="#334155" roughness={0.65} />
            </mesh>
            {/* Dark Backing Cabinet */}
            <mesh position={[0, 1.55, 0]} castShadow>
              <boxGeometry args={[2.3, 1.15, 0.16]} />
              <meshStandardMaterial color={active ? '#1E293B' : '#0F172A'} roughness={0.6} />
            </mesh>
            {/* Front Painted-Pixel Sign Plaque (NearestFilter) */}
            <mesh position={[0, 1.55, 0.09]}>
              <planeGeometry args={[2.18, 1.04]} />
              <meshStandardMaterial
                map={textures[i]}
                emissive="#ffffff"
                emissiveMap={textures[i]}
                emissiveIntensity={active ? 0.55 : 0.22}
                roughness={0.5}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export { WORLD_ZONES };
