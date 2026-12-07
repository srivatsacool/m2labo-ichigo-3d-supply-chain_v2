import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TIER_Y } from '@/data/worldLayout';
import {
  getConnectorEndU,
  getConnectorStartU,
  getMasterCorridorCurve,
} from '@/scene/core/Splines';
import { VoxelModel } from '@/scene/core/VoxelModel';
import { getPbrMaterial } from '@/scene/core/MaterialRegistry';

function createBoulevardAsphaltTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#383F47';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#30363D';
  for (let y = 0; y < h; y += 4) {
    for (let x = 6; x < w - 6; x += 4) {
      if ((x * 5 + y * 3) % 7 === 0) ctx.fillRect(x, y, 2, 2);
    }
  }

  // Crisp concrete edge lines + yellow center median double-stripe
  ctx.fillStyle = '#E5DEC9';
  ctx.fillRect(0, 0, 5, h);
  ctx.fillRect(w - 5, 0, 5, h);

  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(w / 2 - 5, 0, 3, h);
  ctx.fillRect(w / 2 + 2, 0, 3, h);

  // Dashed 4-lane white lane dividers
  ctx.fillStyle = '#F8FAFC';
  for (let y = 6; y < h; y += 32) {
    ctx.fillRect(w * 0.25 - 1.5, y, 3, 18);
    ctx.fillRect(w * 0.75 - 1.5, y, 3, 18);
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

function createDirectionalGantryTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14532D';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('← ANDHERI MIDC COLD HUB  |  B2B COLABA & BKC →', w / 2, 46);

  ctx.fillStyle = '#FDE047';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('B2C RESIDENTIAL MILK-RUN ↗  |  M²LABO COLD CORRIDOR', w / 2, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildConnectorRibbon(
  curve: THREE.CatmullRomCurve3,
  uStart: number,
  uEnd: number,
  width: number,
  segments: number,
  yOffset: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const halfW = width / 2;
  const totalLen = curve.getLength() * Math.max(0.05, uEnd - uStart);

  for (let i = 0; i <= segments; i++) {
    const frac = i / segments;
    const t = THREE.MathUtils.lerp(uStart, uEnd, frac);
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

    const l = p.clone().addScaledVector(right, -halfW);
    const r = p.clone().addScaledVector(right, halfW);
    positions.push(l.x, l.y + yOffset, l.z);
    positions.push(r.x, r.y + yOffset, r.z);
    normals.push(0, 1, 0, 0, 1, 0);

    const vCoord = (frac * totalLen) / 7.5;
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

/**
 * Animated 3-Color Mumbai Arterial Traffic Light (Red / Amber / Green cycle in useFrame, zero setState).
 */
const MumbaiTrafficSignal: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  phaseOffset?: number;
}> = ({ position, rotationY = 0, phaseOffset = 0 }) => {
  const redRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const amberRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const greenRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useFrame(({ clock }) => {
    const cycle = (clock.getElapsedTime() + phaseOffset) % 9.0;
    const isGreen = cycle < 4.5;
    const isAmber = cycle >= 4.5 && cycle < 6.0;
    const isRed = cycle >= 6.0;

    if (greenRef.current) greenRef.current.emissiveIntensity = isGreen ? 2.4 : 0.12;
    if (amberRef.current) amberRef.current.emissiveIntensity = isAmber ? 2.4 : 0.12;
    if (redRef.current) redRef.current.emissiveIntensity = isRed ? 2.4 : 0.12;
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.9, 0]} castShadow>
        <boxGeometry args={[0.24, 3.8, 0.24]} />
        <meshStandardMaterial color="#334155" roughness={0.6} />
      </mesh>
      <mesh position={[0.7, 3.7, 0]} castShadow>
        <boxGeometry args={[1.6, 0.18, 0.18]} />
        <meshStandardMaterial color="#475569" roughness={0.55} />
      </mesh>
      {/* Signal Housing */}
      <mesh position={[1.15, 3.35, 0]} castShadow>
        <boxGeometry args={[0.42, 1.05, 0.36]} />
        <meshStandardMaterial color="#181C20" roughness={0.7} />
      </mesh>
      <mesh position={[1.15, 3.68, 0.2]}>
        <boxGeometry args={[0.24, 0.22, 0.06]} />
        <meshStandardMaterial ref={redRef} color="#EF4444" emissive="#EF4444" emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[1.15, 3.35, 0.2]}>
        <boxGeometry args={[0.24, 0.22, 0.06]} />
        <meshStandardMaterial ref={amberRef} color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[1.15, 3.02, 0.2]}>
        <boxGeometry args={[0.24, 0.22, 0.06]} />
        <meshStandardMaterial ref={greenRef} color="#4ADE80" emissive="#4ADE80" emissiveIntensity={2.4} />
      </mesh>
    </group>
  );
};

/**
 * Rebuilt 4-Lane MIDC-to-Mumbai Arterial Boulevard + Elevated Overpass:
 * - Smoothly curved CatmullRomCurve3 with clean banking (zero sharp kinks!)
 * - Shared PBR sidewalk paver stone, Colaba sandstone overpass piers & weathered Mumbai asphalt aprons
 * - Yellow center median with coastal palms, crosswalks, animated 3-color Mumbai traffic lights,
 *   overhead highway directional gantry, and AST-74 BEST bus stop shelter.
 */
export const MidcMumbaiConnector: React.FC = () => {
  const curve = useMemo(() => getMasterCorridorCurve(), []);
  const uStart = useMemo(() => getConnectorStartU(), []);
  const uEnd = useMemo(() => getConnectorEndU(), []);

  const roadGeo = useMemo(() => buildConnectorRibbon(curve, uStart, uEnd, 9.8, 72, 0.11), [curve, uStart, uEnd]);
  const medianGeo = useMemo(() => buildConnectorRibbon(curve, uStart, uEnd, 0.9, 64, 0.28), [curve, uStart, uEnd]);
  const sidewalkGeo = useMemo(() => buildConnectorRibbon(curve, uStart, uEnd, 12.2, 64, 0.06), [curve, uStart, uEnd]);
  const asphaltTex = useMemo(() => createBoulevardAsphaltTexture(), []);
  const gantryTex = useMemo(() => createDirectionalGantryTexture(), []);

  const sidewalkPbrMat = useMemo(() => getPbrMaterial('sidewalk_paver_stone', 4, 1), []);
  const medianCurbPbrMat = useMemo(
    () => getPbrMaterial('colaba_sandstone_plaster', 1, 2, { colorTint: '#E8DFC5' }),
    []
  );
  const pierPbrMat = useMemo(
    () => getPbrMaterial('colaba_sandstone_plaster', 2, 1, { colorTint: '#CBD5E1' }),
    []
  );
  const mergeApronMat = useMemo(() => getPbrMaterial('mumbai_asphalt_weathered', 2, 3), []);

  const medianPalmPts = useMemo(
    () => [0.22, 0.42, 0.62, 0.8].map((f) => curve.getPointAt(THREE.MathUtils.lerp(uStart, uEnd, f))),
    [curve, uStart, uEnd]
  );
  const gantryPt = useMemo(() => {
    const uG = THREE.MathUtils.lerp(uStart, uEnd, 0.42);
    const p = curve.getPointAt(uG);
    const tan = curve.getTangentAt(uG).normalize();
    const yaw = Math.atan2(tan.x, tan.z);
    return { p, yaw };
  }, [curve, uStart, uEnd]);

  return (
    <group name="midc-mumbai-arterial-boulevard">
      {/* Raised PBR Paver Stone Sidewalk Curb Base */}
      <mesh geometry={sidewalkGeo} material={sidewalkPbrMat} receiveShadow />

      {/* 4-Lane Asphalt Boulevard */}
      <mesh geometry={roadGeo} receiveShadow>
        <meshStandardMaterial map={asphaltTex} roughness={0.84} side={THREE.DoubleSide} />
      </mesh>

      {/* Sandstone-Trimmed Center Median Curb */}
      <mesh geometry={medianGeo} material={medianCurbPbrMat} castShadow receiveShadow />

      {/* Elevated Overpass Concrete Piers tucked strictly BELOW the descending deck (top <= py - 0.12) */}
      {[35.5, 39.5, 43.5].map((px, i) => {
        const t = (px - 34) / 13;
        const py = THREE.MathUtils.lerp(TIER_Y.MIDC, TIER_Y.MUMBAI, t * t * (3 - 2 * t));
        const pz = THREE.MathUtils.lerp(3.5, 1.3, t);
        const pierH = Math.max(0.3, py - 0.12);
        return (
          <mesh
            key={`op-pier-${i}`}
            position={[px, pierH / 2, pz]}
            material={pierPbrMat}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[2.6, pierH, 9.6]} />
          </mesh>
        );
      })}

      {/* Seamless Weathered Asphalt Merge Aprons at MIDC Gate (x=31..36) & Mumbai Intersection (x=47..53) */}
      <mesh position={[33.0, TIER_Y.MIDC + 0.05, 3.6]} material={mergeApronMat} receiveShadow>
        <boxGeometry args={[7.2, 0.1, 10.6]} />
      </mesh>
      <mesh position={[49.8, TIER_Y.MUMBAI + 0.05, 0.8]} material={mergeApronMat} receiveShadow>
        <boxGeometry args={[7.5, 0.1, 12.2]} />
      </mesh>

      {/* Median Swaying Palms & Ornamental Hedges */}
      {medianPalmPts.map((pt, i) => (
        <group key={i} position={[pt.x, pt.y + 0.25, pt.z]}>
          <mesh position={[0, 1.25, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.2, 2.5, 6]} />
            <meshStandardMaterial color="#8B5A2B" roughness={0.88} />
          </mesh>
          {[0, 1.2, 2.4, 3.6, 4.8].map((ang, fi) => (
            <mesh
              key={fi}
              position={[Math.cos(ang) * 0.65, 2.5, Math.sin(ang) * 0.65]}
              rotation={[0.25, -ang, 0.3]}
            >
              <boxGeometry args={[1.1, 0.12, 0.35]} />
              <meshStandardMaterial color="#488A0F" roughness={0.78} />
            </mesh>
          ))}
          <mesh position={[0, 0.22, 0]}>
            <boxGeometry args={[0.7, 0.35, 0.7]} />
            <meshStandardMaterial color="#3F7E1C" roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Zebra Pedestrian Crosswalks at MIDC Exit (x=34.5) & Mumbai Entry (x=47.8) */}
      {[-3.4, -2.1, -0.8, 0.8, 2.1, 3.4].map((dz, i) => (
        <React.Fragment key={i}>
          <mesh position={[34.5, TIER_Y.MIDC + 0.13, 3.4 + dz]} receiveShadow>
            <boxGeometry args={[1.6, 0.02, 0.55]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
          </mesh>
          <mesh position={[47.8, TIER_Y.MUMBAI + 0.13, 0.7 + dz]} receiveShadow>
            <boxGeometry args={[1.8, 0.02, 0.55]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Animated 3-Color Mumbai Traffic Signals */}
      <MumbaiTrafficSignal position={[47.2, TIER_Y.MUMBAI + 0.08, -4.4]} rotationY={0} phaseOffset={0} />
      <MumbaiTrafficSignal position={[47.2, TIER_Y.MUMBAI + 0.08, 6.0]} rotationY={Math.PI} phaseOffset={4.5} />

      {/* Overhead Green Highway Directional Gantry Sign */}
      <group
        position={[gantryPt.p.x, gantryPt.p.y + 0.08, gantryPt.p.z]}
        rotation={[0, gantryPt.yaw + Math.PI / 2, 0]}
      >
        <mesh position={[-5.4, 2.6, 0]} castShadow>
          <boxGeometry args={[0.35, 5.2, 0.35]} />
          <meshStandardMaterial color="#64748B" roughness={0.6} />
        </mesh>
        <mesh position={[5.4, 2.6, 0]} castShadow>
          <boxGeometry args={[0.35, 5.2, 0.35]} />
          <meshStandardMaterial color="#64748B" roughness={0.6} />
        </mesh>
        <mesh position={[0, 4.95, 0]} castShadow>
          <boxGeometry args={[11.2, 0.36, 0.36]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.55} />
        </mesh>
        <mesh position={[0, 4.9, 0.24]}>
          <boxGeometry args={[9.4, 2.2, 0.14]} />
          <meshStandardMaterial map={gantryTex} roughness={0.65} />
        </mesh>
        <mesh position={[0, 4.9, -0.24]} rotation={[0, Math.PI, 0]}>
          <boxGeometry args={[9.4, 2.2, 0.14]} />
          <meshStandardMaterial map={gantryTex} roughness={0.65} />
        </mesh>
      </group>

      {/* BEST Bus Stop Shelter & Street Furniture (AST-74) on Mumbai Approach Sidewalk */}
      <VoxelModel assetId="AST-74" position={[45.8, TIER_Y.MUMBAI + 0.1, 6.6]} rotation={[0, Math.PI, 0]} scale={1.15} />
    </group>
  );
};
