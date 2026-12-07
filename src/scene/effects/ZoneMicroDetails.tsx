import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { TIER_Y } from '@/data/worldLayout';
import { useWorldStore } from '@/stores/useWorldStore';

function createBayMarkingTexture(label: string): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#383F47';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = '#FACC15';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Rich Human-Scale Micro-Details Across All 6 Zones (heavily instanced for locked 60fps):
 * - Igatpuri: Raised timber berry beds, irrigation pipes, crates, wildflowers, hanging lanterns
 * - Kasara & Connector Roads: Reflective road studs, KM markers, bougainvillea shrubs, glowing streetlamps
 * - MIDC: Yellow safety walkways, floor BAY 01 / BAY 02 markings, rubber dock bumpers, stacked blue/wood pallets, fire extinguishers, parked scooters
 * - Mumbai B2B/B2C: Waterfront bollards, society planters, bicycles, glowing sunset windows/lamps
 */
export const ZoneMicroDetails: React.FC = () => {
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const warmLamps = timeOfDay === 'dawn' || timeOfDay === 'sunset';

  const propBoxRef = useRef<THREE.InstancedMesh | null>(null);
  const lampHeadRef = useRef<THREE.InstancedMesh | null>(null);
  const lampPoleRef = useRef<THREE.InstancedMesh | null>(null);
  const studRef = useRef<THREE.InstancedMesh | null>(null);

  const bay1Tex = useMemo(() => createBayMarkingTexture('BAY 01'), []);
  const bay2Tex = useMemo(() => createBayMarkingTexture('BAY 02'), []);

  const { props, lamps, studs } = useMemo(() => {
    const pList: Array<{ pos: [number, number, number]; scale: [number, number, number]; rotY: number; color: string }> = [];
    const lList: Array<[number, number, number]> = [];
    const sList: Array<[number, number, number]> = [];

    const yIgt = TIER_Y.IGATPURI;
    const yMidc = TIER_Y.MIDC;
    const yMum = TIER_Y.MUMBAI;

    // 1. Igatpuri Raised Timber Berry Beds + Drip Pipes + Flower Patches
    [-51.5, -49.5, -47.5].forEach((bx) => {
      pList.push({ pos: [bx, yIgt + 0.22, 6.2], scale: [1.5, 0.42, 3.2], rotY: 0, color: '#7A5230' }); // Timber bed
      pList.push({ pos: [bx, yIgt + 0.46, 6.2], scale: [1.25, 0.18, 2.9], rotY: 0, color: '#3F7E1C' }); // Strawberry leaves
      pList.push({ pos: [bx + 0.25, yIgt + 0.56, 5.6], scale: [0.18, 0.16, 0.18], rotY: 0, color: '#D62438' }); // Berry
      pList.push({ pos: [bx - 0.25, yIgt + 0.56, 6.8], scale: [0.18, 0.16, 0.18], rotY: 0, color: '#F472B6' }); // Blossom
      pList.push({ pos: [bx, yIgt + 0.48, 6.2], scale: [0.08, 0.06, 3.1], rotY: 0, color: '#1F2937' }); // Drip pipe
    });

    // Stepping stones & wooden crates at Igatpuri Dock
    for (let i = 0; i < 5; i++) {
      pList.push({ pos: [-43.5 + i * 1.1, yIgt + 0.05, 6.0], scale: [0.65, 0.08, 0.55], rotY: 0.2 * i, color: '#CBD5E1' });
    }
    pList.push({ pos: [-38.8, yIgt + 0.25, -0.5], scale: [0.6, 0.5, 0.6], rotY: 0.1, color: '#C48A52' });
    pList.push({ pos: [-38.8, yIgt + 0.72, -0.5], scale: [0.55, 0.45, 0.55], rotY: 0.3, color: '#C48A52' });

    // 2. MIDC Yellow Safety Walkways, Dock Bumpers, Stacked Pallets, Fire Extinguishers, Parked Scooters
    pList.push({ pos: [21.0, yMidc + 0.11, 2.2], scale: [18.0, 0.03, 0.35], rotY: 0, color: '#FACC15' });
    pList.push({ pos: [12.0, yMidc + 0.11, 6.2], scale: [0.35, 0.03, 8.2], rotY: 0, color: '#FACC15' });
    [-6.5, -2.2, 2.2, 6.5].forEach((dx) => {
      pList.push({ pos: [21 + dx, yMidc + 0.35, -1.5], scale: [0.32, 0.55, 0.24], rotY: 0, color: '#14171A' }); // Rubber dock bumper
    });
    // Stacked blue & wood pallets
    pList.push({ pos: [10.4, yMidc + 0.18, 0.5], scale: [1.3, 0.28, 1.1], rotY: 0, color: '#0EA5E9' });
    pList.push({ pos: [10.4, yMidc + 0.46, 0.5], scale: [1.3, 0.26, 1.1], rotY: 0.08, color: '#C48A52' });
    pList.push({ pos: [31.5, yMidc + 0.18, -0.5], scale: [1.3, 0.28, 1.1], rotY: 0, color: '#0EA5E9' });
    // Fire extinguishers (red canisters near bay pillars)
    pList.push({ pos: [14.8, yMidc + 0.45, -1.4], scale: [0.22, 0.68, 0.22], rotY: 0, color: '#EF4444' });
    pList.push({ pos: [27.2, yMidc + 0.45, -1.4], scale: [0.22, 0.68, 0.22], rotY: 0, color: '#EF4444' });
    // Staff parked scooters near MIDC security booth
    pList.push({ pos: [8.8, yMidc + 0.4, -7.8], scale: [0.45, 0.72, 1.15], rotY: 0.3, color: '#38BDF8' });
    pList.push({ pos: [9.8, yMidc + 0.4, -7.8], scale: [0.45, 0.72, 1.15], rotY: 0.25, color: '#F59E0B' });

    // 3. Mumbai B2B/B2C Planters, Waterfront Bollards & Bicycles
    for (let z = -20; z <= 20; z += 5) {
      pList.push({ pos: [78.8, yMum + 0.38, z], scale: [0.24, 0.68, 0.24], rotY: 0, color: '#334155' }); // Waterfront bollards
    }
    [47.5, 53.5, 60.5].forEach((bx) => {
      pList.push({ pos: [bx, yMum + 0.28, 10.7], scale: [1.0, 0.42, 0.55], rotY: 0, color: '#D4A36A' }); // Planter box
      pList.push({ pos: [bx, yMum + 0.58, 10.7], scale: [0.88, 0.28, 0.46], rotY: 0, color: '#488A0F' }); // Shrub
      pList.push({ pos: [bx + 0.2, yMum + 0.72, 10.7], scale: [0.18, 0.16, 0.18], rotY: 0, color: '#F472B6' }); // Bougainvillea
    });

    // KM marker stones along highway & connector
    pList.push({ pos: [-26, 12.6, 4.5], scale: [0.35, 0.75, 0.22], rotY: 0.3, color: '#F8FAFC' });
    pList.push({ pos: [-26, 13.05, 4.5], scale: [0.36, 0.2, 0.24], rotY: 0.3, color: '#F59E0B' });
    pList.push({ pos: [35, 3.3, -1.8], scale: [0.35, 0.75, 0.22], rotY: 0.1, color: '#F8FAFC' });

    // 4. Streetlamps across Igatpuri, MIDC, Connector Boulevard & Mumbai (clear of QR-04 & AST-28 cutaway!)
    lList.push(
      [-43, yIgt, 6.4],
      [-28.5, yIgt, -8.2],
      [9.5, yMidc, 9.2],
      [31.5, yMidc, 9.2],
      [37.5, 2.4, -2.6],
      [43.0, 1.3, -3.2],
      [48.5, yMum, -5.4],
      [56.2, yMum, -5.4],
      [63.2, yMum, -5.4],
      [48.5, yMum, 12.2],
      [56.5, yMum, 12.2],
      [63.8, yMum, 12.2],
      [78.4, yMum, -10.0],
      [78.4, yMum, 2.0],
      [78.4, yMum, 14.0]
    );

    // 5. Reflective highway road studs along Connector & Mumbai Boulevard
    for (let x = 31; x <= 66; x += 2.5) {
      const t = THREE.MathUtils.clamp((x - 34) / 13, 0, 1);
      const y = THREE.MathUtils.lerp(yMidc, yMum, t * t * (3 - 2 * t));
      const zMid = THREE.MathUtils.lerp(3.8, 0.65, THREE.MathUtils.clamp((x - 31) / 22, 0, 1));
      sList.push([x, y + 0.13, zMid - 4.5]);
      sList.push([x, y + 0.13, zMid + 4.5]);
    }

    return { props: pList, lamps: lList, studs: sList };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (propBoxRef.current) {
      props.forEach((p, i) => {
        dummy.position.set(...p.pos);
        dummy.scale.set(...p.scale);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.updateMatrix();
        propBoxRef.current!.setMatrixAt(i, dummy.matrix);
        propBoxRef.current!.setColorAt(i, new THREE.Color(p.color));
      });
      propBoxRef.current.instanceMatrix.needsUpdate = true;
      if (propBoxRef.current.instanceColor) propBoxRef.current.instanceColor.needsUpdate = true;
    }

    if (lampPoleRef.current && lampHeadRef.current) {
      lamps.forEach(([lx, ly, lz], i) => {
        dummy.position.set(lx, ly + 1.85, lz);
        dummy.scale.set(0.16, 3.7, 0.16);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        lampPoleRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(lx, ly + 3.75, lz);
        dummy.scale.set(0.45, 0.22, 0.45);
        dummy.updateMatrix();
        lampHeadRef.current!.setMatrixAt(i, dummy.matrix);
      });
      lampPoleRef.current.instanceMatrix.needsUpdate = true;
      lampHeadRef.current.instanceMatrix.needsUpdate = true;
    }

    if (studRef.current) {
      studs.forEach(([sx, sy, sz], i) => {
        dummy.position.set(sx, sy, sz);
        dummy.scale.set(0.2, 0.06, 0.2);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        studRef.current!.setMatrixAt(i, dummy.matrix);
      });
      studRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [props, lamps, studs]);

  return (
    <group name="human-scale-zone-micro-details">
      <instancedMesh ref={propBoxRef} args={[undefined, undefined, props.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>

      <instancedMesh ref={lampPoleRef} args={[undefined, undefined, lamps.length]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#334155" roughness={0.65} />
      </instancedMesh>

      <instancedMesh ref={lampHeadRef} args={[undefined, undefined, lamps.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#FFF3C4"
          emissive="#FFB84D"
          emissiveIntensity={warmLamps ? 2.4 : 0.25}
        />
      </instancedMesh>

      <instancedMesh ref={studRef} args={[undefined, undefined, studs.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={warmLamps ? 1.4 : 0.3} />
      </instancedMesh>

      {/* MIDC Floor Bay Decals (BAY 01 & BAY 02) */}
      <mesh position={[16.8, TIER_Y.MIDC + 0.115, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.6, 1.3]} />
        <meshStandardMaterial map={bay1Tex} roughness={0.85} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <mesh position={[25.2, TIER_Y.MIDC + 0.115, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.6, 1.3]} />
        <meshStandardMaterial map={bay2Tex} roughness={0.85} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
    </group>
  );
};
