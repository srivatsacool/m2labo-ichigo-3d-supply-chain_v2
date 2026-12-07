import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { VoxelModel } from '@/scene/core/VoxelModel';
import { getPbrMaterial, SHARED_MATS } from '@/scene/core/MaterialRegistry';
import { TIER_Y } from '@/data/worldLayout';

const PALM_Z_POSITIONS = [-20, -10, 0, 10, 20, 28] as const;
const BENCH_Z_POSITIONS = [-16, -12, -5, 5, 12, 16, 23] as const;
const COPING_PIER_Z_POSITIONS = [-24, -16, -8, 0, 8, 16, 24, 31] as const;
const TETRAPOD_COUNT = 52;

interface TetrapodPose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
}

/**
 * Builds a single 4-legged concrete tetrapod BufferGeometry (tetrahedral arm directions)
 * so all 44 coastal armor units render in one instanced draw call.
 */
function createTetrapodGeometry(): THREE.BufferGeometry {
  const armDirs: [number, number, number][] = [
    [0, 1, 0],
    [Math.sqrt(8 / 9), -1 / 3, 0],
    [-Math.sqrt(2 / 9), -1 / 3, Math.sqrt(2 / 3)],
    [-Math.sqrt(2 / 9), -1 / 3, -Math.sqrt(2 / 3)],
  ];

  const legLen = 0.64;
  const baseGeo = new THREE.CylinderGeometry(0.11, 0.21, legLen, 6);
  baseGeo.translate(0, legLen * 0.42, 0);

  const up = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const mat4 = new THREE.Matrix4();

  const nonIndexedParts: THREE.BufferGeometry[] = [];
  for (const [dx, dy, dz] of armDirs) {
    dirVec.set(dx, dy, dz).normalize();
    quat.setFromUnitVectors(up, dirVec);
    mat4.makeRotationFromQuaternion(quat);
    const part = baseGeo.clone();
    part.applyMatrix4(mat4);
    nonIndexedParts.push(part.toNonIndexed());
    part.dispose();
  }
  baseGeo.dispose();

  const totalVerts = nonIndexedParts.reduce((acc, g) => acc + g.attributes.position.count, 0);
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let vOffset = 0;
  for (const part of nonIndexedParts) {
    const posAttr = part.attributes.position;
    const normAttr = part.attributes.normal;
    const uvAttr = part.attributes.uv;
    positions.set(posAttr.array as Float32Array, vOffset * 3);
    normals.set(normAttr.array as Float32Array, vOffset * 3);
    uvs.set(uvAttr.array as Float32Array, vOffset * 2);
    vOffset += posAttr.count;
    part.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Marine Drive Queen's Necklace Promenade & Sea-Wall:
 * - Weathered wet basalt seawall (x = 80.5..82.8, y = 0.0..0.68, z = -26..+26)
 * - Sandstone coping parapet & stone pier bollards
 * - Interlocking stone paver promenade walkway (x = 77.8..81.2, y = 0.56)
 * - 44 instanced 4-legged concrete tetrapods along the Arabian Sea splash zone
 * - Coastal palms (AST-58) & wooden promenade benches facing the sea
 */
export const MarineDrivePromenade: React.FC = () => {
  const tetrapodRef = useRef<THREE.InstancedMesh | null>(null);
  const tetrapodGeo = useMemo(() => createTetrapodGeometry(), []);

  useEffect(() => {
    return () => {
      tetrapodGeo.dispose();
    };
  }, [tetrapodGeo]);

  const materials = useMemo(() => {
    return {
      wetBasalt: getPbrMaterial('marine_drive_basalt_seawall', 16, 1.5, {
        roughness: 0.45,
        colorTint: '#D8E0E6',
      }),
      sandstoneCoping: getPbrMaterial('colaba_sandstone_plaster', 16, 1, {
        roughness: 0.84,
        colorTint: '#EFE6D2',
      }),
      paverWalkway: getPbrMaterial('sidewalk_paver_stone', 2, 16, {
        roughness: 0.82,
      }),
      tetrapodConcrete: getPbrMaterial('sidewalk_paver_stone', 1, 1, {
        roughness: 0.88,
        colorTint: '#9AA3AC',
      }),
      benchWood: getPbrMaterial('painted_shopfront_wood', 1, 1, {
        roughness: 0.72,
        colorTint: '#C8925C',
      }),
    };
  }, []);

  const tetrapodPoses = useMemo<TetrapodPose[]>(() => {
    const list: TetrapodPose[] = [];
    for (let i = 0; i < TETRAPOD_COUNT; i++) {
      const t = i / (TETRAPOD_COUNT - 1);
      const z = THREE.MathUtils.lerp(-24.2, 32.5, t) + Math.sin(i * 2.1) * 0.22;
      const seCurvePull = z > 24 ? (z - 24) * 0.14 : 0;
      const row = i % 2;
      const x = (row === 0 ? 82.85 : 83.62) - seCurvePull + Math.cos(i * 1.7) * 0.24;
      const y = (row === 0 ? 0.28 : 0.18) + (Math.sin(i * 3.1) * 0.5 + 0.5) * 0.1;
      list.push({
        x,
        y,
        z,
        rx: Math.sin(i * 1.3) * 0.55,
        ry: (i * 1.17) % (Math.PI * 2),
        rz: Math.cos(i * 1.9) * 0.48,
        scale: 0.88 + ((i * 7) % 5) * 0.06,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const mesh = tetrapodRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const cLight = new THREE.Color('#AEB6BF');
    const cWet = new THREE.Color('#7C8691');
    const cMid = new THREE.Color('#959FA8');

    tetrapodPoses.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
      mesh.setColorAt(idx, idx % 3 === 0 ? cWet : idx % 3 === 1 ? cMid : cLight);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tetrapodPoses]);

  const yWalk = TIER_Y.MUMBAI + 0.06; // y = 0.56

  return (
    <group name="marine-drive-promenade">
      {/* Lower wet coastal basalt sea-wall base + curved SE breakwater turn (z = -26..+33) */}
      <mesh position={[81.65, 0.24, 2.5]} material={materials.wetBasalt} castShadow receiveShadow>
        <boxGeometry args={[2.3, 0.64, 57]} />
      </mesh>
      <mesh position={[82.45, 0.08, 2.5]} material={materials.wetBasalt} receiveShadow>
        <boxGeometry args={[0.9, 0.36, 57]} />
      </mesh>

      {/* Upper sandstone coping parapet along sea-wall crest (y = 0.56..0.68) */}
      <mesh position={[81.65, 0.62, 2.5]} material={materials.sandstoneCoping} castShadow receiveShadow>
        <boxGeometry args={[1.05, 0.12, 57]} />
      </mesh>
      {/* SE curved promenade return seawall arm */}
      <mesh position={[78.5, 0.34, 31.8]} rotation={[0, 0.42, 0]} material={materials.wetBasalt} castShadow receiveShadow>
        <boxGeometry args={[7.8, 0.68, 2.4]} />
      </mesh>

      {/* Coping pier caps spaced rhythmically along the parapet */}
      {COPING_PIER_Z_POSITIONS.map((pz, idx) => (
        <mesh
          key={`coping-pier-${idx}`}
          position={[81.65, 0.72, pz]}
          material={materials.sandstoneCoping}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[1.18, 0.18, 0.68]} />
        </mesh>
      ))}

      {/* Interlocking stone paver promenade walkway (x = 77.8..81.2, z = -26..+32) */}
      <mesh position={[79.5, 0.44, 2.5]} material={materials.paverWalkway} receiveShadow>
        <boxGeometry args={[3.4, 0.24, 57]} />
      </mesh>

      {/* West curb edging separating promenade from city road/plaza */}
      <mesh position={[77.82, 0.57, 2.5]} material={SHARED_MATS.concreteCurb} receiveShadow>
        <boxGeometry args={[0.18, 0.06, 57]} />
      </mesh>

      {/* 44 Instanced 4-Legged Concrete Tetrapods in the Arabian Sea Splash Zone */}
      <instancedMesh
        ref={tetrapodRef}
        args={[tetrapodGeo, materials.tetrapodConcrete, TETRAPOD_COUNT]}
        castShadow
        receiveShadow
      />

      {/* Coastal Palms (AST-58) along the promenade */}
      {PALM_Z_POSITIONS.map((pz, idx) => (
        <VoxelModel
          key={`marine-palm-${idx}`}
          assetId="AST-58"
          position={[79.8, yWalk, pz]}
          rotation={[0, Math.PI / 2, 0]}
          scale={0.95}
        />
      ))}

      {/* Wooden Promenade Benches facing the Arabian Sea (+X) */}
      {BENCH_Z_POSITIONS.map((bz, idx) => (
        <group key={`marine-bench-${idx}`} position={[80.55, yWalk, bz]}>
          {/* Iron legs */}
          <mesh position={[0, 0.18, -0.58]} material={SHARED_MATS.darkTrim} castShadow>
            <boxGeometry args={[0.38, 0.36, 0.08]} />
          </mesh>
          <mesh position={[0, 0.18, 0.58]} material={SHARED_MATS.darkTrim} castShadow>
            <boxGeometry args={[0.38, 0.36, 0.08]} />
          </mesh>
          {/* Wooden seat plank */}
          <mesh position={[0.04, 0.38, 0]} material={materials.benchWood} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.07, 1.44]} />
          </mesh>
          {/* Wooden backrest facing East toward the Arabian Sea */}
          <mesh position={[-0.16, 0.62, 0]} rotation={[0, 0, 0.14]} material={materials.benchWood} castShadow>
            <boxGeometry args={[0.07, 0.38, 1.44]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
