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
    float scan = sin(vUv.y * 44.0 - uTime * 4.8) * 0.5 + 0.5;
    float edge = smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.94, 1.0, vUv.x));
    float hexGrid = step(0.84, fract(vUv.x * 16.0)) + step(0.84, fract(vUv.y * 12.0));
    vec3 amber = vec3(0.96, 0.62, 0.04);
    vec3 cyan = vec3(0.22, 0.78, 0.98);
    vec3 col = mix(amber, cyan, smoothstep(0.2, 0.8, vUv.x));
    col += vec3(0.4) * scan * 0.45 + vec3(0.35) * min(1.0, hexGrid) * 0.4;
    float alpha = (0.34 + scan * 0.26 + min(1.0, hexGrid) * 0.18) * edge;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * True Dark-Slate Thermal X-Ray & Reverse Firewall Overlay (Plate 02 & Plate 08):
 * - Glowing cryo-blue thermal wireframe boxes around Pre-Cool (4.2°C), MIDC (2.5°C) & Frozen Annex (-18°C)
 * - Luminous Emerald Forward Ribbon, Electric Cyan Flow A (Mumbai↔MIDC), Warm Amber Flow B (MIDC↔Igatpuri)
 * - Crystalline Zero-Mixing Firewall Barrier (x = 13.5) isolating AST-53 from AST-28
 */
export const ReverseFirewallXRay: React.FC = () => {
  const xrayFirewallMode = useWorldStore((s) => s.xrayFirewallMode);
  const directorState = useWorldStore((s) => s.directorState);
  const chaosScenario = useWorldStore((s) => s.chaosScenario);

  const barrierMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const fwdMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const flowAMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const flowBMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const visible =
    xrayFirewallMode ||
    directorState === 'REVERSE_FIREWALL_XRAY' ||
    chaosScenario === 'reverse_mix';

  const yIgt = TIER_Y.IGATPURI;
  const yMidc = TIER_Y.MIDC;
  const barrierUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const { fwdGeo, flowAGeo, flowBGeo } = useMemo(() => {
    const curveFwd = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-34.0, yIgt + 1.0, 2.2),
      new THREE.Vector3(-18.0, 9.8, -3.6),
      new THREE.Vector3(2.0, 3.8, 3.0),
      new THREE.Vector3(21.0, yMidc + 1.2, 1.8),
      new THREE.Vector3(44.0, 1.8, 2.2),
      new THREE.Vector3(64.0, 1.2, 0.8),
    ]);
    const curveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(56.0, 1.4, -2.5),
      new THREE.Vector3(44.0, 1.8, 1.4),
      new THREE.Vector3(33.5, yMidc + 1.4, 2.0),
      new THREE.Vector3(26.5, yMidc + 2.0, 1.2),
      new THREE.Vector3(21.0, yMidc + 2.2, -1.6),
    ]);
    const curveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(7.6, yMidc + 2.2, -0.5),
      new THREE.Vector3(2.8, yMidc + 2.2, 3.8),
      new THREE.Vector3(-6.0, 5.8, -2.8),
      new THREE.Vector3(-24.0, 12.4, -1.8),
      new THREE.Vector3(-34.0, yIgt + 1.6, -1.8),
    ]);
    return {
      fwdGeo: new THREE.TubeGeometry(curveFwd, 64, 0.22, 8, false),
      flowAGeo: new THREE.TubeGeometry(curveA, 48, 0.22, 8, false),
      flowBGeo: new THREE.TubeGeometry(curveB, 48, 0.22, 8, false),
    };
  }, [yIgt, yMidc]);

  useFrame(({ clock }, delta) => {
    if (!visible) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    if (barrierMatRef.current) {
      barrierMatRef.current.uniforms.uTime.value += dt;
    }
    const pulse = 1.45 + Math.sin(t * 4.0) * 0.45;
    if (fwdMatRef.current) fwdMatRef.current.emissiveIntensity = pulse;
    if (flowAMatRef.current) flowAMatRef.current.emissiveIntensity = pulse;
    if (flowBMatRef.current) flowBMatRef.current.emissiveIntensity = pulse;
  });

  if (!visible) return null;

  return (
    <group name="reverse-firewall-xray-overlay">
      {/* Cryo-Blue Thermal Containment Shells: Igatpuri 4.2°C, MIDC 2.5°C, Frozen Annex -18.0°C */}
      <mesh position={[-33.0, yIgt + 2.4, -3.4]}>
        <boxGeometry args={[12.5, 4.8, 7.6]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.14} wireframe />
      </mesh>
      <mesh position={[21.0, yMidc + 3.0, -3.0]}>
        <boxGeometry args={[14.2, 6.2, 9.6]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.18} wireframe />
      </mesh>
      <mesh position={[7.6, yMidc + 2.6, -3.2]}>
        <boxGeometry args={[10.8, 5.4, 7.4]} />
        <meshBasicMaterial color="#7FE3F5" transparent opacity={0.22} wireframe />
      </mesh>

      {/* Crystalline Zero-Mixing Firewall Barrier Plane dividing AST-53 (-18°C) and AST-28 (2.5°C) */}
      <mesh position={[13.5, yMidc + 2.8, -0.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[13.6, 5.8]} />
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

      {/* Luminous Emerald Forward Cold Chain Ribbon */}
      <mesh geometry={fwdGeo}>
        <meshStandardMaterial
          ref={fwdMatRef}
          color="#4ADE80"
          emissive="#4ADE80"
          emissiveIntensity={1.6}
          transparent
          opacity={0.72}
          depthWrite={false}
        />
      </mesh>

      {/* Flow A Electric Cyan (Mumbai -> MIDC East Bay) */}
      <mesh geometry={flowAGeo}>
        <meshStandardMaterial
          ref={flowAMatRef}
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={1.6}
          transparent
          opacity={0.85}
          depthWrite={false}
        />
      </mesh>

      {/* Flow B Warm Amber (MIDC West Wing -> Igatpuri) */}
      <mesh geometry={flowBGeo}>
        <meshStandardMaterial
          ref={flowBMatRef}
          color="#F59E0B"
          emissive="#F59E0B"
          emissiveIntensity={1.6}
          transparent
          opacity={0.85}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};
