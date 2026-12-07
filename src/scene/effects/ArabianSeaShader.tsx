import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VoxelModel } from '@/scene/core/VoxelModel';

const WATER_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  uniform float uTime;

  void main() {
    vec3 pos = position;
    float wave = sin(pos.x * 0.16 + uTime * 1.15) * 0.08 + cos(pos.z * 0.13 - uTime * 0.85) * 0.06;
    pos.y += wave;
    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  varying vec3 vWorldPos;
  uniform float uTime;

  void main() {
    float shoreX = max(0.0, vWorldPos.x - 82.2);
    float shoreDist = clamp(shoreX / 120.0, 0.0, 1.0);

    vec3 shallowTurquoise = vec3(0.30, 0.80, 0.89);
    vec3 deepTeal = vec3(0.10, 0.50, 0.69);
    vec3 warmGold = vec3(1.0, 0.90, 0.71);

    vec3 baseColor = mix(shallowTurquoise, deepTeal, smoothstep(0.0, 0.38, shoreDist));

    float sunPath = exp(-pow((vWorldPos.z + 8.0) / 40.0, 2.0)) * smoothstep(0.08, 0.65, shoreDist);
    baseColor = mix(baseColor, warmGold, sunPath * 0.34);

    vec2 cell = floor(vWorldPos.xz * 0.55);
    float shimmer = sin(cell.x * 1.9 + uTime * 1.9) * cos(cell.y * 1.5 - uTime * 1.5);
    float sparkle = smoothstep(0.75, 0.96, shimmer);
    baseColor = mix(baseColor, vec3(1.0, 0.96, 0.82), sparkle * 0.42);

    // Animated shoreline foam lapping against Marine Drive sea-wall
    float foamWave = sin(vWorldPos.z * 0.35 + uTime * 1.6) * 0.5;
    float band1 = 1.0 - smoothstep(0.0, 2.0, abs(vWorldPos.x - (83.4 + foamWave)));
    float band2 = 1.0 - smoothstep(0.0, 1.3, abs(vWorldPos.x - (86.2 - foamWave * 0.8)));
    float foam = clamp(band1 * 0.9 + band2 * 0.5, 0.0, 1.0);
    baseColor = mix(baseColor, vec3(0.97, 0.99, 1.0), foam * 0.8);

    float horizonFade = smoothstep(0.58, 1.0, shoreDist);
    vec3 finalColor = mix(baseColor, warmGold, horizonFade * 0.62);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const ArabianSeaShader: React.FC = () => {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const ferry1Ref = useRef<THREE.Group | null>(null);
  const ferry2Ref = useRef<THREE.Group | null>(null);
  const buoyRefs = useRef<Array<THREE.Group | null>>([]);

  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    if (matRef.current) matRef.current.uniforms.uTime.value += dt;

    if (ferry1Ref.current) {
      ferry1Ref.current.position.z = -12 + Math.sin(t * 0.14) * 14;
      ferry1Ref.current.position.y = 0.06 + Math.sin(t * 1.4) * 0.08;
      ferry1Ref.current.rotation.z = Math.sin(t * 1.2) * 0.03;
    }
    if (ferry2Ref.current) {
      ferry2Ref.current.position.z = 14 - Math.cos(t * 0.11) * 12;
      ferry2Ref.current.position.y = 0.06 + Math.cos(t * 1.3) * 0.08;
      ferry2Ref.current.rotation.z = Math.cos(t * 1.1) * 0.03;
    }
    buoyRefs.current.forEach((b, i) => {
      if (!b) return;
      b.position.y = 0.05 + Math.sin(t * 2.1 + i * 1.4) * 0.09;
      b.rotation.z = Math.sin(t * 1.7 + i) * 0.08;
    });
  });

  const buoySpots: Array<[number, number]> = [
    [90, -20],
    [94, 6],
    [89, 36],
  ];

  return (
    <group name="endless-arabian-sea">
      {/* Main expanded Arabian Sea surface curving cleanly around North/East/South */}
      <mesh position={[210, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[340, 720, 64, 64]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={WATER_VERTEX}
          fragmentShader={WATER_FRAGMENT}
          uniforms={uniforms}
        />
      </mesh>

      {/* Southern bay wrap beneath Mumbai B2C & MIDC coastal rim */}
      <mesh position={[48, -0.06, 95]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[280, 140]} />
        <meshStandardMaterial color="#1F7FA3" roughness={0.35} />
      </mesh>

      {/* Distant Elephanta / Harbor Island silhouettes far offshore */}
      <group position={[158, 0, 26]}>
        <mesh position={[0, 2.2, 0]}>
          <cylinderGeometry args={[6, 13, 4.5, 8]} />
          <meshStandardMaterial color="#4A6E58" roughness={0.92} />
        </mesh>
        <mesh position={[14, 1.4, -18]}>
          <cylinderGeometry args={[4, 9, 3.0, 7]} />
          <meshStandardMaterial color="#587B64" roughness={0.92} />
        </mesh>
      </group>

      {/* Bobbing Harbor Buoys */}
      {buoySpots.map(([bx, bz], i) => (
        <group
          key={i}
          ref={(el) => {
            buoyRefs.current[i] = el;
          }}
          position={[bx, 0.05, bz]}
        >
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.35, 0.48, 0.5, 6]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#D63333' : '#F8FAFC'} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <boxGeometry args={[0.16, 0.55, 0.16]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.05, 0]}>
            <boxGeometry args={[0.22, 0.18, 0.22]} />
            <meshStandardMaterial color="#4ADE80" emissive="#4ADE80" emissiveIntensity={1.3} />
          </mesh>
        </group>
      ))}

      <group ref={ferry1Ref} position={[94, 0.06, -10]} rotation={[0, 0.25, 0]}>
        <VoxelModel assetId="AST-64" scale={1.15} />
        <mesh position={[0, 0.04, -4.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.4, 5.5]} />
          <meshBasicMaterial color="#E6F9FF" transparent opacity={0.45} />
        </mesh>
      </group>
      <group ref={ferry2Ref} position={[106, 0.06, 14]} rotation={[0, Math.PI - 0.35, 0]}>
        <VoxelModel assetId="AST-64" scale={1.0} />
        <mesh position={[0, 0.04, -4.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.1, 4.8]} />
          <meshBasicMaterial color="#E6F9FF" transparent opacity={0.4} />
        </mesh>
      </group>
    </group>
  );
};
