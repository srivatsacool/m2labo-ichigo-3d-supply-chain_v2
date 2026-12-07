import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldStore, type TimeOfDay } from '@/stores/useWorldStore';

const WATERFALL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WATERFALL_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uSunTint;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    // vUv.y = 1.0 at cliff crest lip, 0.0 at plunge pool base
    float flowSlow = noise(vec2(vUv.x * 9.0, vUv.y * 7.5 + uTime * 2.1));
    float flowFast = noise(vec2(vUv.x * 18.0 + 3.1, vUv.y * 14.0 + uTime * 3.8));
    float streaks = smoothstep(0.36, 0.84, flowSlow * 0.55 + flowFast * 0.45);

    vec3 deepCyan = vec3(0.08, 0.54, 0.72);
    vec3 brightTurq = vec3(0.34, 0.84, 0.94);
    vec3 foamWhite = vec3(0.95, 0.99, 1.0);

    vec3 water = mix(deepCyan, brightTurq, flowSlow);
    water = mix(water, foamWhite, streaks * 0.62);

    // Aerated whitewater crest at cliff lip + turbulent plunge splash foam at bottom
    float lipFoam = smoothstep(0.84, 0.99, vUv.y);
    float baseFoam = smoothstep(0.24, 0.0, vUv.y);
    float edgeFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

    water = mix(water, foamWhite, clamp(lipFoam * 0.8 + baseFoam * 0.9, 0.0, 1.0));
    water += uSunTint * (0.14 * streaks + 0.08);

    float alpha = mix(0.76, 0.96, max(streaks, max(lipFoam, baseFoam))) * edgeFade;
    gl_FragColor = vec4(water, alpha);
  }
`;

const POOL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const POOL_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uSunTint;

  void main() {
    vec2 c = vUv - vec2(0.5, 0.56);
    float dist = length(c) * 2.0;

    vec3 deepPool = vec3(0.07, 0.46, 0.64);
    vec3 shallowTurq = vec3(0.30, 0.82, 0.90);
    vec3 col = mix(shallowTurq, deepPool, smoothstep(0.1, 0.85, dist));

    // Concentric expanding white foam ripple rings from waterfall impact
    float wave = sin(dist * 24.0 - uTime * 3.8);
    float ring = smoothstep(0.62, 0.95, wave) * (1.0 - smoothstep(0.18, 0.95, dist));
    float centerFoam = 1.0 - smoothstep(0.06, 0.28, dist);
    col = mix(col, vec3(0.95, 0.99, 1.0), clamp(ring * 0.65 + centerFoam * 0.85, 0.0, 1.0));
    col += uSunTint * 0.1;

    float alpha = 1.0 - smoothstep(0.82, 1.0, dist);
    gl_FragColor = vec4(col, alpha * 0.94);
  }
`;

const CREEK_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uSunTint;

  void main() {
    float wave = sin(vUv.x * 16.0 + uTime * 2.6) * cos(vUv.y * 8.0 - uTime * 2.2);
    float streak = smoothstep(0.35, 0.9, 0.5 + 0.5 * wave);
    vec3 col = mix(vec3(0.14, 0.62, 0.78), vec3(0.55, 0.92, 0.98), streak * 0.6);
    col = mix(col, vec3(0.96, 0.99, 1.0), smoothstep(0.75, 0.98, streak) * 0.55);
    col += uSunTint * 0.08;
    float edge = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
    gl_FragColor = vec4(col, edge * 0.88);
  }
`;

const TOD_SUN_TINTS: Record<TimeOfDay, [number, number, number]> = {
  dawn: [0.95, 0.68, 0.74],
  morning: [1.0, 0.92, 0.72],
  midday: [0.85, 0.96, 1.0],
  sunset: [1.0, 0.60, 0.34],
};

const SCRATCH_TINT = new THREE.Color();

/**
 * Builds a gracefully curved waterfall chute ribbon curving smoothly over the cliff lip
 * and plunging into the sunken turquoise basin (ZERO flat vertical box pillars!).
 */
function buildCurvedWaterfallGeometry(width: number, height: number, forwardCurve: number): THREE.BufferGeometry {
  const segX = 12;
  const segY = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY; // 0 = base, 1 = top lip
    const inv = 1 - v;
    // Smooth parabolic waterfall arc forward over the basalt lip
    const zOffset = Math.pow(inv, 0.72) * forwardCurve;
    const y = v * height;
    const wCurve = width * (1.0 + inv * 0.16);
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = (u - 0.5) * wCurve;
      // Subtle fluted arch across width
      const bulge = Math.sin(u * Math.PI) * 0.25 * inv;
      positions.push(x, y, zOffset + bulge);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * (segX + 1) + ix;
      const b = a + 1;
      const c = a + segX + 1;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a smooth curved creek ribbon running from the plunge pool under the Kasara highway culvert.
 */
function buildCreekRibbonGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-14.5, 3.24, -15.2),
    new THREE.Vector3(-14.2, 3.22, -9.8),
    new THREE.Vector3(-13.8, 3.2, -4.4),
    new THREE.Vector3(-13.2, 3.16, 2.2),
    new THREE.Vector3(-12.4, 2.96, 10.5),
    new THREE.Vector3(-11.8, 2.52, 20.0),
    new THREE.Vector3(-11.2, 2.15, 31.5),
  ]);
  const segs = 68;
  const halfW = 1.95;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const rightX = -tan.z;
    const rightZ = tan.x;
    positions.push(pt.x - rightX * halfW, pt.y, pt.z - rightZ * halfW);
    positions.push(pt.x + rightX * halfW, pt.y, pt.z + rightZ * halfW);
    uvs.push(t * 4.0, 0, t * 4.0, 1);

    if (i < segs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Complete Sahyadri Monsoon Waterfall Redesign:
 * - Sculpted recessed basalt gorge with mossy overhangs & wet boulders
 * - Curved parabolic multi-layer water ribbon shader (lip crest + streaks + sun shimmer)
 * - Sunken turquoise plunge pool with concentric animated ripples
 * - Billowing instanced mist wisps rising from the basin
 * - Winding sparkling creek + wet stepping stones + arched stone culvert bridge beneath Kasara highway
 */
export const SahyadriWaterfall: React.FC = () => {
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const mainFallMat = useRef<THREE.ShaderMaterial | null>(null);
  const sideFallMat = useRef<THREE.ShaderMaterial | null>(null);
  const ledgeFallMat = useRef<THREE.ShaderMaterial | null>(null);
  const poolMat = useRef<THREE.ShaderMaterial | null>(null);
  const creekMat = useRef<THREE.ShaderMaterial | null>(null);
  const mistRef = useRef<THREE.InstancedMesh | null>(null);

  const mainGeo = useMemo(() => buildCurvedWaterfallGeometry(3.6, 10.8, 2.35), []);
  const sideGeo = useMemo(() => buildCurvedWaterfallGeometry(1.7, 7.6, 1.75), []);
  const ledgeGeo = useMemo(() => buildCurvedWaterfallGeometry(2.6, 5.4, 2.8), []);
  const creekGeo = useMemo(() => buildCreekRibbonGeometry(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const mainUniforms = useMemo(
    () => ({ uTime: { value: 0 }, uSunTint: { value: new THREE.Color(1, 0.92, 0.72) } }),
    []
  );
  const sideUniforms = useMemo(
    () => ({ uTime: { value: 1.7 }, uSunTint: { value: new THREE.Color(1, 0.92, 0.72) } }),
    []
  );
  const ledgeUniforms = useMemo(
    () => ({ uTime: { value: 0.85 }, uSunTint: { value: new THREE.Color(1, 0.92, 0.72) } }),
    []
  );
  const poolUniforms = useMemo(
    () => ({ uTime: { value: 0 }, uSunTint: { value: new THREE.Color(1, 0.92, 0.72) } }),
    []
  );
  const creekUniforms = useMemo(
    () => ({ uTime: { value: 0 }, uSunTint: { value: new THREE.Color(1, 0.92, 0.72) } }),
    []
  );

  const mistSeeds = useMemo(() => {
    const arr: Array<{ angle: number; radius: number; speed: number; phase: number; size: number }> = [];
    for (let i = 0; i < 40; i++) {
      arr.push({
        angle: (i / 40) * Math.PI * 2 + (i % 3) * 0.4,
        radius: 0.5 + (i % 5) * 0.65,
        speed: 0.28 + (i % 4) * 0.07,
        phase: (i * 0.11) % 1,
        size: 0.52 + (i % 3) * 0.28,
      });
    }
    return arr;
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const tint = TOD_SUN_TINTS[timeOfDay];
    SCRATCH_TINT.setRGB(tint[0], tint[1], tint[2]);

    for (const matRef of [mainFallMat, sideFallMat, ledgeFallMat, poolMat, creekMat]) {
      if (matRef.current) {
        matRef.current.uniforms.uTime.value += dt;
        matRef.current.uniforms.uSunTint.value.lerp(SCRATCH_TINT, dt * 3.0);
      }
    }

    if (mistRef.current) {
      mistSeeds.forEach((m, idx) => {
        const life = (t * m.speed + m.phase) % 1;
        const px = -14.5 + Math.cos(m.angle + life * 0.8) * (m.radius + life * 1.4);
        const pz = -16.2 + Math.sin(m.angle) * (m.radius * 0.8 + life * 1.1);
        const py = 3.45 + life * 3.2;
        const s = Math.sin(life * Math.PI) * m.size * (0.85 + life * 0.7);
        dummy.position.set(px, py, pz);
        dummy.scale.set(s * 1.2, s * 0.75, s);
        dummy.rotation.set(life * 0.8, m.angle, 0);
        dummy.updateMatrix();
        mistRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      mistRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  // Wet basalt rocks & stepping stones flanking gorge and creek
  const gorgeBoulders: Array<[number, number, number, number]> = [
    [-17.8, 3.6, -18.0, 1.3],
    [-11.2, 3.5, -17.8, 1.2],
    [-18.2, 7.8, -20.2, 1.4],
    [-10.8, 7.4, -20.1, 1.35],
    [-17.4, 13.6, -20.6, 1.1],
    [-11.6, 13.5, -20.6, 1.05],
    [-15.8, 3.35, -14.0, 0.75],
    [-12.4, 3.35, -14.2, 0.72],
    [-14.6, 3.26, -11.2, 0.42],
    [-13.4, 3.26, -8.4, 0.45],
    [-13.0, 3.26, 0.6, 0.48],
    [-12.1, 3.26, 4.2, 0.44],
    [-14.1, 3.15, 9.8, 0.72],
    [-10.4, 3.12, 11.4, 0.68],
    [-13.8, 2.75, 17.5, 0.78],
    [-9.8, 2.7, 21.0, 0.74],
    [-13.2, 2.35, 27.5, 0.82],
  ];

  return (
    <group name="sahyadri-monsoon-waterfall">
      {/* Recessed Carved Dark-Basalt Gorge & Wet Specular Cliff Tiers */}
      <group position={[-14.5, 3.0, -19.8]}>
        <mesh position={[0, 5.5, -1.6]} castShadow receiveShadow>
          <boxGeometry args={[9.4, 12.0, 2.8]} />
          <meshStandardMaterial color="#373F45" roughness={0.38} metalness={0.08} />
        </mesh>
        {/* Left & Right stepped basalt gorge walls */}
        <mesh position={[-4.2, 5.2, -0.2]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 11.4, 4.2]} />
          <meshStandardMaterial color="#454C4F" roughness={0.44} />
        </mesh>
        <mesh position={[4.2, 4.8, -0.2]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 10.6, 4.2]} />
          <meshStandardMaterial color="#454C4F" roughness={0.44} />
        </mesh>
        {/* Mossy green cliff-top overhangs */}
        <mesh position={[-3.4, 11.1, 0.3]} castShadow receiveShadow>
          <boxGeometry args={[3.6, 1.1, 3.4]} />
          <meshStandardMaterial color="#3F7E1C" roughness={0.85} />
        </mesh>
        <mesh position={[3.3, 10.5, 0.3]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 1.1, 3.4]} />
          <meshStandardMaterial color="#4E8E21" roughness={0.85} />
        </mesh>
        {/* Upper creek feeding notch */}
        <mesh position={[0, 11.0, -1.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.8, 3.4]} />
          <meshStandardMaterial color="#2CA6D6" roughness={0.22} />
        </mesh>
      </group>

      {/* Main Curved Flowing Waterfall Shader Ribbon */}
      <mesh geometry={mainGeo} position={[-14.5, 3.3, -19.4]}>
        <shaderMaterial
          ref={mainFallMat}
          vertexShader={WATERFALL_VERT}
          fragmentShader={WATERFALL_FRAG}
          uniforms={mainUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Secondary Tiered Cascade Beside Main Drop */}
      <mesh geometry={sideGeo} position={[-11.7, 3.3, -19.1]} rotation={[0, -0.18, 0]}>
        <shaderMaterial
          ref={sideFallMat}
          vertexShader={WATERFALL_VERT}
          fragmentShader={WATERFALL_FRAG}
          uniforms={sideUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Third Mid-Ledge Whitewater Cascade Split */}
      <mesh geometry={ledgeGeo} position={[-15.2, 3.3, -18.5]} rotation={[0, 0.14, 0]}>
        <shaderMaterial
          ref={ledgeFallMat}
          vertexShader={WATERFALL_VERT}
          fragmentShader={WATERFALL_FRAG}
          uniforms={ledgeUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Wet Basalt Cascade Ledges & Plunge Pool Foam Ring */}
      <mesh position={[-15.1, 8.2, -18.8]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.9, 1.4]} />
        <meshStandardMaterial color="#363F46" roughness={0.32} metalness={0.12} />
      </mesh>
      <mesh position={[-12.8, 6.4, -18.4]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.8, 1.3]} />
        <meshStandardMaterial color="#3B454C" roughness={0.34} metalness={0.1} />
      </mesh>
      <mesh position={[-14.2, 3.32, -17.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 3.2, 24]} />
        <meshBasicMaterial color="#E0F7FF" transparent opacity={0.38} depthWrite={false} />
      </mesh>

      {/* Sunken Turquoise Plunge Pool with Concentric Ripple Shader */}
      <mesh position={[-14.2, 3.28, -16.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8.8, 6.8]} />
        <shaderMaterial
          ref={poolMat}
          vertexShader={POOL_VERT}
          fragmentShader={POOL_FRAG}
          uniforms={poolUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Winding Sparkling Creek flowing under Kasara Highway */}
      <mesh geometry={creekGeo}>
        <shaderMaterial
          ref={creekMat}
          vertexShader={POOL_VERT}
          fragmentShader={CREEK_FRAG}
          uniforms={creekUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Arched Stone Culvert Bridge beneath Kasara Ghat Highway over Creek */}
      <group position={[-13.8, 3.2, -5.8]} rotation={[0, 0.25, 0]}>
        <mesh position={[-2.2, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 3.0, 4.6]} />
          <meshStandardMaterial color="#8A7B64" roughness={0.88} />
        </mesh>
        <mesh position={[2.2, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 3.0, 4.6]} />
          <meshStandardMaterial color="#8A7B64" roughness={0.88} />
        </mesh>
        <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 0.85, 4.8]} />
          <meshStandardMaterial color="#A3957C" roughness={0.86} />
        </mesh>
      </group>

      {/* Rounded Wet Gorge Boulders & Creek Stepping Stones */}
      {gorgeBoulders.map(([bx, by, bz, bs], i) => (
        <mesh key={i} position={[bx, by, bz]} scale={[bs * 1.2, bs * 0.72, bs]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.7, 0]} />
          <meshStandardMaterial
            color={i % 3 === 0 ? '#3E464D' : '#575E62'}
            roughness={0.35}
            metalness={0.12}
          />
        </mesh>
      ))}

      {/* Volumetric Rising Mist Wisps */}
      <instancedMesh ref={mistRef} args={[undefined, undefined, mistSeeds.length]}>
        <dodecahedronGeometry args={[0.6, 0]} />
        <meshStandardMaterial color="#E6F8FF" transparent opacity={0.3} roughness={1} depthWrite={false} />
      </instancedMesh>
    </group>
  );
};
