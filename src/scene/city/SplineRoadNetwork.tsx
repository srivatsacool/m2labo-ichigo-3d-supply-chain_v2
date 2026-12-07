import React, { useMemo } from 'react';
import * as THREE from 'three';
import { sampleHighwayLane, TIER_Y } from '@/data/worldLayout';
import { getConnectorStartU, getMasterCorridorCurve } from '@/scene/core/Splines';
import { VoxelModel } from '@/scene/core/VoxelModel';
import { getPbrMaterial } from '@/scene/core/MaterialRegistry';
import { MidcMumbaiConnector } from './MidcMumbaiConnector';

/**
 * Builds an elevation-aware extruded road ribbon strictly following the Igatpuri -> MIDC highway spline
 * (stops cleanly inside MIDC at t=0.67 so MidcMumbaiConnector takes over seamlessly into Mumbai!).
 */
function buildRoadRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  width: number,
  tMax = 0.67,
  segments = 96,
  yOffset = 0.1
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const halfW = width / 2;
  const totalLen = curve.getLength() * tMax;

  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * tMax;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

    const leftPt = p.clone().addScaledVector(right, -halfW);
    const rightPt = p.clone().addScaledVector(right, halfW);

    positions.push(leftPt.x, leftPt.y + yOffset, leftPt.z);
    positions.push(rightPt.x, rightPt.y + yOffset, rightPt.z);
    normals.push(0, 1, 0, 0, 1, 0);

    const vCoord = ((i / segments) * totalLen) / 6.0;
    uvs.push(0, vCoord, 1, vCoord);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createDualCarriagewayTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3D444C';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#343B42';
  for (let y = 0; y < h; y += 4) {
    for (let x = 8; x < w - 8; x += 4) {
      if ((x * 3 + y * 5) % 7 === 0) ctx.fillRect(x, y, 2, 2);
    }
  }

  ctx.fillStyle = '#D9D2BE';
  ctx.fillRect(0, 0, 9, h);
  ctx.fillRect(w - 9, 0, 9, h);

  ctx.fillStyle = '#CFC8B2';
  ctx.fillRect(w / 2 - 4, 0, 8, h);

  ctx.fillStyle = '#F7E7B4';
  for (let y = 8; y < h; y += 32) {
    ctx.fillRect(w * 0.27 - 1.5, y, 3, 18);
    ctx.fillRect(w * 0.73 - 1.5, y, 3, 18);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const SplineRoadNetwork: React.FC<{ onSelectTruck: () => void }> = ({ onSelectTruck }) => {
  const curve = useMemo(() => getMasterCorridorCurve(), []);
  const splitU = useMemo(() => getConnectorStartU(), []);
  const roadGeo = useMemo(() => buildRoadRibbonGeometry(curve, 7.6, splitU, 96, 0.1), [curve, splitU]);
  const medianGeo = useMemo(() => buildRoadRibbonGeometry(curve, 0.55, splitU - 0.015, 84, 0.36), [curve, splitU]);
  const roadTex = useMemo(() => createDualCarriagewayTexture(), []);

  const midcYardAsphalt = useMemo(() => getPbrMaterial('mumbai_asphalt_weathered', 6, 4), []);
  const igatpuriAsphalt = useMemo(() => getPbrMaterial('mumbai_asphalt_weathered', 3, 2), []);
  const mainBlvdAsphalt = useMemo(() => getPbrMaterial('mumbai_asphalt_weathered', 7, 2), []);
  const blvdExtAsphalt = useMemo(() => getPbrMaterial('mumbai_asphalt_weathered', 3, 2), []);
  const crossAveAsphalt = useMemo(() => getPbrMaterial('mumbai_asphalt_weathered', 2, 7), []);
  const b2bAsphalt = useMemo(() => getPbrMaterial('mumbai_asphalt_weathered', 4, 1.5), []);
  const b2cAsphalt = useMemo(() => getPbrMaterial('mumbai_asphalt_weathered', 6, 1.5), []);

  const paverBorderLong = useMemo(() => getPbrMaterial('sidewalk_paver_stone', 8, 1), []);
  const paverBorderShort = useMemo(() => getPbrMaterial('sidewalk_paver_stone', 3, 1), []);
  const paverCrossSidewalk = useMemo(() => getPbrMaterial('sidewalk_paver_stone', 1, 3), []);

  const gantryPose = useMemo(() => sampleHighwayLane(0.39, 0), []);
  const signPose = useMemo(() => sampleHighwayLane(0.52, 0), []);
  const viaductPoses = useMemo(() => [0.16, 0.24, 0.32].map((t) => sampleHighwayLane(t, 0)), []);

  const yMum = TIER_Y.MUMBAI;

  return (
    <group name="elevated-spline-road-network">
      {/* Igatpuri -> Kasara Ghat -> Andheri MIDC Dual-Carriageway Ribbon */}
      <mesh geometry={roadGeo} receiveShadow>
        <meshStandardMaterial map={roadTex} roughness={0.86} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={medianGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#D5CEB8" roughness={0.84} side={THREE.DoubleSide} />
      </mesh>

      {/* Rebuilt 4-Lane MIDC-to-Mumbai Arterial Boulevard */}
      <MidcMumbaiConnector />

      {/* Kasara Ghat Viaduct Pillars (AST-56) */}
      {viaductPoses.map((vp, i) => (
        <VoxelModel
          key={`viaduct-${i}`}
          assetId="AST-56"
          position={[vp.pos.x, vp.pos.y - 7.5, vp.pos.z]}
          rotation={[0, vp.yaw + Math.PI / 2, 0]}
          scale={1.05}
        />
      ))}

      {/* Igatpuri Dock Paved Apron (Tier 1, y = +14.0m) */}
      <mesh position={[-36, TIER_Y.IGATPURI + 0.06, 2.2]} material={igatpuriAsphalt} receiveShadow>
        <boxGeometry args={[12.5, 0.12, 9.5]} />
      </mesh>

      {/* MIDC Paved Logistics Yard & Loading Apron (Tier 2, y = +3.0m) */}
      <mesh position={[21, TIER_Y.MIDC + 0.05, 3.8]} material={midcYardAsphalt} receiveShadow>
        <boxGeometry args={[28, 0.1, 18]} />
      </mesh>
      {[-6.5, -2.2, 2.2, 6.5].map((dx, i) => (
        <mesh key={i} position={[21 + dx, TIER_Y.MIDC + 0.11, -0.2]} receiveShadow>
          <boxGeometry args={[0.2, 0.02, 3.8]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[21, TIER_Y.MIDC + 0.12, 16.5]} receiveShadow castShadow>
        <boxGeometry args={[30, 0.25, 0.4]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.85} />
      </mesh>

      {/* =====================================================================
          MUMBAI COASTAL STREET AVENUES (Tier 3, y = +0.5m)
         ===================================================================== */}
      {/* 1. Main East-West Boulevard continuing cleanly x = 48..77 at z = 0.6 (linking to Apollo Bunder) */}
      <mesh position={[62.5, yMum + 0.05, 0.6]} material={mainBlvdAsphalt} receiveShadow>
        <boxGeometry args={[29.0, 0.1, 9.2]} />
      </mesh>
      {/* Seamless waterfront continuation beyond MidcMumbaiConnector (x = 67..77) flush at y + 0.16 */}
      <mesh position={[72.0, yMum + 0.145, 0.6]} material={blvdExtAsphalt} receiveShadow>
        <boxGeometry args={[10.0, 0.03, 9.6]} />
      </mesh>
      <mesh position={[72.0, yMum + 0.165, 0.6]} receiveShadow>
        <boxGeometry args={[9.4, 0.015, 0.22]} />
        <meshStandardMaterial color="#F59E0B" roughness={0.72} />
      </mesh>
      {/* Paver sidewalk borders flanking the waterfront boulevard extension (x = 67..77) */}
      <mesh position={[72.0, yMum + 0.1, -4.85]} material={paverBorderShort} receiveShadow>
        <boxGeometry args={[10.0, 0.14, 1.5]} />
      </mesh>
      <mesh position={[72.0, yMum + 0.1, 6.05]} material={paverBorderShort} receiveShadow>
        <boxGeometry args={[10.0, 0.14, 1.5]} />
      </mesh>

      {/* 2. North-South Cross-Avenue at x = 65.5 (z = -12..+14) linking B2B Colaba, B2C Bandra & Apollo Bunder */}
      <mesh position={[65.5, yMum + 0.052, 1.0]} material={crossAveAsphalt} receiveShadow>
        <boxGeometry args={[6.2, 0.1, 26.0]} />
      </mesh>
      {/* Segmented paver sidewalk borders flanking x = 65.5 (clear across Main Boulevard z = -4.2..+5.4) */}
      <mesh position={[61.6, yMum + 0.07, -8.1]} material={paverCrossSidewalk} receiveShadow>
        <boxGeometry args={[1.6, 0.14, 7.8]} />
      </mesh>
      <mesh position={[69.4, yMum + 0.07, -8.1]} material={paverCrossSidewalk} receiveShadow>
        <boxGeometry args={[1.6, 0.14, 7.8]} />
      </mesh>
      <mesh position={[61.6, yMum + 0.07, 9.7]} material={paverCrossSidewalk} receiveShadow>
        <boxGeometry args={[1.6, 0.14, 8.6]} />
      </mesh>
      <mesh position={[69.4, yMum + 0.07, 9.7]} material={paverCrossSidewalk} receiveShadow>
        <boxGeometry args={[1.6, 0.14, 8.6]} />
      </mesh>
      {/* Dashed white centerline markings along Cross-Avenue */}
      {[-10.5, -8.0, -5.5, 6.5, 9.0, 11.5].map((mz, i) => (
        <mesh key={`cx-dash-${i}`} position={[65.5, yMum + 0.106, mz]} receiveShadow>
          <boxGeometry args={[0.18, 0.015, 1.2]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.72} />
        </mesh>
      ))}

      {/* 3. B2B Colaba HoReCa Receiving Bay & Boulevard (x = 50..66, z = -3.8) */}
      <mesh position={[58.0, yMum + 0.048, -3.8]} material={b2bAsphalt} receiveShadow>
        <boxGeometry args={[16.0, 0.1, 4.8]} />
      </mesh>
      <mesh position={[57.0, yMum + 0.07, -6.9]} material={paverBorderLong} receiveShadow>
        <boxGeometry args={[17.5, 0.14, 1.5]} />
      </mesh>

      {/* 4. B2C Bandra Residential Society Street (x = 48..73, z = +10.2) + Paver Sidewalks & Landscaped Median */}
      <mesh position={[60.5, yMum + 0.051, 10.2]} material={b2cAsphalt} receiveShadow>
        <boxGeometry args={[25.0, 0.1, 5.2]} />
      </mesh>
      {/* South raised paver sidewalk along residential society lobbies */}
      <mesh position={[60.5, yMum + 0.07, 13.7]} material={paverBorderLong} receiveShadow>
        <boxGeometry args={[25.0, 0.14, 1.8]} />
      </mesh>
      {/* North landscaped median strip (split cleanly at x = 65.5 Cross-Avenue) */}
      <mesh position={[54.9, yMum + 0.07, 7.05]} material={paverBorderLong} receiveShadow>
        <boxGeometry args={[13.8, 0.14, 1.2]} />
      </mesh>
      <mesh position={[54.9, yMum + 0.16, 7.05]} receiveShadow>
        <boxGeometry args={[13.0, 0.08, 0.68]} />
        <meshStandardMaterial color="#3F7E1C" roughness={0.86} />
      </mesh>
      <mesh position={[70.9, yMum + 0.07, 7.05]} material={paverBorderShort} receiveShadow>
        <boxGeometry args={[4.2, 0.14, 1.2]} />
      </mesh>
      <mesh position={[70.9, yMum + 0.16, 7.05]} receiveShadow>
        <boxGeometry args={[3.6, 0.08, 0.68]} />
        <meshStandardMaterial color="#3F7E1C" roughness={0.86} />
      </mesh>

      {/* Squarely Aligned FASTag Toll Gantry (AST-27) */}
      <VoxelModel
        assetId="AST-27"
        position={[gantryPose.pos.x, gantryPose.pos.y, gantryPose.pos.z]}
        rotation={[0, gantryPose.yaw + Math.PI / 2, 0]}
        scale={0.88}
        cursorPointer
        onClick={onSelectTruck}
      />

      {/* Highway Overhead Gantry Sign (AST-62) */}
      <VoxelModel
        assetId="AST-62"
        position={[signPose.pos.x, signPose.pos.y, signPose.pos.z]}
        rotation={[0, signPose.yaw + Math.PI / 2, 0]}
        scale={0.92}
      />
    </group>
  );
};
