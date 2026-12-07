import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { VoxelModel } from '@/scene/core/VoxelModel';
import { ArabianSeaShader } from '@/scene/effects/ArabianSeaShader';
import { getMasterCorridorCurve } from '@/scene/core/Splines';
import { TIER_Y } from '@/data/worldLayout';

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(a, b, ux),
    THREE.MathUtils.lerp(c, d, ux),
    uz
  );
}

function fbm2D(x: number, z: number): number {
  return (
    valueNoise2D(x, z) * 0.62 +
    valueNoise2D(x * 2.1, z * 2.1) * 0.28 +
    valueNoise2D(x * 4.3, z * 4.3) * 0.1
  );
}

/**
 * Exact 3-tier elevation height sampler (shared by 3rd-Person articulated player & chamfered terrain):
 *  - Tier 1 Igatpuri Plateau: y = +14.0m (x <= -32)
 *  - Kasara Ghat Smooth Contoured Descent: y = +14.0 -> +3.0m (-32 < x < +6)
 *  - Tier 2 Andheri MIDC Campus: y = +3.0m (+6 <= x <= +34)
 *  - Smooth MIDC-to-Mumbai Overpass Ramp: y = +3.0 -> +0.5m (+34 < x < +47)
 *  - Tier 3 Mumbai Coastal Grid: y = +0.5m (+47 <= x <= +82.5)
 */
export function sampleTerrainHeight(x: number, z: number): number {
  let base: number = TIER_Y.MUMBAI;

  if (x <= -32) {
    base = TIER_Y.IGATPURI;
    if (z < -16) {
      const ridge = Math.sin(x * 0.08) * 2.2 + Math.cos(z * 0.11) * 1.6;
      base += Math.max(0, (-16 - z) * 0.34 + ridge);
    }
    if (x < -68) {
      base += Math.max(0, (-68 - x) * 0.28);
    }
  } else if (x < 6) {
    const t = (x - -32) / 38;
    const smooth = t * t * (3 - 2 * t);
    base = THREE.MathUtils.lerp(TIER_Y.IGATPURI, TIER_Y.MIDC, smooth);
    if (z < -13) {
      const ridge = Math.sin(x * 0.09) * 2.0;
      base += Math.max(0, (-13 - z) * 0.30 + ridge) * (1 - t * 0.45);
    }
  } else if (x <= 34) {
    base = TIER_Y.MIDC;
    if (z < -18) {
      base += Math.max(0, (-18 - z) * 0.16 + Math.sin(x * 0.12) * 1.1);
    }
  } else if (x < 47) {
    const t = (x - 34) / 13;
    const smooth = t * t * (3 - 2 * t);
    base = THREE.MathUtils.lerp(TIER_Y.MIDC, TIER_Y.MUMBAI, smooth);
  } else if (x <= 82.5) {
    base = TIER_Y.MUMBAI;
  } else {
    base = -0.8;
  }

  // Soft 0.5m stylized contour steps outside flat campuses (never jagged raw cubes!)
  const isFlatCampus =
    (x >= -64 && x <= -31 && z >= -14 && z <= 14) ||
    (x >= 6 && x <= 35 && z >= -15 && z <= 19) ||
    (x >= 46 && x <= 82.5 && z >= -26 && z <= 26);

  if (!isFlatCampus && base > 0) {
    base = Math.round(base * 2) / 2;
  }
  return base;
}

/**
 * Creates a chamfered/beveled horizontal slab geometry (rounded octagonal profile with soft 45-deg beveled top edge)
 * so terrain terraces feel crafted like Tunic / Lonely Mountains instead of sharp un-beveled cubes.
 */
function createBeveledSlabGeometry(width: number, height: number, bevel: number): THREE.BufferGeometry {
  const hw = width / 2 - bevel;
  const c = bevel * 0.72;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + c, -hw);
  shape.lineTo(hw - c, -hw);
  shape.lineTo(hw, -hw + c);
  shape.lineTo(hw, hw - c);
  shape.lineTo(hw - c, hw);
  shape.lineTo(-hw + c, hw);
  shape.lineTo(-hw, hw - c);
  shape.lineTo(-hw, -hw + c);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.1, height - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    const cy = (geo.boundingBox.max.y + geo.boundingBox.min.y) / 2;
    geo.translate(0, -cy, 0);
  }
  return geo;
}

/**
 * Painted-pixel subtle turf/soil/stone micro-grain texture (NearestFilter enforced).
 */
function createMicroGrainTexture(lightHex: string, midHex: string, darkHex: string): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = midHex;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const h = (x * 17 + y * 31) % 11;
      if (h < 2) {
        ctx.fillStyle = lightHex;
        ctx.fillRect(x, y, 4, 4);
      } else if (h > 8) {
        ctx.fillStyle = darkHex;
        ctx.fillRect(x, y, 4, 4);
      }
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
 * Smooth Chamfered Terraced Terrain + Mossy Basalt Cliff Boulders (3 InstancedMesh draw calls).
 */
const ChamferedTerracedTerrain: React.FC = () => {
  const cliffRef = useRef<THREE.InstancedMesh | null>(null);
  const topRef = useRef<THREE.InstancedMesh | null>(null);
  const rockRef = useRef<THREE.InstancedMesh | null>(null);

  const slabGeo = useMemo(() => createBeveledSlabGeometry(3.38, 0.44, 0.14), []);
  const cliffGeo = useMemo(() => createBeveledSlabGeometry(3.34, 1.0, 0.12), []);
  const turfTex = useMemo(() => createMicroGrainTexture('#F6FFF0', '#EAEFE6', '#D2DED0'), []);
  const cliffTex = useMemo(() => createMicroGrainTexture('#F5F2EB', '#E4DFD5', '#C7C1B5'), []);

  const { cells, rocks } = useMemo(() => {
    const curve = getMasterCorridorCurve();
    const curvePts = curve.getSpacedPoints(160);
    const list: Array<{
      x: number;
      z: number;
      h: number;
      isMidc: boolean;
      isMumbai: boolean;
      isRoadBed: boolean;
      isShoulder: boolean;
      isRock: boolean;
      shade: number;
    }> = [];
    const rockList: Array<{ x: number; y: number; z: number; s: number; rot: number }> = [];

    const step = 3.2;
    for (let x = -112; x <= 81; x += step) {
      for (let z = -92; z <= 50; z += step) {
        let h = Math.max(0.5, sampleTerrainHeight(x, z));
        const isMidc = x >= 6 && x <= 35 && z >= -16 && z <= 20;
        const isMumbai = x >= 46 && x <= 81.5 && z >= -26 && z <= 26;

        // Carve natural recessed gorge around Sahyadri Waterfall (-14.5, -19.5) and southern winding river valley
        const creekCenterX = -14.2 + Math.max(0, z + 15) * 0.065;
        const inWaterfallBasin = Math.abs(x - -14.5) < 5.5 && z >= -22.5 && z <= -12.0;
        const inSouthRiverGorge = z > -12.0 && z <= 36.0 && Math.abs(x - creekCenterX) < 3.4;
        if (inWaterfallBasin) {
          h = Math.min(h, 3.05);
        } else if (inSouthRiverGorge) {
          h = Math.min(h, Math.max(1.8, 3.05 - Math.max(0, z - 6) * 0.045));
        } else if (x < 6 && z >= 12) {
          // Sculpted SW valley terrace contours replacing flat checkerboard voids
          h = Math.max(2.5, h + Math.sin(x * 0.14) * 1.1 + Math.max(0, z - 16) * 0.12);
        }

        // Carve roadbed cleanly BELOW the unified master corridor ribbon
        let minDistSq = Infinity;
        let roadY = h;
        for (let k = 0; k < curvePts.length; k++) {
          const pt = curvePts[k];
          const dx = x - pt.x;
          const dz = z - pt.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < minDistSq) {
            minDistSq = d2;
            roadY = pt.y;
          }
        }
        const isConnectorStrip = x >= 31 && x <= 48 && Math.abs(z - 2.4) < 6.4;
        const isRoadBed = minDistSq < 34 || isConnectorStrip;
        const isShoulder = !isRoadBed && minDistSq < 54;
        if (isRoadBed && !isMidc && !isMumbai) {
          h = Math.max(0.5, roadY - 0.78);
        } else if (isShoulder && !isMidc && !isMumbai) {
          h = Math.max(0.5, THREE.MathUtils.lerp(h, roadY - 0.45, 0.5));
        }

        const isRock = !isMidc && !isMumbai && !isRoadBed && h >= 18;
        const shade = fbm2D(x * 0.085, z * 0.085);
        list.push({ x, z, h, isMidc, isMumbai, isRoadBed, isShoulder, isRock, shade });

        // Scatter stepped basalt boulders along vertical slope cuts
        if (!isMidc && !isMumbai && !isRoadBed && x > -46 && x < 10 && z > -26 && z < 24 && fbm2D(x * 0.31, z * 0.31) > 0.67) {
          rockList.push({
            x: x + Math.sin(z) * 0.9,
            y: h + 0.18,
            z: z + Math.cos(x) * 0.9,
            s: 0.55 + shade * 0.65,
            rot: (Math.floor(shade * 4) * Math.PI) / 4,
          });
        }
      }
    }
    return { cells: list, rocks: rockList };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const cMeadowDeep = new THREE.Color('#4B7B2B');
    const cMeadowMid = new THREE.Color('#5C8D32');
    const cMeadowWarm = new THREE.Color('#749C3E');
    const cShoulderEarth = new THREE.Color('#7B715C');
    const cRockTop = new THREE.Color('#7C7462');
    const cMidcAsphalt = new THREE.Color('#3B424A');
    const cMumbaiPave = new THREE.Color('#E3D8BE');

    const cCliffEarth = new THREE.Color('#6E573D');
    const cCliffBasalt = new THREE.Color('#565855');
    const cCliffGreen = new THREE.Color('#3B6D1D');
    const cCurb = new THREE.Color('#9CA3AF');
    const cBlend = new THREE.Color();

    cells.forEach((c, i) => {
      const bodyH = Math.max(0.42, c.h - 0.32);
      if (cliffRef.current) {
        dummy.position.set(c.x, bodyH / 2, c.z);
        dummy.scale.set(1, bodyH, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        cliffRef.current.setMatrixAt(i, dummy.matrix);

        const cliffCol =
          c.isMidc || c.isMumbai
            ? cCurb
            : c.h > 15
              ? cCliffBasalt
              : c.h > 5
                ? cCliffEarth
                : cCliffGreen;
        cliffRef.current.setColorAt(i, cliffCol);
      }

      if (topRef.current) {
        dummy.position.set(c.x, c.h - 0.16, c.z);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        topRef.current.setMatrixAt(i, dummy.matrix);

        let topCol: THREE.Color;
        if (c.isMidc || c.isRoadBed) {
          topCol = cMidcAsphalt;
        } else if (c.isMumbai) {
          topCol = cMumbaiPave;
        } else if (c.isShoulder) {
          topCol = cShoulderEarth;
        } else if (c.isRock) {
          topCol = cRockTop;
        } else {
          if (c.shade < 0.45) {
            cBlend.copy(cMeadowDeep).lerp(cMeadowMid, c.shade / 0.45);
          } else {
            cBlend.copy(cMeadowMid).lerp(cMeadowWarm, (c.shade - 0.45) / 0.55);
          }
          topCol = cBlend;
        }
        topRef.current.setColorAt(i, topCol);
      }
    });

    if (cliffRef.current) {
      cliffRef.current.instanceMatrix.needsUpdate = true;
      if (cliffRef.current.instanceColor) cliffRef.current.instanceColor.needsUpdate = true;
    }
    if (topRef.current) {
      topRef.current.instanceMatrix.needsUpdate = true;
      if (topRef.current.instanceColor) topRef.current.instanceColor.needsUpdate = true;
    }

    if (rockRef.current) {
      const rCols = [new THREE.Color('#595B57'), new THREE.Color('#6C6B63'), new THREE.Color('#4B5546')];
      rocks.forEach((r, i) => {
        dummy.position.set(r.x, r.y, r.z);
        dummy.scale.set(r.s * 1.25, r.s * 0.72, r.s);
        dummy.rotation.set(0.1, r.rot, 0.08);
        dummy.updateMatrix();
        rockRef.current!.setMatrixAt(i, dummy.matrix);
        rockRef.current!.setColorAt(i, rCols[i % rCols.length]);
      });
      rockRef.current.instanceMatrix.needsUpdate = true;
      if (rockRef.current.instanceColor) rockRef.current.instanceColor.needsUpdate = true;
    }
  }, [cells, rocks]);

  return (
    <group name="chamfered-stepped-voxel-terrain">
      <instancedMesh ref={cliffRef} args={[cliffGeo, undefined, cells.length]} castShadow receiveShadow>
        <meshStandardMaterial map={cliffTex} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={topRef} args={[slabGeo, undefined, cells.length]} receiveShadow>
        <meshStandardMaterial map={turfTex} roughness={0.86} />
      </instancedMesh>
      {rocks.length > 0 && (
        <instancedMesh ref={rockRef} args={[undefined, undefined, rocks.length]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.75, 0]} />
          <meshStandardMaterial roughness={0.88} />
        </instancedMesh>
      )}
    </group>
  );
};

/**
 * Unified 3-Tier Stepped Voxel Forest Canopies (4 instanced draw calls matching Froxel voxel style).
 * Replaces smooth low-poly cones with stepped rectangular voxel crowns & trunks.
 */
const DenseVoxelForest: React.FC = () => {
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);
  const crownLowRef = useRef<THREE.InstancedMesh | null>(null);
  const crownMidRef = useRef<THREE.InstancedMesh | null>(null);
  const crownTopRef = useRef<THREE.InstancedMesh | null>(null);

  const trees = useMemo(() => {
    const spots: Array<{ x: number; y: number; z: number; s: number; cIdx: number; rot: number }> = [];
    let seed = 4207;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const tryAdd = (x: number, z: number, scaleMin: number, scaleMax: number) => {
      if (x >= 4 && x <= 44 && z >= -16 && z <= 22) return; // MIDC, AST-53 & Connector approach
      if (x >= 42 && z >= -28 && z <= 28) return; // Mumbai B2B + B2C + Apollo Bunder + Marine Drive districts
      if (x > 68) return; // Arabian Sea
      if (x >= -64 && x <= -25 && z >= -12 && z <= 10) return; // Igatpuri Farm, Pre-Cool & QR-04 Gate
      if (x >= -36 && x <= 8 && Math.abs(z - -2.0) < 7.4) return; // Highway corridor
      if (x >= -21 && x <= -8 && z >= -26 && z <= 34) return; // Waterfall gorge & extended southern creek
      if (x >= 2 && x <= 64 && z <= -18 && z >= -48) return; // Keep MIDC industrial & Metro backdrop clear

      const y = sampleTerrainHeight(x, z);
      if (y < 0.4) return;
      spots.push({
        x,
        y,
        z,
        s: scaleMin + rand() * (scaleMax - scaleMin),
        cIdx: Math.floor(rand() * 3),
        rot: (Math.floor(rand() * 8) * Math.PI) / 4,
      });
    };

    for (let i = 0; i < 230; i++) {
      const x = -74 + rand() * 114;
      const z = 11 + rand() * 34;
      tryAdd(x, z, 0.85, 1.48);
    }

    for (let i = 0; i < 220; i++) {
      const x = -102 + rand() * 116;
      const z = -54 + rand() * 40;
      tryAdd(x, z, 0.85, 1.55);
    }

    for (let i = 0; i < 70; i++) {
      const x = -40 + rand() * 44;
      const z = 5.5 + rand() * 8.5;
      tryAdd(x, z, 0.72, 1.22);
    }

    return spots;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const lowCols = [new THREE.Color('#255818'), new THREE.Color('#346C1B'), new THREE.Color('#2E6419')];
    const midCols = [new THREE.Color('#3D7D1E'), new THREE.Color('#4C9112'), new THREE.Color('#448520')];
    const topCols = [new THREE.Color('#5A9E24'), new THREE.Color('#6FAE2D'), new THREE.Color('#7EBA38')];

    trees.forEach((t, i) => {
      if (trunkRef.current) {
        dummy.position.set(t.x, t.y + 0.8 * t.s, t.z);
        dummy.scale.set(0.46 * t.s, 1.6 * t.s, 0.46 * t.s);
        dummy.rotation.set(0, t.rot, 0);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (crownLowRef.current) {
        dummy.position.set(t.x, t.y + 1.85 * t.s, t.z);
        dummy.scale.set(2.15 * t.s, 0.88 * t.s, 2.15 * t.s);
        dummy.rotation.set(0, t.rot, 0);
        dummy.updateMatrix();
        crownLowRef.current.setMatrixAt(i, dummy.matrix);
        crownLowRef.current.setColorAt(i, lowCols[t.cIdx]);
      }
      if (crownMidRef.current) {
        dummy.position.set(t.x, t.y + 2.62 * t.s, t.z);
        dummy.scale.set(1.56 * t.s, 0.78 * t.s, 1.56 * t.s);
        dummy.rotation.set(0, t.rot, 0);
        dummy.updateMatrix();
        crownMidRef.current.setMatrixAt(i, dummy.matrix);
        crownMidRef.current.setColorAt(i, midCols[t.cIdx]);
      }
      if (crownTopRef.current) {
        dummy.position.set(t.x, t.y + 3.25 * t.s, t.z);
        dummy.scale.set(0.95 * t.s, 0.58 * t.s, 0.95 * t.s);
        dummy.rotation.set(0, t.rot, 0);
        dummy.updateMatrix();
        crownTopRef.current.setMatrixAt(i, dummy.matrix);
        crownTopRef.current.setColorAt(i, topCols[t.cIdx]);
      }
    });

    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownLowRef.current) {
      crownLowRef.current.instanceMatrix.needsUpdate = true;
      if (crownLowRef.current.instanceColor) crownLowRef.current.instanceColor.needsUpdate = true;
    }
    if (crownMidRef.current) {
      crownMidRef.current.instanceMatrix.needsUpdate = true;
      if (crownMidRef.current.instanceColor) crownMidRef.current.instanceColor.needsUpdate = true;
    }
    if (crownTopRef.current) {
      crownTopRef.current.instanceMatrix.needsUpdate = true;
      if (crownTopRef.current.instanceColor) crownTopRef.current.instanceColor.needsUpdate = true;
    }
  }, [trees]);

  return (
    <group name="dense-voxel-forest">
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#5E4026" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={crownLowRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={crownMidRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.84} />
      </instancedMesh>
      <instancedMesh ref={crownTopRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
    </group>
  );
};

export const ContinuousTerrain: React.FC = () => {
  return (
    <group name="crisp-chamfered-voxel-world">
      {/* Grounded deep bedrock safety apron beneath terraces so zero sky leaks */}
      <mesh position={[-15, -0.42, -8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[280, 220]} />
        <meshStandardMaterial color="#37691B" roughness={0.95} />
      </mesh>

      <ChamferedTerracedTerrain />
      <DenseVoxelForest />
      <ArabianSeaShader />

      {/* Sculpted Froxel Sahyadri Peaks (AST-54) & Terraces (AST-39) */}
      <VoxelModel assetId="AST-54" position={[-74, 15.0, -24]} rotation={[0, 0.25, 0]} scale={1.15} />
      <VoxelModel assetId="AST-54" position={[-44, 16.0, -28]} rotation={[0, -0.35, 0]} scale={1.18} />
      <VoxelModel assetId="AST-54" position={[-10, 12.0, -34]} rotation={[0, 0.15, 0]} scale={1.12} />
      <VoxelModel assetId="AST-39" position={[-62, 14.0, -14]} rotation={[0, 0.2, 0]} scale={1.08} />
      <VoxelModel assetId="AST-39" position={[-28, 11.2, -18]} rotation={[0, -0.22, 0]} scale={1.05} />

      {/* Hero Froxel Forest Clumps (AST-59), Flowering Hedges (AST-60) & Trees (AST-46) */}
      {[
        [-58, 14.0, 11, 1.1],
        [-39, 14.0, 12, 1.15],
        [-22, 9.5, 11, 1.15],
        [-10, 5.5, 12, 1.15],
        [2, 3.0, 13, 1.1],
        [-29, 12.0, -13, 1.05],
        [-8, 6.0, -15, 1.1],
      ].map(([x, y, z, s], i) => (
        <VoxelModel key={`clump-${i}`} assetId="AST-59" position={[x, y, z]} rotation={[0, i * 1.1, 0]} scale={s} />
      ))}

      {[
        [10, 3.0, -11.5, 1.15],
        [22, 3.0, -11.5, 1.15],
        [33, 3.0, -11.5, 1.15],
        [12, 3.0, 14.5, 1.15],
        [26, 3.0, 14.5, 1.15],
      ].map(([x, y, z, s], i) => (
        <VoxelModel key={`hedge-${i}`} assetId="AST-60" position={[x, y, z]} rotation={[0, i * 0.6, 0]} scale={s} />
      ))}

      <VoxelModel assetId="AST-46" position={[-58, 14.0, -12]} scale={1.05} />
      <VoxelModel assetId="AST-46" position={[-30, 13.5, -10]} rotation={[0, 1.2, 0]} scale={1.0} />
      <VoxelModel assetId="AST-46" position={[-12, 6.5, 8]} rotation={[0, 2.4, 0]} scale={1.05} />
    </group>
  );
};
