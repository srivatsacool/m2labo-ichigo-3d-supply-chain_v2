import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TIER_Y } from '@/data/worldLayout';
import { useWorldStore } from '@/stores/useWorldStore';

interface LampSpec {
  x: number;
  y: number;
  z: number;
  armDirX: number;
  armDirZ: number;
  height: number;
  isQueensNecklace: boolean;
}

interface WindowPaneSpec {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
}

/**
 * Mumbai City Lighting Rig:
 * - Iconic Queen's Necklace sodium-gold streetlamps along Marine Drive (x = 78.6, z = -22..+22)
 *   plus Colaba & Bandra boulevard streetlamps (3 instanced draw calls)
 * - Instanced warm architectural window glow panes across AST-29, AST-65, AST-66, AST-67 & AST-52
 * - Non-shadowed pointLight accents on Apollo Bunder plaza & Colaba cafe active at dawn/sunset
 */
export const MumbaiCityLighting: React.FC = () => {
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const isWarmGlow = timeOfDay === 'dawn' || timeOfDay === 'sunset';

  const poleRef = useRef<THREE.InstancedMesh | null>(null);
  const armRef = useRef<THREE.InstancedMesh | null>(null);
  const headRef = useRef<THREE.InstancedMesh | null>(null);
  const windowRef = useRef<THREE.InstancedMesh | null>(null);

  const lampHeadMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const windowMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const apolloLightRef = useRef<THREE.PointLight | null>(null);
  const colabaLightRef = useRef<THREE.PointLight | null>(null);

  const lamps = useMemo<LampSpec[]>(() => {
    const list: LampSpec[] = [];
    const yMum = TIER_Y.MUMBAI;

    // 1. Iconic Queen's Necklace curve along Marine Drive promenade (x ~ 78.6, z = -22..+22)
    for (let z = -22; z <= 22; z += 4) {
      const curveOffset = Math.cos((z / 24) * Math.PI * 0.5) * 0.28;
      list.push({
        x: 78.55 + curveOffset,
        y: yMum + 0.06,
        z,
        armDirX: 0.42,
        armDirZ: 0,
        height: 4.1,
        isQueensNecklace: true,
      });
    }

    // 2. Colaba / B2B Boulevard & Apollo Bunder Plaza perimeter lamps (sidewalk at z = -5.6, clear of road!)
    for (const lx of [49.0, 54.5, 60.0, 65.5, 71.0]) {
      list.push({
        x: lx,
        y: yMum + 0.05,
        z: -5.6,
        armDirX: 0,
        armDirZ: 0.38,
        height: 3.7,
        isQueensNecklace: false,
      });
    }
    list.push(
      { x: 68.4, y: yMum + 0.02, z: -19.5, armDirX: 0.35, armDirZ: 0, height: 3.8, isQueensNecklace: false },
      { x: 68.4, y: yMum + 0.02, z: -8.5, armDirX: 0.35, armDirZ: 0, height: 3.8, isQueensNecklace: false },
      { x: 73.5, y: yMum + 0.02, z: -20.5, armDirX: 0, armDirZ: 0.35, height: 3.8, isQueensNecklace: false }
    );

    // 3. Bandra B2C Residential Society Boulevard lamps (sidewalk at z = +12.6, clear of road!)
    for (const lx of [48.5, 54.0, 59.5, 65.0, 70.5, 75.5]) {
      list.push({
        x: lx,
        y: yMum + 0.05,
        z: 12.6,
        armDirX: 0,
        armDirZ: -0.38,
        height: 3.7,
        isQueensNecklace: false,
      });
    }

    return list;
  }, []);

  const windows = useMemo<WindowPaneSpec[]>(() => {
    const list: WindowPaneSpec[] = [];
    const yMum = TIER_Y.MUMBAI;

    // AST-29 Mumbai Patisserie ([52.2, 0.5, -9.2], scale 0.94, front facade +Z at ~-5.4)
    for (const wx of [50.0, 52.2, 54.4]) {
      for (const wy of [yMum + 3.9, yMum + 5.7]) {
        list.push({ x: wx, y: wy, z: -5.36, w: 0.92, h: 0.95, d: 0.08 });
      }
    }
    list.push(
      { x: 50.4, y: yMum + 1.65, z: -5.36, w: 1.55, h: 1.25, d: 0.08 },
      { x: 54.0, y: yMum + 1.65, z: -5.36, w: 1.55, h: 1.25, d: 0.08 }
    );

    // AST-65 5-Star Mumbai Hotel ([61.8, 0.5, -9.6], scale 1.0, front facade +Z at ~-6.9)
    for (const wx of [59.0, 60.9, 62.8, 64.6]) {
      for (const wy of [yMum + 3.2, yMum + 4.8, yMum + 6.1]) {
        list.push({ x: wx, y: wy, z: -6.86, w: 0.88, h: 0.78, d: 0.08 });
      }
    }

    // AST-66 Terracotta Society Tower ([51.5, 0.5, 16.8], rotated PI, front facade -Z at ~14.58)
    for (const wx of [49.8, 51.5, 53.2]) {
      for (const wy of [yMum + 2.8, yMum + 4.5, yMum + 6.2, yMum + 7.8]) {
        list.push({ x: wx, y: wy, z: 14.54, w: 0.78, h: 0.82, d: 0.08 });
      }
    }

    // AST-67 Mint Society Tower ([60.5, 0.5, 16.8], rotated PI, front facade -Z at ~14.58)
    for (const wx of [58.8, 60.5, 62.2]) {
      for (const wy of [yMum + 2.8, yMum + 4.5, yMum + 6.2, yMum + 8.0]) {
        list.push({ x: wx, y: wy, z: 14.54, w: 0.78, h: 0.82, d: 0.08 });
      }
    }

    // AST-52 Bandra Art-Deco Tower ([71.5, 0.5, 21.0], rotated PI, scale 0.94, front facade -Z at ~18.7)
    for (const wx of [69.8, 71.5, 73.2]) {
      for (const wy of [yMum + 2.6, yMum + 4.2, yMum + 5.8, yMum + 7.2]) {
        list.push({ x: wx, y: wy, z: 18.66, w: 0.76, h: 0.76, d: 0.08 });
      }
    }

    return list;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (poleRef.current && armRef.current && headRef.current) {
      const cPearl = new THREE.Color('#FFF2C6');
      const cGold = new THREE.Color('#FFD98A');

      lamps.forEach((l, i) => {
        // Vertical dark cast-iron post
        dummy.position.set(l.x, l.y + l.height * 0.5, l.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.14, l.height, 0.14);
        dummy.updateMatrix();
        poleRef.current!.setMatrixAt(i, dummy.matrix);

        // Angled gooseneck bracket arm
        const armLen = Math.hypot(l.armDirX, l.armDirZ) || 0.35;
        const armYaw = Math.atan2(l.armDirZ, l.armDirX);
        dummy.position.set(l.x + l.armDirX * 0.5, l.y + l.height + 0.06, l.z + l.armDirZ * 0.5);
        dummy.rotation.set(0, -armYaw, 0.14);
        dummy.scale.set(armLen + 0.16, 0.1, 0.1);
        dummy.updateMatrix();
        armRef.current!.setMatrixAt(i, dummy.matrix);

        // Sodium-gold lantern head (twin pearl look on Queen's Necklace)
        dummy.position.set(l.x + l.armDirX, l.y + l.height + 0.05, l.z + l.armDirZ);
        dummy.rotation.set(0, 0, 0);
        const headW = l.isQueensNecklace ? 0.44 : 0.38;
        dummy.scale.set(headW, 0.24, headW);
        dummy.updateMatrix();
        headRef.current!.setMatrixAt(i, dummy.matrix);
        headRef.current!.setColorAt(i, l.isQueensNecklace ? cPearl : cGold);
      });

      poleRef.current.instanceMatrix.needsUpdate = true;
      armRef.current.instanceMatrix.needsUpdate = true;
      headRef.current.instanceMatrix.needsUpdate = true;
      if (headRef.current.instanceColor) headRef.current.instanceColor.needsUpdate = true;
    }

    if (windowRef.current) {
      const cWarm1 = new THREE.Color('#FFE49E');
      const cWarm2 = new THREE.Color('#FFCA70');
      const cWarmDim = new THREE.Color('#FFD788');

      windows.forEach((win, i) => {
        dummy.position.set(win.x, win.y, win.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(win.w, win.h, win.d);
        dummy.updateMatrix();
        windowRef.current!.setMatrixAt(i, dummy.matrix);
        windowRef.current!.setColorAt(i, i % 5 === 0 ? cWarmDim : i % 2 === 0 ? cWarm1 : cWarm2);
      });

      windowRef.current.instanceMatrix.needsUpdate = true;
      if (windowRef.current.instanceColor) windowRef.current.instanceColor.needsUpdate = true;
    }
  }, [lamps, windows]);

  // Smoothly animate lamp & architectural window glow intensity for dawn/sunset (zero allocations)
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetLampEmissive = isWarmGlow ? 3.1 : 0.25;
    const targetWindowOpacity = isWarmGlow ? 0.88 : 0.0;
    const targetWindowEmissive = isWarmGlow ? 1.85 : 0.0;
    const targetApolloIntensity = isWarmGlow ? 10.5 : 0;
    const targetColabaIntensity = isWarmGlow ? 8.5 : 0;

    if (lampHeadMatRef.current) {
      lampHeadMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        lampHeadMatRef.current.emissiveIntensity,
        targetLampEmissive,
        dt * 4
      );
    }

    if (windowMatRef.current) {
      windowMatRef.current.opacity = THREE.MathUtils.lerp(windowMatRef.current.opacity, targetWindowOpacity, dt * 4);
      windowMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        windowMatRef.current.emissiveIntensity,
        targetWindowEmissive,
        dt * 4
      );
      if (windowRef.current) {
        windowRef.current.visible = windowMatRef.current.opacity > 0.02;
      }
    }

    if (apolloLightRef.current) {
      apolloLightRef.current.intensity = THREE.MathUtils.lerp(
        apolloLightRef.current.intensity,
        targetApolloIntensity,
        dt * 4
      );
    }
    if (colabaLightRef.current) {
      colabaLightRef.current.intensity = THREE.MathUtils.lerp(
        colabaLightRef.current.intensity,
        targetColabaIntensity,
        dt * 4
      );
    }
  });

  return (
    <group name="mumbai-city-lighting">
      {/* Dark Iron Lamp Posts */}
      <instancedMesh ref={poleRef} args={[undefined, undefined, lamps.length]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.35} />
      </instancedMesh>

      {/* Bracket Arms */}
      <instancedMesh ref={armRef} args={[undefined, undefined, lamps.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#334155" roughness={0.58} metalness={0.35} />
      </instancedMesh>

      {/* Sodium-Gold Lamp Heads (Queen's Necklace + Boulevard Lamps) */}
      <instancedMesh ref={headRef} args={[undefined, undefined, lamps.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          ref={lampHeadMatRef}
          color="#FFF2C6"
          emissive="#FFA726"
          emissiveIntensity={isWarmGlow ? 3.1 : 0.25}
          roughness={0.3}
        />
      </instancedMesh>

      {/* Warm Architectural Window Glow Panes across AST-29, AST-65, AST-66, AST-67, AST-52 */}
      <instancedMesh ref={windowRef} args={[undefined, undefined, windows.length]} visible={isWarmGlow}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          ref={windowMatRef}
          color="#FFE8A3"
          emissive="#FFB347"
          emissiveIntensity={isWarmGlow ? 1.85 : 0.0}
          transparent
          opacity={isWarmGlow ? 0.88 : 0.0}
          depthWrite={false}
          roughness={0.25}
        />
      </instancedMesh>

      {/* Subtle Non-Shadowed Dawn/Sunset Accent PointLights */}
      <pointLight
        ref={apolloLightRef}
        position={[75.5, 4.5, -13.5]}
        color="#FFD08A"
        intensity={isWarmGlow ? 10.5 : 0}
        distance={24}
        decay={2}
      />
      <pointLight
        ref={colabaLightRef}
        position={[52.2, 3.8, -7.2]}
        color="#FFBE6B"
        intensity={isWarmGlow ? 8.5 : 0}
        distance={16}
        decay={2}
      />
    </group>
  );
};
