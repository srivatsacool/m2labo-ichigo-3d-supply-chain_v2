import React, { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { VoxelModel } from '@/scene/core/VoxelModel';
import { TIER_Y } from '@/data/worldLayout';
import { useWorldStore, type TimeOfDay } from '@/stores/useWorldStore';

interface LightingPreset {
  zenith: string;
  midSky: string;
  horizon: string;
  fog: string;
  fogDensity: number;
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  envPreset: 'dawn' | 'sunset' | 'park' | 'city';
  envIntensity: number;
}

const LIGHTING_PRESETS: Record<TimeOfDay, LightingPreset> = {
  dawn: {
    zenith: '#5D7EC9',
    midSky: '#D9A7C7',
    horizon: '#FFD6B0',
    fog: '#F5D5C4',
    fogDensity: 0.0044,
    sunPos: [-64, 28, 36],
    sunColor: '#FFC99E',
    sunIntensity: 1.9,
    hemiSky: '#B2C4F2',
    hemiGround: '#596F44',
    hemiIntensity: 0.85,
    envPreset: 'dawn',
    envIntensity: 0.45,
  },
  morning: {
    zenith: '#5FB6F2',
    midSky: '#BAE2FC',
    horizon: '#FFF0C8',
    fog: '#F5EEDB',
    fogDensity: 0.0021,
    sunPos: [-68, 42, 46],
    sunColor: '#FFEBC2',
    sunIntensity: 2.85,
    hemiSky: '#9BD6FF',
    hemiGround: '#4E6E2A',
    hemiIntensity: 0.85,
    envPreset: 'sunset',
    envIntensity: 0.45,
  },
  midday: {
    zenith: '#38A2F0',
    midSky: '#A6DBFF',
    horizon: '#E6F5FF',
    fog: '#DFEFFB',
    fogDensity: 0.0028,
    sunPos: [10, 88, 22],
    sunColor: '#FFFFFF',
    sunIntensity: 2.75,
    hemiSky: '#A8DCFF',
    hemiGround: '#739344',
    hemiIntensity: 1.15,
    envPreset: 'park',
    envIntensity: 0.58,
  },
  sunset: {
    zenith: '#35457A',
    midSky: '#D97C6A',
    horizon: '#FFAE66',
    fog: '#F0AE82',
    fogDensity: 0.0042,
    sunPos: [76, 22, 24],
    sunColor: '#FF9E57',
    sunIntensity: 2.15,
    hemiSky: '#E69F8A',
    hemiGround: '#4A4E3B',
    hemiIntensity: 0.82,
    envPreset: 'sunset',
    envIntensity: 0.48,
  },
};

const SKY_VERTEX = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vWorldPosition;
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunDir;

  void main() {
    float h = normalize(vWorldPosition + vec3(0.0, 14.0, 0.0)).y;
    vec3 col = mix(uHorizon, uMid, smoothstep(-0.04, 0.24, h));
    col = mix(col, uZenith, smoothstep(0.24, 0.72, h));

    float sunDot = max(dot(normalize(vWorldPosition), normalize(uSunDir)), 0.0);
    col += uHorizon * pow(sunDot, 20.0) * 0.28;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const CLOUD_SEEDS: Array<{ pos: [number, number, number]; scale: number; speed: number }> = [
  { pos: [-62, 48, -28], scale: 1.2, speed: 0.42 },
  { pos: [-20, 50, -32], scale: 1.35, speed: 0.34 },
  { pos: [22, 48, -30], scale: 1.15, speed: 0.38 },
  { pos: [60, 52, -24], scale: 1.25, speed: 0.3 },
  { pos: [-38, 49, 22], scale: 0.95, speed: 0.36 },
  { pos: [40, 51, 24], scale: 1.0, speed: 0.33 },
];

/**
 * Soaring low-poly coastal birds circling above Mumbai Gateway of India (1 draw call).
 */
const CoastalBirds: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = 8;

  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const ang = t * (0.28 + (i % 3) * 0.05) + i * 0.85;
      const rad = 11 + (i % 4) * 3.5;
      const bx = 66 + Math.cos(ang) * rad;
      const bz = -6 + Math.sin(ang) * rad;
      const by = 14 + Math.sin(t * 2.2 + i) * 1.4;
      dummy.position.set(bx, by, bz);
      dummy.rotation.set(0, -ang, Math.sin(t * 7 + i) * 0.25);
      dummy.scale.set(0.75, 0.14, 0.28);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
    </instancedMesh>
  );
};

const ColdMistWisps: React.FC = () => {
  const mistRef = useRef<THREE.InstancedMesh | null>(null);
  const particles = useMemo(() => {
    const origins: [number, number, number][] = [
      [-29.5, TIER_Y.IGATPURI + 0.4, -2.5],
      [21.0, TIER_Y.MIDC + 0.4, 1.4],
      [7.6, TIER_Y.MIDC + 0.4, -1.0],
    ];
    const items: Array<{ ox: number; oy: number; oz: number; phase: number; speed: number; dx: number; dz: number }> = [];
    origins.forEach(([ox, oy, oz], oi) => {
      for (let i = 0; i < 10; i++) {
        items.push({
          ox,
          oy,
          oz,
          phase: i / 10 + oi * 0.25,
          speed: 0.26 + (i % 4) * 0.06,
          dx: ((i % 3) - 1) * 0.85,
          dz: ((i % 2) - 0.5) * 0.85,
        });
      }
    });
    return items;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const mesh = mistRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    particles.forEach((p, idx) => {
      const life = (t * p.speed + p.phase) % 1;
      const s = Math.sin(life * Math.PI) * 0.65;
      dummy.position.set(p.ox + p.dx * life, p.oy + life * 2.1, p.oz + p.dz * life);
      dummy.scale.set(s, s * 0.55, s);
      dummy.rotation.set(0, life * 1.4, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mistRef} args={[undefined, undefined, particles.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#CCF0FF" transparent opacity={0.34} roughness={1} depthWrite={false} />
    </instancedMesh>
  );
};

const SCRATCH_ZENITH = new THREE.Color();
const SCRATCH_MID = new THREE.Color();
const SCRATCH_HORIZON = new THREE.Color();
const SCRATCH_FOG = new THREE.Color();
const SCRATCH_SUN = new THREE.Color();
const SCRATCH_HEMI_SKY = new THREE.Color();
const SCRATCH_HEMI_GROUND = new THREE.Color();

const XRAY_PRESET: LightingPreset = {
  zenith: '#07111C',
  midSky: '#0C1D30',
  horizon: '#142C45',
  fog: '#0B1929',
  fogDensity: 0.0044,
  sunPos: [-35, 48, 25],
  sunColor: '#6EA8DC',
  sunIntensity: 0.82,
  hemiSky: '#3A6690',
  hemiGround: '#13212E',
  hemiIntensity: 0.5,
  envPreset: 'sunset',
  envIntensity: 0.25,
};

export const WorldLighting: React.FC = () => {
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const xrayFirewallMode = useWorldStore((s) => s.xrayFirewallMode);
  const directorState = useWorldStore((s) => s.directorState);
  const isXrayActive = xrayFirewallMode || directorState === 'REVERSE_FIREWALL_XRAY';

  const preset = isXrayActive ? XRAY_PRESET : LIGHTING_PRESETS[timeOfDay];
  const cloudRefs = useRef<Array<THREE.Group | null>>([]);
  const skyMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const fogRef = useRef<THREE.FogExp2 | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);

  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(preset.zenith) },
      uMid: { value: new THREE.Color(preset.midSky) },
      uHorizon: { value: new THREE.Color(preset.horizon) },
      uSunDir: { value: new THREE.Vector3(...preset.sunPos).normalize() },
    }),
    []
  );

  // Smoothly interpolate sky, fog, sun & hemisphere lights between Dawn/Morning/Sunset & Dark-Slate Thermal X-Ray
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const blend = 1 - Math.exp(-3.4 * dt);

    if (skyMatRef.current) {
      SCRATCH_ZENITH.set(preset.zenith);
      SCRATCH_MID.set(preset.midSky);
      SCRATCH_HORIZON.set(preset.horizon);
      skyMatRef.current.uniforms.uZenith.value.lerp(SCRATCH_ZENITH, blend);
      skyMatRef.current.uniforms.uMid.value.lerp(SCRATCH_MID, blend);
      skyMatRef.current.uniforms.uHorizon.value.lerp(SCRATCH_HORIZON, blend);
      skyMatRef.current.uniforms.uSunDir.value.set(...preset.sunPos).normalize();
    }
    if (fogRef.current) {
      SCRATCH_FOG.set(preset.fog);
      fogRef.current.color.lerp(SCRATCH_FOG, blend);
      fogRef.current.density = THREE.MathUtils.lerp(fogRef.current.density, preset.fogDensity, blend);
    }
    if (sunLightRef.current) {
      SCRATCH_SUN.set(preset.sunColor);
      sunLightRef.current.color.lerp(SCRATCH_SUN, blend);
      sunLightRef.current.intensity = THREE.MathUtils.lerp(sunLightRef.current.intensity, preset.sunIntensity, blend);
    }
    if (hemiLightRef.current) {
      SCRATCH_HEMI_SKY.set(preset.hemiSky);
      SCRATCH_HEMI_GROUND.set(preset.hemiGround);
      hemiLightRef.current.color.lerp(SCRATCH_HEMI_SKY, blend);
      hemiLightRef.current.groundColor.lerp(SCRATCH_HEMI_GROUND, blend);
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(hemiLightRef.current.intensity, preset.hemiIntensity, blend);
    }
    cloudRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      const seed = CLOUD_SEEDS[idx];
      grp.position.x += seed.speed * dt;
      if (grp.position.x > 96) grp.position.x = -96;
    });
  });

  const isWarmGlow = !isXrayActive && (timeOfDay === 'dawn' || timeOfDay === 'sunset');

  return (
    <group name="world-lighting-rig">
      <fogExp2 ref={fogRef} attach="fog" args={[preset.fog, preset.fogDensity]} />

      {/* Dynamic Time-of-Day Sky Dome */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[280, 24, 16]} />
        <shaderMaterial
          ref={skyMatRef}
          vertexShader={SKY_VERTEX}
          fragmentShader={SKY_FRAGMENT}
          uniforms={uniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Offline Procedural IBL Environment (zero external HDR fetches / zero Suspense stalls) */}
      <Suspense fallback={null}>
        <Environment resolution={64} frames={1} environmentIntensity={preset.envIntensity}>
          <Lightformer form="rect" intensity={1.6} color={preset.hemiSky} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[24, 24, 1]} />
          <Lightformer form="circle" intensity={2.4} color={preset.sunColor} position={preset.sunPos} scale={[10, 10, 1]} />
          <Lightformer form="rect" intensity={0.7} color={preset.hemiGround} position={[0, -8, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[24, 24, 1]} />
        </Environment>
      </Suspense>

      {/* Single Shadow-Casting Directional Sun (2048x2048 PCFSoft, tightly fitted to corridor) */}
      <directionalLight
        ref={sunLightRef}
        position={preset.sunPos}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-86}
        shadow-camera-right={98}
        shadow-camera-top={58}
        shadow-camera-bottom={-58}
        shadow-camera-near={12}
        shadow-camera-far={230}
        shadow-bias={-0.0003}
        shadow-normalBias={0.035}
      />

      <hemisphereLight ref={hemiLightRef} args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]} />
      <ambientLight intensity={isXrayActive ? 0.14 : isWarmGlow ? 0.28 : 0.2} color={preset.sunColor} />

      {/* Warm Evening/Dawn Architectural Glow on HiMedia Polyhouses & Mumbai Patisserie */}
      <pointLight
        position={[-55, TIER_Y.IGATPURI + 3.5, -2]}
        color="#FFE29A"
        intensity={isWarmGlow ? 8 : 0}
        distance={22}
        decay={2}
      />
      <pointLight
        position={[60, TIER_Y.MUMBAI + 4.0, -4]}
        color="#FFCA7A"
        intensity={isWarmGlow ? 9 : 0}
        distance={32}
        decay={2}
      />

      {/* Floating Golden Morning Sun-Motes / Pollen over Igatpuri Farm */}
      <Sparkles
        position={[-48, TIER_Y.IGATPURI + 4.5, -1]}
        scale={[26, 7, 18]}
        count={42}
        size={2.6}
        speed={0.35}
        color="#FFF2B2"
        opacity={0.65}
      />

      {/* Drifting Voxel Clouds (AST-45) */}
      {CLOUD_SEEDS.map((seed, idx) => (
        <group
          key={idx}
          ref={(el) => {
            cloudRefs.current[idx] = el;
          }}
          position={seed.pos}
        >
          <VoxelModel assetId="AST-45" scale={seed.scale} castShadow={false} receiveShadow={false} />
        </group>
      ))}

      <ColdMistWisps />
      <CoastalBirds />
    </group>
  );
};
