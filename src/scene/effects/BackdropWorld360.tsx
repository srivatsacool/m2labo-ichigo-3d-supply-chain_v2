import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VoxelModel } from '@/scene/core/VoxelModel';

function buildCurvedViaductDeck(curve: THREE.CatmullRomCurve3, halfW: number, height: number, segs = 48): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const topY = height * 0.5;
  const botY = -height * 0.5;

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u).normalize();
    const rx = -tan.z;
    const rz = tan.x;
    positions.push(
      p.x - rx * halfW, p.y + topY, p.z - rz * halfW,
      p.x + rx * halfW, p.y + topY, p.z + rz * halfW,
      p.x - rx * halfW, p.y + botY, p.z - rz * halfW,
      p.x + rx * halfW, p.y + botY, p.z + rz * halfW
    );
    normals.push(0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0);
    if (i < segs) {
      const a = i * 4;
      const b = a + 4;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
      indices.push(a + 2, b + 2, a + 3, a + 3, b + 2, b + 3);
      indices.push(a, b, a + 2, a + 2, b, b + 2);
      indices.push(a + 1, a + 3, b + 1, a + 3, b + 3, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const _metroPos = new THREE.Vector3();
const _metroTan = new THREE.Vector3();

/**
 * Animated 3-Car Elevated Mumbai Metro Train (AST-71) gliding along a gently curved
 * elevated viaduct across the northern hills with 2.5s station dwells.
 */
const ElevatedMumbaiMetro: React.FC = () => {
  const trainRef = useRef<THREE.Group | null>(null);
  const timer = useRef(0);

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-12, 8.4, -22.5),
          new THREE.Vector3(6, 8.4, -24.2),
          new THREE.Vector3(24, 8.4, -22.2),
          new THREE.Vector3(44, 8.4, -23.4),
          new THREE.Vector3(64, 8.4, -28.0),
        ],
        false,
        'catmullrom',
        0.45
      ),
    []
  );

  const deckGeo = useMemo(() => buildCurvedViaductDeck(curve, 1.9, 0.85, 52), [curve]);
  const piers = useMemo(
    () =>
      [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92].map((u) => {
        const p = curve.getPointAt(u);
        const tan = curve.getTangentAt(u).normalize();
        return { p, yaw: Math.atan2(tan.x, tan.z) };
      }),
    [curve]
  );
  const stationPose = useMemo(() => {
    const p = curve.getPointAt(0.42);
    const tan = curve.getTangentAt(0.42).normalize();
    return { p, yaw: Math.atan2(tan.x, tan.z) };
  }, [curve]);

  useEffect(() => () => deckGeo.dispose(), [deckGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    timer.current = (timer.current + dt) % 22.0;
    const t = timer.current;

    let u = 0.42;
    let rev = false;

    if (t < 2.5) {
      u = 0.1;
    } else if (t < 6.0) {
      const p = (t - 2.5) / 3.5;
      u = THREE.MathUtils.lerp(0.1, 0.42, p * p * (3 - 2 * p));
    } else if (t < 8.5) {
      u = 0.42;
    } else if (t < 12.5) {
      const p = (t - 8.5) / 4.0;
      u = THREE.MathUtils.lerp(0.42, 0.88, p * p * (3 - 2 * p));
    } else if (t < 15.0) {
      u = 0.88;
      rev = true;
    } else {
      const p = (t - 15.0) / 7.0;
      u = THREE.MathUtils.lerp(0.88, 0.1, p * p * (3 - 2 * p));
      rev = true;
    }

    if (trainRef.current) {
      curve.getPointAt(u, _metroPos);
      curve.getTangentAt(u, _metroTan).normalize();
      if (rev) _metroTan.negate();
      trainRef.current.position.set(_metroPos.x, _metroPos.y + 0.45, _metroPos.z);
      trainRef.current.rotation.y = Math.atan2(_metroTan.x, _metroTan.z) - Math.PI / 2;
    }
  });

  return (
    <group name="mumbai-elevated-metro-corridor">
      <mesh geometry={deckGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#CBD5E1" roughness={0.82} />
      </mesh>

      {/* MIDC Metro Station Canopy Platform */}
      <group position={[stationPose.p.x, stationPose.p.y + 0.45, stationPose.p.z]} rotation={[0, stationPose.yaw - Math.PI / 2, 0]}>
        <mesh position={[0, 1.5, -2.1]} castShadow>
          <boxGeometry args={[14, 0.32, 2.8]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.45} />
        </mesh>
        <mesh position={[-5.5, 0.75, -2.6]} castShadow>
          <boxGeometry args={[0.35, 1.5, 0.35]} />
          <meshStandardMaterial color="#64748B" roughness={0.75} />
        </mesh>
        <mesh position={[5.5, 0.75, -2.6]} castShadow>
          <boxGeometry args={[0.35, 1.5, 0.35]} />
          <meshStandardMaterial color="#64748B" roughness={0.75} />
        </mesh>
      </group>

      {/* Curved Viaduct Support Piers */}
      {piers.map((pier, i) => (
        <group key={i} position={[pier.p.x, 0, pier.p.z]} rotation={[0, pier.yaw - Math.PI / 2, 0]}>
          <mesh position={[0, 4.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.35, 8.4, 1.55]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.85} />
          </mesh>
          <mesh position={[0, 7.9, 0]}>
            <boxGeometry args={[1.8, 0.7, 3.4]} />
            <meshStandardMaterial color="#B8C3D0" roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* 3-Car Sleek Animated AST-71 Mumbai Metro Train */}
      <group ref={trainRef} position={[22, 8.85, -22.2]}>
        <VoxelModel assetId="AST-71" position={[-6.5, 0, 0]} scale={1.0} />
        <VoxelModel assetId="AST-71" position={[0, 0, 0]} scale={1.0} />
        <VoxelModel assetId="AST-71" position={[6.5, 0, 0]} scale={1.0} />
      </group>
    </group>
  );
};

/**
 * Procedural painted-pixel architectural facade texture for distant Bandra / Worli high-rises.
 */
function createSkylineFacadeTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#E8E4DA';
  ctx.fillRect(0, 0, w, h);

  // Subtle floor stringcourses + glass window grid
  for (let y = 6; y < h - 8; y += 8) {
    ctx.fillStyle = '#CFC9BC';
    ctx.fillRect(0, y + 5, w, 2);
    for (let x = 6; x < w - 8; x += 10) {
      ctx.fillStyle = (x + y) % 20 === 0 ? '#BAE6FD' : '#7DD3FC';
      ctx.fillRect(x, y, 6, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Instanced Bandra / Lower Parel / Worli Tiered Coastal High-Rise Skyline + Distant Sahyadri Mountain Range.
 * Wraps the entire 360° horizon so ZERO empty sky/terrain gaps appear from any camera angle.
 */
const DistantSkylineAndMountains: React.FC = () => {
  const towerRef = useRef<THREE.InstancedMesh | null>(null);
  const peakBaseRef = useRef<THREE.InstancedMesh | null>(null);
  const peakMidRef = useRef<THREE.InstancedMesh | null>(null);
  const peakCrestRef = useRef<THREE.InstancedMesh | null>(null);
  const facadeTex = useMemo(() => createSkylineFacadeTexture(), []);

  const towers = useMemo(
    () => [
      { x: 36, z: -40, w: 6.5, h: 24, d: 6.5, c: '#F1EAD8' },
      { x: 45, z: -44, w: 7.2, h: 30, d: 7.2, c: '#E6EEF2' },
      { x: 54, z: -38, w: 6.8, h: 26, d: 6.8, c: '#EFE0CA' },
      { x: 63, z: -42, w: 8.0, h: 34, d: 7.4, c: '#E4EFF5' },
      { x: 70, z: -36, w: 6.4, h: 22, d: 6.4, c: '#F4ECE0' },
      { x: 49, z: -52, w: 9.0, h: 38, d: 8.5, c: '#E2EDF5' },
      { x: 60, z: -54, w: 8.5, h: 32, d: 8.0, c: '#EFE8DC' },
      { x: 39, z: -56, w: 7.8, h: 28, d: 7.5, c: '#E8EDF2' },
      { x: 71, z: -48, w: 7.0, h: 25, d: 7.0, c: '#E8F0F2' },
      { x: 77, z: -42, w: 7.4, h: 29, d: 7.2, c: '#E5EEF4' },
      { x: 80, z: -52, w: 7.8, h: 33, d: 7.6, c: '#EFE6D5' },
    ],
    []
  );

  const peaks = useMemo(
    () => [
      { x: -98, z: -64, r: 30, h: 42, c: '#355E2A' },
      { x: -70, z: -68, r: 34, h: 48, c: '#2E5629' },
      { x: -42, z: -72, r: 36, h: 45, c: '#3A6434' },
      { x: -16, z: -70, r: 30, h: 38, c: '#41693E' },
      { x: 8, z: -68, r: 32, h: 32, c: '#48763C' },
      { x: 26, z: -66, r: 28, h: 28, c: '#4F7E44' },
      { x: -108, z: -32, r: 28, h: 38, c: '#36612A' },
      { x: -112, z: 2, r: 30, h: 36, c: '#3F6B2F' },
      { x: -106, z: 34, r: 28, h: 32, c: '#487634' },
      { x: -78, z: 54, r: 28, h: 26, c: '#457331' },
      { x: -46, z: 58, r: 24, h: 22, c: '#4B7B35' },
    ],
    []
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (towerRef.current) {
      towers.forEach((t, i) => {
        dummy.position.set(t.x, t.h / 2 + 0.5, t.z);
        dummy.scale.set(t.w, t.h, t.d);
        dummy.rotation.set(0, (i % 3) * 0.06, 0);
        dummy.updateMatrix();
        towerRef.current!.setMatrixAt(i, dummy.matrix);
        towerRef.current!.setColorAt(i, new THREE.Color(t.c));
      });
      towerRef.current.instanceMatrix.needsUpdate = true;
      if (towerRef.current.instanceColor) towerRef.current.instanceColor.needsUpdate = true;
    }

    if (peakBaseRef.current && peakMidRef.current && peakCrestRef.current) {
      const col = new THREE.Color();
      const midTint = new THREE.Color('#5A6B5C');
      const crestTint = new THREE.Color('#274721');
      peaks.forEach((p, i) => {
        const yaw = ((i % 4) - 1.5) * 0.14;
        const h1 = p.h * 0.44;
        const h2 = p.h * 0.34;
        const h3 = p.h * 0.22;

        // Tier 1: Wide stepped mountain foothill
        dummy.position.set(p.x, h1 / 2 - 1.0, p.z);
        dummy.scale.set(p.r, h1, p.r * 0.9);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        peakBaseRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(p.c);
        peakBaseRef.current!.setColorAt(i, col);

        // Tier 2: Granite cliff terrace
        dummy.position.set(p.x + (i % 2 === 0 ? 1.5 : -1.5), h1 + h2 / 2 - 1.0, p.z);
        dummy.scale.set(p.r * 0.66, h2, p.r * 0.6);
        dummy.rotation.set(0, yaw + 0.08, 0);
        dummy.updateMatrix();
        peakMidRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(p.c).lerp(midTint, 0.35);
        peakMidRef.current!.setColorAt(i, col);

        // Tier 3: Dark green voxel peak crest
        dummy.position.set(p.x + (i % 2 === 0 ? 2.2 : -2.2), h1 + h2 + h3 / 2 - 1.0, p.z);
        dummy.scale.set(p.r * 0.36, h3, p.r * 0.34);
        dummy.rotation.set(0, yaw - 0.05, 0);
        dummy.updateMatrix();
        peakCrestRef.current!.setMatrixAt(i, dummy.matrix);
        col.set(p.c).lerp(crestTint, 0.45);
        peakCrestRef.current!.setColorAt(i, col);
      });
      [peakBaseRef.current, peakMidRef.current, peakCrestRef.current].forEach((mesh) => {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      });
    }
  }, [towers, peaks]);

  return (
    <group name="distant-360-skyline-and-mountains">
      <instancedMesh ref={towerRef} args={[undefined, undefined, towers.length]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial map={facadeTex} roughness={0.78} />
      </instancedMesh>
      <instancedMesh ref={peakBaseRef} args={[undefined, undefined, peaks.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.94} />
      </instancedMesh>
      <instancedMesh ref={peakMidRef} args={[undefined, undefined, peaks.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={peakCrestRef} args={[undefined, undefined, peaks.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
    </group>
  );
};

/**
 * 360° Layered World Backdrop:
 * - Andheri MIDC Neighboring Industrial Warehouses & Water Tower (fills behind MIDC!)
 * - Elevated Mumbai Metro Viaduct + Animated 3-Car AST-71 Metro Train
 * - Bandra / Lower Parel / Worli Coastal High-Rises (fills NE gap between MIDC & Mumbai!)
 * - Sahyadri Rural Farmhouses & Transmission Pylons (fills W/N Igatpuri mountain valley!)
 */
export const BackdropWorld360: React.FC = () => {
  return (
    <group name="backdrop-world-360">
      {/* 1. Andheri MIDC Neighboring Industrial Estate (North behind MIDC) */}
      <VoxelModel assetId="AST-69" position={[8, 3.0, -31]} rotation={[0, 0.04, 0]} scale={1.08} />
      <VoxelModel assetId="AST-70" position={[20, 3.0, -33]} rotation={[0, -0.05, 0]} scale={1.1} />
      <VoxelModel assetId="AST-69" position={[31, 3.0, -31]} rotation={[0, -0.08, 0]} scale={1.02} />
      <VoxelModel assetId="AST-70" position={[12, 3.2, -43]} rotation={[0, 0.08, 0]} scale={1.12} />
      <VoxelModel assetId="AST-69" position={[26, 3.2, -44]} rotation={[0, -0.05, 0]} scale={1.15} />
      <VoxelModel assetId="AST-72" position={[36, 3.0, -38]} rotation={[0, 0.05, 0]} scale={0.92} />

      {/* 2. Elevated Mumbai Metro Corridor + Animated Metro Train */}
      <ElevatedMumbaiMetro />

      {/* 3. Bandra / Lower Parel / Worli Tiered Coastal Skyline (fills MIDC-to-Mumbai NE gap) */}
      <VoxelModel assetId="AST-72" position={[45, 0.5, -31]} rotation={[0, 0.08, 0]} scale={1.08} />
      <VoxelModel assetId="AST-73" position={[55, 0.5, -33]} rotation={[0, -0.1, 0]} scale={1.05} />
      <VoxelModel assetId="AST-72" position={[64, 0.5, -29]} rotation={[0, -0.2, 0]} scale={0.98} />
      <VoxelModel assetId="AST-72" position={[73, 0.5, -31]} rotation={[0, 0.12, 0]} scale={1.02} />
      <VoxelModel assetId="AST-73" position={[80, 0.5, -34]} rotation={[0, -0.14, 0]} scale={0.96} />
      <VoxelModel assetId="AST-51" position={[41, 1.2, -21]} rotation={[0, 0.1, 0]} scale={0.95} />
      <VoxelModel assetId="AST-49" position={[51, 0.5, -23]} rotation={[0, 0, 0]} scale={0.95} />

      {/* 4. Sahyadri Rural Farmhouse & Transmission Pylons (West/North behind Igatpuri) */}
      <VoxelModel assetId="AST-75" position={[-76, 16.0, -8]} rotation={[0, 0.3, 0]} scale={1.05} />
      <VoxelModel assetId="AST-75" position={[-66, 15.5, -32]} rotation={[0, -0.25, 0]} scale={1.0} />
      <VoxelModel assetId="AST-75" position={[-34, 15.0, -36]} rotation={[0, 0.2, 0]} scale={1.0} />

      {/* 5. Instanced 360° Horizon High-Rises & Layered Sahyadri Peaks */}
      <DistantSkylineAndMountains />
    </group>
  );
};
