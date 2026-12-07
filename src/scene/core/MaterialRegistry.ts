import * as THREE from 'three';

export type PbrMaterialName =
  | 'mumbai_asphalt_weathered'
  | 'colaba_sandstone_plaster'
  | 'marine_drive_basalt_seawall'
  | 'sidewalk_paver_stone'
  | 'terracotta_roof_tile'
  | 'painted_shopfront_wood';

export interface PbrMaterialOptions {
  roughness?: number;
  metalness?: number;
  colorTint?: string;
  normalScale?: number;
}

type PbrChannel = 'albedo' | 'normal' | 'roughness' | 'ao';

interface PbrDefaultSpec {
  metalness: number;
  normalScale: number;
  aoMapIntensity: number;
}

const PBR_DEFAULTS: Record<PbrMaterialName, PbrDefaultSpec> = {
  mumbai_asphalt_weathered: { metalness: 0.02, normalScale: 1.0, aoMapIntensity: 0.85 },
  colaba_sandstone_plaster: { metalness: 0.0, normalScale: 1.05, aoMapIntensity: 0.8 },
  marine_drive_basalt_seawall: { metalness: 0.03, normalScale: 1.25, aoMapIntensity: 0.9 },
  sidewalk_paver_stone: { metalness: 0.0, normalScale: 1.0, aoMapIntensity: 0.85 },
  terracotta_roof_tile: { metalness: 0.0, normalScale: 1.2, aoMapIntensity: 0.9 },
  painted_shopfront_wood: { metalness: 0.02, normalScale: 1.0, aoMapIntensity: 0.85 },
};

const materialCache = new Map<string, THREE.MeshStandardMaterial>();
const baseTextureCache = new Map<string, THREE.Texture>();
const repeatedTextureCache = new Map<string, THREE.Texture>();

let sharedLoader: THREE.TextureLoader | null = null;
let cachedWatertightWindowMat: THREE.MeshStandardMaterial | null = null;

function getTextureLoader(): THREE.TextureLoader | null {
  if (typeof window === 'undefined') return null;
  if (!sharedLoader) {
    sharedLoader = new THREE.TextureLoader();
  }
  return sharedLoader;
}

function configureTexture(tex: THREE.Texture, channel: PbrChannel, repeatX: number, repeatY: number): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = channel === 'albedo' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function getPbrTexture(
  name: PbrMaterialName,
  channel: PbrChannel,
  repeatX: number,
  repeatY: number
): THREE.Texture | null {
  const loader = getTextureLoader();
  if (!loader) return null;

  const repeatKey = `${name}:${channel}:${repeatX}:${repeatY}`;
  const existing = repeatedTextureCache.get(repeatKey);
  if (existing) return existing;

  const baseKey = `${name}:${channel}`;
  let baseTex = baseTextureCache.get(baseKey);
  if (!baseTex) {
    const url = `/textures/pbr/${name}_${channel}.webp`;
    baseTex = loader.load(url);
    configureTexture(baseTex, channel, 1, 1);
    baseTextureCache.set(baseKey, baseTex);
  }

  if (repeatX === 1 && repeatY === 1) {
    repeatedTextureCache.set(repeatKey, baseTex);
    return baseTex;
  }

  // Clone wrapper shares the underlying Image/Source while keeping independent repeat UVs
  const cloned = baseTex.clone();
  configureTexture(cloned, channel, repeatX, repeatY);
  repeatedTextureCache.set(repeatKey, cloned);
  return cloned;
}

/**
 * Returns a cached, shared MeshStandardMaterial backed by ArtCraft 512x512 seamless WebP PBR maps.
 * Safe to call inside useMemo; zero per-frame allocations when cached keys match.
 */
export function getPbrMaterial(
  name: PbrMaterialName,
  repeatX = 1,
  repeatY = 1,
  options?: PbrMaterialOptions
): THREE.MeshStandardMaterial {
  const defaults = PBR_DEFAULTS[name];
  const rx = Number.isFinite(repeatX) && repeatX > 0 ? repeatX : 1;
  const ry = Number.isFinite(repeatY) && repeatY > 0 ? repeatY : 1;
  const roughness = options?.roughness ?? 1.0;
  const metalness = options?.metalness ?? defaults.metalness;
  const colorTint = options?.colorTint ?? '#ffffff';
  const normalScaleVal = options?.normalScale ?? defaults.normalScale;

  const cacheKey = `${name}|r:${rx}x${ry}|rg:${roughness}|mt:${metalness}|tint:${colorTint}|ns:${normalScaleVal}`;
  const cached = materialCache.get(cacheKey);
  if (cached) return cached;

  const map = getPbrTexture(name, 'albedo', rx, ry);
  const normalMap = getPbrTexture(name, 'normal', rx, ry);
  const roughnessMap = getPbrTexture(name, 'roughness', rx, ry);
  const aoMap = getPbrTexture(name, 'ao', rx, ry);

  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorTint),
    map,
    normalMap,
    normalScale: new THREE.Vector2(normalScaleVal, normalScaleVal),
    roughnessMap,
    roughness,
    metalness,
    aoMap,
    aoMapIntensity: defaults.aoMapIntensity,
  });
  mat.name = cacheKey;

  materialCache.set(cacheKey, mat);
  return mat;
}

/**
 * Shared opaque reflective architectural glass material for watertight Mumbai storefronts & towers.
 */
export function getWatertightWindowMaterial(): THREE.MeshStandardMaterial {
  if (!cachedWatertightWindowMat) {
    cachedWatertightWindowMat = new THREE.MeshStandardMaterial({
      name: 'watertight-window-glass',
      color: new THREE.Color('#243647'),
      emissive: new THREE.Color('#13212E'),
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.42,
    });
  }
  return cachedWatertightWindowMat;
}

/**
 * Pre-allocated shared PBR & architectural trim materials (zero per-frame allocations).
 */
export const SHARED_MATS = {
  get watertightWindow(): THREE.MeshStandardMaterial {
    return getWatertightWindowMaterial();
  },
  concreteCurb: new THREE.MeshStandardMaterial({
    name: 'shared-concrete-curb',
    color: new THREE.Color('#C8BFA8'),
    roughness: 0.86,
    metalness: 0.0,
  }),
  darkTrim: new THREE.MeshStandardMaterial({
    name: 'shared-dark-trim',
    color: new THREE.Color('#1F2937'),
    roughness: 0.72,
    metalness: 0.12,
  }),
  heritageBrass: new THREE.MeshStandardMaterial({
    name: 'shared-heritage-brass',
    color: new THREE.Color('#C49A45'),
    roughness: 0.36,
    metalness: 0.72,
  }),
  roadMarkingWhite: new THREE.MeshStandardMaterial({
    name: 'shared-road-marking-white',
    color: new THREE.Color('#F1F5F9'),
    roughness: 0.78,
    metalness: 0.0,
  }),
  roadMarkingAmber: new THREE.MeshStandardMaterial({
    name: 'shared-road-marking-amber',
    color: new THREE.Color('#F59E0B'),
    roughness: 0.74,
    metalness: 0.0,
  }),
} as const;
