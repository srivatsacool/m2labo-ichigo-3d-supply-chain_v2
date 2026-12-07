import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TIER_Y } from '@/data/worldLayout';
import { useWorldStore } from '@/stores/useWorldStore';

const BARRIER_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BARRIER_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;

  void main() {
    float scan = sin(vUv.y * 42.0 - uTime * 4.5) * 0.5 + 0.5;
    float edge = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
    float hexGrid = step(0.84, fract(vUv.x * 16.0)) + step(0.84, fract(vUv.y * 12.0));
    vec3 amber = vec3(0.96, 0.62, 0.04);
    vec3 cyan = vec3(0.22, 0.74, 0.97);
    vec3 col = mix(amber, cyan, smoothstep(0.25, 0.75, vUv.x));
    col += vec3(0.35) * scan * 0.4 + vec3(0.25) * min(1.0, hexGrid) * 0.35;
    float alpha = (0.28 + scan * 0.24 + min(1.0, hexGrid) * 0.16) * edge;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Dual Reverse Zero-Mixing Firewall X-Ray Visualization (Plate 08):
 * Separates relocated West AST-53 Frozen Annex (-18°C / Flow B Amber) from
 * East AST-28 MIDC Cold Hub (2.5°C / Flow A Cyan) cleanly without ever blocking views.
 */
export const ReverseFirewallXRay: React.FC = () => {
  const xrayFirewallMode = useWorldStore((s) => s.xrayFirewallMode);
  const directorState = useWorldStore((s) => s.directorState);
  const chaosScenario = useWorldStore((s) => s.chaosScenario);

  const barrierMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const flowAMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const flowBMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const visible =
    xrayFirewallMode ||
    directorState === 'REVERSE_FIREWALL_XRAY' ||
    chaosScenario === 'reverse_mix';

  const yMidc = TIER_Y.MIDC;
  const barrierUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const { flowAGeo, flowBGeo } = useMemo(() => {
    const curveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(44.0, yMidc + 0.8, 2.2),
      new THREE.Vector3(33.5, yMidc + 1.4, 2.0),
      new THREE.Vector3(26.5, yMidc + 2.0, 1.4),
      new THREE.Vector3(21.0, yMidc + 2.2, -1.2),
    ]);
    const curveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(7.8, yMidc + 2.2, 0.4),
      new THREE.Vector3(3.5, yMidc + 2.4, 3.6),
      new THREE.Vector3(-4.0, 5.8, -2.5),
      new THREE.Vector3(-22.0, 12.6, -1.8),
    ]);
    return {
      flowAGeo: new THREE.TubeGeometry(curveA, 40, 0.2, 8, false),
      flowBGeo: new THREE.TubeGeometry(curveB, 40, 0.2, 8, false),
    };
  }, [yMidc]);

  useFrame(({ clock }, delta) => {
    if (!visible) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    if (barrierMatRef.current) {
      barrierMatRef.current.uniforms.uTime.value += dt;
    }
    const pulse = 1.1 + Math.sin(t * 3.8) * 0.45;
    if (flowAMatRef.current) flowAMatRef.current.emissiveIntensity = pulse;
    if (flowBMatRef.current) flowBMatRef.current.emissiveIntensity = pulse;
  });

  if (!visible) return null;

  return (
    <group name="reverse-firewall-xray-overlay">
      {/* Vertical Zero-Mixing Holographic Barrier Wall between AST-53 (x=7.8) and AST-28 (x=21) */}
      <mesh position={[13.5, yMidc + 2.6, 0.4]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[12.8, 5.2]} />
        <shaderMaterial
          ref={barrierMatRef}
          vertexShader={BARRIER_VERT}
          fragmentShader={BARRIER_FRAG}
          uniforms={barrierUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Thermal Zone Floor Highlights (-18°C Frozen Wing vs 2.5°C Cold Hub) */}
      <mesh position={[7.8, yMidc + 0.09, -2.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.8, 4.4, 4]} />
        <meshBasicMaterial color="#F59E0B" transparent opacity={0.65} depthWrite={false} />
      </mesh>
      <mesh position={[21.0, yMidc + 0.09, -2.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.8, 6.4, 4]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.6} depthWrite={false} />
      </mesh>

      {/* Flow A Cyan (Mumbai -> MIDC East Bay) & Flow B Amber (MIDC West Wing -> Igatpuri) */}
      <mesh geometry={flowAGeo}>
        <meshStandardMaterial
          ref={flowAMatRef}
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={1.3}
          transparent
          opacity={0.78}
          depthWrite={false}
        />
      </mesh>
      <mesh geometry={flowBGeo}>
        <meshStandardMaterial
          ref={flowBMatRef}
          color="#F59E0B"
          emissive="#F59E0B"
          emissiveIntensity={1.3}
          transparent
          opacity={0.78}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};
