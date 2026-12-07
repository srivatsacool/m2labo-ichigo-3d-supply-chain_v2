import React, { useMemo, useState } from 'react';
import { useLoader, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ASSET_CATALOG, type AssetId } from '@/data/assetCatalog';

function configureMeshoptLoader(loader: GLTFLoader) {
  loader.setMeshoptDecoder(MeshoptDecoder);
}

/**
 * Preload a batch of GLTF voxel assets into R3F loader cache so scene transitions stay hitch-free.
 */
export function preloadAssets(ids: AssetId[]) {
  for (const id of ids) {
    const spec = ASSET_CATALOG[id];
    if (spec) {
      useLoader.preload(GLTFLoader, spec.file, configureMeshoptLoader);
    }
  }
}

/**
 * Enforces the Painted-Pixel Voxel Standard:
 * - THREE.NearestFilter on all textures (zero blurry bilinear smoothing)
 * - Crisp shadow casting/receiving
 */
function normalizeVoxelScene(source: THREE.Object3D, voxelScale: number, castShadow: boolean, receiveShadow: boolean) {
  const clone = source.clone(true);

  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) {
          std.map.magFilter = THREE.NearestFilter;
          std.map.minFilter = THREE.NearestFilter;
          std.map.generateMipmaps = false;
          std.map.needsUpdate = true;
        }
        if (typeof std.roughness === 'number' && std.roughness < 0.45) {
          std.roughness = 0.72;
        }
        if (typeof std.metalness === 'number' && std.metalness > 0.3) {
          std.metalness = 0.15;
        }
      }
    }
  });

  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const center = new THREE.Vector3();
  box.getCenter(center);

  const wrapper = new THREE.Group();
  clone.position.set(-center.x, -box.min.y, -center.z);
  wrapper.add(clone);
  wrapper.scale.setScalar(voxelScale);

  return wrapper;
}

export interface VoxelModelProps {
  assetId: AssetId;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
  cursorPointer?: boolean;
  opacity?: number;
}

export const VoxelModel: React.FC<VoxelModelProps> = ({
  assetId,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  castShadow = true,
  receiveShadow = true,
  onClick,
  cursorPointer = false,
  opacity,
}) => {
  const spec = ASSET_CATALOG[assetId];
  const gltf = useLoader(GLTFLoader, spec.file, configureMeshoptLoader);
  const [hovered, setHovered] = useState(false);

  const normalized = useMemo(() => {
    const group = normalizeVoxelScene(gltf.scene, spec.voxelScale, castShadow, receiveShadow);
    if (opacity !== undefined && opacity < 1) {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mesh.material = mats.map((m) => {
            const cloned = m.clone();
            cloned.transparent = true;
            cloned.opacity = opacity;
            return cloned;
          });
          if (!Array.isArray(mesh.material) || mesh.material.length === 1) {
            mesh.material = (mesh.material as THREE.Material[])[0];
          }
        }
      });
    }
    return group;
  }, [gltf.scene, spec.voxelScale, castShadow, receiveShadow, opacity]);

  const hoverScale = hovered && cursorPointer ? scale * 1.03 : scale;

  return (
    <group
      position={position}
      rotation={rotation}
      scale={hoverScale}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick(e);
            }
          : undefined
      }
      onPointerOver={
        cursorPointer
          ? (e) => {
              e.stopPropagation();
              setHovered(true);
              document.body.style.cursor = 'pointer';
            }
          : undefined
      }
      onPointerOut={
        cursorPointer
          ? () => {
              setHovered(false);
              document.body.style.cursor = 'auto';
            }
          : undefined
      }
    >
      <primitive object={normalized} />
    </group>
  );
};
