import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldStore } from '@/stores/useWorldStore';

interface CloudPuffSeed {
  ox: number;
  oy: number;
  oz: number;
  sx: number;
  sy: number;
  sz: number;
  dirX: number;
  dirZ: number;
  speed: number;
}

/**
 * Volumetric Painted-Voxel Intro Cloud Veil:
 * Renders 28 layered voxel cloud clusters around y = 44..64 that radially part & dissolve
 * during the 3.6s INTRO_CLOUDS descent, then disables itself cleanly (0 draw cost).
 * Strictly zero setState and zero per-frame allocations inside useFrame.
 */
export const IntroCloudVeil: React.FC = () => {
  const groupRef = useRef<THREE.Group | null>(null);
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const matRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const elapsedRef = useRef(0);
  const lastSeqRef = useRef(0);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const puffs = useMemo<CloudPuffSeed[]>(() => {
    const out: CloudPuffSeed[] = [];
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + (i % 3) * 0.25;
      // Leave an open central valley window so the terraced landscape is visible peeking through the parting clouds
      const ring = 12.5 + (i % 4) * 5.8;
      out.push({
        ox: 8 + Math.cos(ang) * ring,
        oy: 42 + (i % 5) * 3.0,
        oz: 16 + Math.sin(ang) * ring * 0.82,
        sx: 8.0 + (i % 4) * 2.4,
        sy: 2.6 + (i % 3) * 0.9,
        sz: 6.6 + ((i * 3) % 4) * 2.0,
        dirX: Math.cos(ang),
        dirZ: Math.sin(ang),
        speed: 14 + (i % 5) * 3.2,
      });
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
    const fade = 1 - THREE.MathUtils.smoothstep(t, 0.45, 1.0);

    mat.opacity = 0.88 * fade;

    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const push = partEase * p.speed;
      dummy.position.set(p.ox + p.dirX * push, p.oy + partEase * 3.5, p.oz + p.dirZ * push);
      const shrink = THREE.MathUtils.lerp(1.0, 0.45, fade < 0.2 ? 1 - fade * 5 : 0);
      dummy.scale.set(p.sx * shrink, p.sy * shrink, p.sz * shrink);
      dummy.rotation.set(0, partEase * 0.12 * (i % 2 === 0 ? 1 : -1), 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={groupRef} name="intro-cloud-veil">
      <instancedMesh ref={meshRef} args={[undefined, undefined, puffs.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          ref={matRef}
          color="#F8FBFF"
          emissive="#E2EFFA"
          emissiveIntensity={0.28}
          transparent
          opacity={0.88}
          roughness={0.95}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
};
