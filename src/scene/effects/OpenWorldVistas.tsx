import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Slowly rotating Sahyadri Ridge Wind Turbines (3 turbines on distant peaks).
 */
const RidgeWindTurbines: React.FC = () => {
  const rotorRefs = useRef<Array<THREE.Group | null>>([]);
  const spots: Array<[number, number, number]> = [
    [-76, 17.5, -34],
    [-46, 18.8, -38],
    [-14, 15.2, -42],
  ];

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    rotorRefs.current.forEach((r, i) => {
      if (r) r.rotation.z -= dt * (1.25 + i * 0.18);
    });
  });

  return (
    <group name="sahyadri-wind-turbines">
      {spots.map((pos, i) => (
        <group key={i} position={pos} rotation={[0, 0.35, 0]}>
          <mesh position={[0, 6.5, 0]} castShadow>
            <boxGeometry args={[0.65, 13, 0.65]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.6} />
          </mesh>
          <mesh position={[0, 13.0, 0.4]}>
            <boxGeometry args={[1.0, 1.0, 1.8]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.5} />
          </mesh>
          <group
            ref={(el) => {
              rotorRefs.current[i] = el;
            }}
            position={[0, 13.0, 1.4]}
          >
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, bi) => (
              <group key={bi} rotation={[0, 0, ang]}>
                <mesh position={[0, 2.7, 0]}>
                  <boxGeometry args={[0.38, 5.4, 0.16]} />
                  <meshStandardMaterial color="#FFFFFF" roughness={0.45} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
};

/**
 * Samruddhi Mahamarg Mountain Tunnel Portal embedded cleanly into a sculpted basalt cliff face.
 */
const SamruddhiTunnelPortal: React.FC = () => (
  <group name="samruddhi-tunnel-portal" position={[-22.6, 10.2, -9.8]} rotation={[0, 0.42, 0]}>
    {/* Sculpted basalt cliff collar behind & flanking the portal */}
    <mesh position={[0, 3.2, -1.8]} castShadow receiveShadow>
      <boxGeometry args={[11.6, 7.6, 3.2]} />
      <meshStandardMaterial color="#4D524E" roughness={0.92} />
    </mesh>
    <mesh position={[0, 6.8, -1.4]} receiveShadow>
      <boxGeometry args={[10.8, 1.1, 3.4]} />
      <meshStandardMaterial color="#488A0F" roughness={0.88} />
    </mesh>
    {/* Concrete portal arch frame */}
    <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[8.4, 5.0, 2.4]} />
      <meshStandardMaterial color="#D5CEBA" roughness={0.84} />
    </mesh>
    {/* Dark recessed tunnel bore */}
    <mesh position={[0, 1.85, 1.05]}>
      <boxGeometry args={[5.8, 3.7, 0.5]} />
      <meshStandardMaterial color="#14181C" roughness={0.95} />
    </mesh>
    {/* Glowing warm sodium interior tunnel strip */}
    <mesh position={[0, 3.45, 1.24]}>
      <boxGeometry args={[5.2, 0.22, 0.18]} />
      <meshStandardMaterial color="#FFE29A" emissive="#FFB84D" emissiveIntensity={1.45} />
    </mesh>
    {/* Green Samruddhi Expressway Tunnel Header */}
    <mesh position={[0, 4.55, 1.24]}>
      <boxGeometry args={[7.2, 0.72, 0.18]} />
      <meshStandardMaterial color="#1D4B2C" roughness={0.7} />
    </mesh>
  </group>
);

/**
 * Iconic Bandra-Worli Sea-Link Voxel Cable-Stayed Bridge Silhouette + Blinking Coastal Lighthouse.
 */
const MumbaiSeaLinkAndLighthouse: React.FC = () => {
  const beaconRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useFrame(({ clock }) => {
    if (!beaconRef.current) return;
    const pulse = 0.5 + 0.5 * Math.sin(clock.getElapsedTime() * 3.4);
    beaconRef.current.emissiveIntensity = 0.4 + pulse * 2.2;
  });

  return (
    <group name="mumbai-harbor-landmarks">
      {/* Crisp Low-Profile Bandra-Worli Sea-Link Voxel Bridge Silhouette on the sunlit bay */}
      <group position={[114, 0.2, -18]} rotation={[0, 0.26, 0]}>
        <mesh position={[0, 3.2, 0]}>
          <boxGeometry args={[2.2, 0.7, 82]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.65} />
        </mesh>
        {[-16, 16].map((z, pi) => (
          <group key={pi} position={[0, 0, z]}>
            <mesh position={[-1.0, 7.5, 0]}>
              <boxGeometry args={[0.8, 15, 1.0]} />
              <meshStandardMaterial color="#F1F5F9" roughness={0.6} />
            </mesh>
            <mesh position={[1.0, 7.5, 0]}>
              <boxGeometry args={[0.8, 15, 1.0]} />
              <meshStandardMaterial color="#F1F5F9" roughness={0.6} />
            </mesh>
            <mesh position={[0, 14.2, 0]}>
              <boxGeometry args={[3.2, 1.0, 1.0]} />
              <meshStandardMaterial color="#F1F5F9" roughness={0.6} />
            </mesh>
            <mesh position={[0, 8.2, 6.2]} rotation={[0.72, 0, 0]}>
              <boxGeometry args={[0.16, 12.5, 0.16]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.5} />
            </mesh>
            <mesh position={[0, 8.2, -6.2]} rotation={[-0.72, 0, 0]}>
              <boxGeometry args={[0.16, 12.5, 0.16]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Blinking Coastal Lighthouse on rocky point off Marine Drive */}
      <group position={[92, 0.1, 26]}>
        <mesh position={[0, 0.6, 0]} receiveShadow>
          <boxGeometry args={[5.5, 1.4, 5.5]} />
          <meshStandardMaterial color="#6B7280" roughness={0.9} />
        </mesh>
        <mesh position={[0, 3.2, 0]} castShadow>
          <boxGeometry args={[1.8, 4.2, 1.8]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.7} />
        </mesh>
        <mesh position={[0, 5.6, 0]} castShadow>
          <boxGeometry args={[1.6, 1.4, 1.6]} />
          <meshStandardMaterial color="#D63333" roughness={0.7} />
        </mesh>
        <mesh position={[0, 6.8, 0]}>
          <boxGeometry args={[1.2, 1.1, 1.2]} />
          <meshStandardMaterial ref={beaconRef} color="#FFF4B8" emissive="#FFD54F" emissiveIntensity={1.8} />
        </mesh>
      </group>
    </group>
  );
};

export const OpenWorldVistas: React.FC = () => (
  <group name="open-world-vistas">
    <RidgeWindTurbines />
    <SamruddhiTunnelPortal />
    <MumbaiSeaLinkAndLighthouse />
  </group>
);
