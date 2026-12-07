import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldStore } from '@/stores/useWorldStore';

interface CloudSubPuff {
  clusterAng: number;
  baseRadius: number;
  baseY: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  sx: number;
  sy: number;
  sz: number;
  speed: number;
  isTop: boolean;
}

/**
 * Fluffy Multi-Puff Voxel Cumulus Intro Cloud Bank (16 sculpted cumulus clusters = 80 sub-puffs):
 * - Replaces single blocky translucent boxes with layered organic voxel cumulus silhouettes
 * - Maintains a clean central valley aperture (ring >= 13.5m) & fades completely before y = 48 (zero lens clip!)
 * - Strictly zero setState and zero allocations inside useFrame.
 */
export const IntroCloudVeil: React.FC = () => {
  const groupRef = useRef<THREE.Group | null>(null);
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const matRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const elapsedRef = useRef(0);
  const lastSeqRef = useRef(0);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const puffs = useMemo<CloudSubPuff[]>(() => {
    const out: CloudSubPuff[] = [];
    const subOffsets: Array<[number, number, number, number, number, number, boolean]> = [
      [0, 0.7, 0, 4.2, 2.2, 3.8, true],
      [-2.1, -0.1, 0.6, 3.4, 1.8, 3.2, false],
      [2.2, 0.0, -0.5, 3.3, 1.9, 3.1, false],
      [0.4, 1.5, -0.4, 2.5, 1.6, 2.4, true],
      [-0.6, -0.4, -1.6, 2.9, 1.5, 2.7, false],
    ];
    for (let c = 0; c < 16; c++) {
      const ang = (c / 16) * Math.PI * 2 + (c % 2) * 0.18;
      const ring = 14.0 + (c % 4) * 5.2;
      const baseY = 43 + (c % 4) * 2.6;
      const spd = 16 + (c % 5) * 3.4;
      for (const [ox, oy, oz, sx, sy, sz, isTop] of subOffsets) {
        out.push({
          clusterAng: ang,
          baseRadius: ring,
          baseY,
          offsetX: ox,
          offsetY: oy,
          offsetZ: oz,
          sx,
          sy,
          sz,
          speed: spd,
          isTop,
        });
      }
    }
    return out;
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const { directorState, introSeq } = useWorldStore.getState();

    if (introSeq !== lastSeqRef.current) {
      lastSeqRef.current = introSeq;
      elapsedRef.current = 0;
    }

    const grp = groupRef.current;
    const mesh = meshRef.current;
    const mat = matRef.current;
    if (!grp || !mesh || !mat) return;

    if (directorState !== 'INTRO_CLOUDS') {
      grp.visible = false;
      return;
    }

    grp.visible = true;
    elapsedRef.current += dt;
    const t = THREE.MathUtils.clamp(elapsedRef.current / 3.6, 0, 1);
    const partEase = t * t * (3 - 2 * t);
    // Dissolve smoothly to 0 by t = 0.72 so camera never clips any puff on descent
    const fade = 1 - THREE.MathUtils.smoothstep(t, 0.32, 0.72);
    if (fade <= 0.01) {
      grp.visible = false;
      return;
    }

    mat.opacity = 0.92 * fade;

    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const rad = p.baseRadius + partEase * p.speed;
      const cx = 8 + Math.cos(p.clusterAng) * rad + p.offsetX;
      const cz = 14 + Math.sin(p.clusterAng) * rad * 0.78 + p.offsetZ;
      const cy = p.baseY + p.offsetY + partEase * 4.5;
      const scaleFade = 0.65 + fade * 0.35;

      dummy.position.set(cx, cy, cz);
      dummy.scale.set(p.sx * scaleFade, p.sy * scaleFade, p.sz * scaleFade);
      dummy.rotation.set(0, p.clusterAng * 0.5, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={groupRef} name="intro-fluffy-cloud-veil">
      <instancedMesh ref={meshRef} args={[undefined, undefined, puffs.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          ref={matRef}
          color="#FFFFFF"
          emissive="#DCEAF8"
          emissiveIntensity={0.32}
          transparent
          opacity={0.92}
          roughness={0.96}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
};
