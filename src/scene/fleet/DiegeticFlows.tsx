import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { VoxelModel } from '@/scene/core/VoxelModel';
import {
  AnimatedVehicleRig,
  AmbientHighwayTraffic,
  type VehicleKinematics,
} from '@/scene/fleet/AnimatedVehicleRig';
import {
  getConnectorEndU,
  getConnectorStartU,
  getMasterCorridorLength,
  getMidcHubU,
  sampleMasterLaneInto,
} from '@/scene/core/Splines';
import { LIVE_REEFER_POSE } from '@/scene/core/FleetTelemetryRef';
import {
  TIER_Y,
  type FlowViewMode,
  type LandmarkKind,
} from '@/data/worldLayout';
import { useWorldStore } from '@/stores/useWorldStore';

interface DiegeticFlowsProps {
  flowMode: FlowViewMode;
  onSelectLandmark: (kind: LandmarkKind, gateCode?: string) => void;
  returnBoost: number;
  tourSpeed: number;
}

const _arrowPos = new THREE.Vector3();
const _arrowQuat = new THREE.Quaternion();
const _flowPos = new THREE.Vector3();
const _flowQuat = new THREE.Quaternion();
const _autoQuatFwd = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0));
const _autoQuatRev = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0));

/**
 * Builds a sleek flush V-shaped directional road-inlay chevron geometry.
 */
function createArrowChevronGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.44);
  shape.lineTo(0.46, -0.18);
  shape.lineTo(0.28, -0.34);
  shape.lineTo(0, 0.05);
  shape.lineTo(-0.28, -0.34);
  shape.lineTo(-0.46, -0.18);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Flush road-surface directional lane chevrons driven by the unified master corridor spline.
 */
const FlushLaneArrows: React.FC<{
  tStart: number;
  tEnd: number;
  lateralOffset: number;
  reverse?: boolean;
  count: number;
  color: string;
  speed: number;
}> = ({ tStart, tEnd, lateralOffset, reverse = false, count, color, speed }) => {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const arrowGeo = useMemo(() => createArrowChevronGeometry(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const elapsed = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const phase = (i / count + elapsed * speed) % 1;
      const u = reverse
        ? THREE.MathUtils.lerp(tEnd, tStart, phase)
        : THREE.MathUtils.lerp(tStart, tEnd, phase);
      sampleMasterLaneInto(u, lateralOffset, _arrowPos, _arrowQuat, reverse);
      dummy.position.set(_arrowPos.x, _arrowPos.y + 0.135, _arrowPos.z);
      dummy.quaternion.copy(_arrowQuat);
      dummy.scale.set(0.88, 1, 0.88);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[arrowGeo, undefined, count]}>
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.42}
        transparent
        opacity={0.38}
        roughness={0.4}
        polygonOffset
        polygonOffsetFactor={-1}
        depthWrite={false}
      />
    </instancedMesh>
  );
};

const FILAMENT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FILAMENT_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOffset;

  void main() {
    float p = fract(vUv.x * 2.0 - uTime * 0.65 + uOffset);
    float pulse = exp(-pow((p - 0.5) * 6.5, 2.0));
    float alpha = 0.14 + pulse * 0.42;
    vec3 col = mix(uColor, vec3(1.0), pulse * 0.48);
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Delicate ultra-thin curved translucent light-filaments connecting active QR pedestals to MIDC ERP mast
 * ONLY visible in 'info' or 'combined' mode.
 */
const ErpInfoFilaments: React.FC = () => {
  const matRefs = useRef<Array<THREE.ShaderMaterial | null>>([]);
  const filaments = useMemo(() => {
    const midcMast: [number, number, number] = [21, TIER_Y.MIDC + 6.4, -3.2];
    const links: Array<{ from: [number, number, number]; to: [number, number, number]; color: string }> = [
      { from: [-40.5, TIER_Y.IGATPURI + 1.4, 4.4], to: midcMast, color: '#4ADE80' }, // QR-01 -> MIDC
      { from: [-32.6, TIER_Y.IGATPURI + 1.4, 5.3], to: midcMast, color: '#38BDF8' }, // QR-04 -> MIDC
      { from: [12.8, TIER_Y.MIDC + 1.4, 2.2], to: midcMast, color: '#38BDF8' }, // QR-05 -> MIDC
      { from: [29.8, TIER_Y.MIDC + 1.4, 2.2], to: midcMast, color: '#4ADE80' }, // QR-08 -> MIDC
      { from: [midcMast[0], midcMast[1], midcMast[2]], to: [57.0, TIER_Y.MUMBAI + 1.4, -3.4], color: '#4ADE80' }, // MIDC -> QR-09 B2B
      { from: [midcMast[0], midcMast[1], midcMast[2]], to: [53.8, TIER_Y.MUMBAI + 1.4, 10.8], color: '#38BDF8' }, // MIDC -> QR-09-B2C
      { from: [midcMast[0], midcMast[1], midcMast[2]], to: [13.2, TIER_Y.MIDC + 1.4, 14.5], color: '#F59E0B' }, // MIDC -> QR-10 Firewall
    ];
    return links.map((l, idx) => {
      const a = new THREE.Vector3(...l.from);
      const b = new THREE.Vector3(...l.to);
      const mid = a.clone().lerp(b, 0.5);
      mid.y += Math.max(4.5, a.distanceTo(b) * 0.19);
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const geo = new THREE.TubeGeometry(curve, 36, 0.022, 6, false);
      return {
        geo,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(l.color) },
          uOffset: { value: idx * 0.17 },
        },
      };
    });
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    matRefs.current.forEach((m) => {
      if (m) m.uniforms.uTime.value += dt;
    });
  });

  return (
    <group name="erp-info-filaments">
      {filaments.map((f, i) => (
        <mesh key={i} geometry={f.geo}>
          <shaderMaterial
            ref={(el) => {
              matRefs.current[i] = el;
            }}
            vertexShader={FILAMENT_VERT}
            fragmentShader={FILAMENT_FRAG}
            uniforms={f.uniforms}
            transparent
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};

const HoverCargoBadge: React.FC<{ visible: boolean; title: string; tone: string }> = ({
  visible,
  title,
  tone,
}) => {
  if (!visible) return null;
  return (
    <Html position={[0, 2.5, 0]} center zIndexRange={[10, 0]}>
      <div className="pointer-events-none px-2 py-0.5 rounded-full bg-slate-950/85 text-white text-[10px] font-mono-num font-semibold whitespace-nowrap border border-white/25 shadow-lg">
        <span className="mr-1.5 inline-block w-1.5 h-1.5 rounded-full" style={{ background: tone }} />
        {title}
      </div>
    </Html>
  );
};

function computePortalScale(p: number, pad = 0.045): number {
  const fadeIn = THREE.MathUtils.smoothstep(p, 0, pad);
  const fadeOut = 1 - THREE.MathUtils.smoothstep(p, 1 - pad, 1);
  return Math.max(0.001, Math.min(fadeIn, fadeOut));
}

function makeKinRef(): VehicleKinematics {
  return { speed: 5.0, isBraking: false, roll: 0, portalScale: 1 };
}

/**
 * Clean Diegetic Fleet & Flow System:
 * - Unified G1 master corridor spline across Igatpuri -> MIDC -> Mumbai
 * - Strict minimum 9.5m same-lane headway + smooth QR-04 FASTag braking
 * - Dedicated non-overlapping scooter outer lane (+3.35m vs +1.85m express)
 * - Quaternion slerp orientation + portal scale fades (zero teleport pops)
 */
export const DiegeticFlows: React.FC<DiegeticFlowsProps> = ({
  flowMode,
  onSelectLandmark,
  returnBoost,
  tourSpeed,
}) => {
  const chaosScenario = useWorldStore((s) => s.chaosScenario);
  const reeferLaunchSeq = useWorldStore((s) => s.reeferLaunchSeq);
  const fastagBlocked = chaosScenario === 'fastag_hold';
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const reeferRef = useRef<THREE.Group | null>(null);
  const normalVanRef = useRef<THREE.Group | null>(null);
  const b2bTruckRef = useRef<THREE.Group | null>(null);
  const fwdScooterRef = useRef<THREE.Group | null>(null);
  const flowARiderRef = useRef<THREE.Group | null>(null);
  const flowBTruckRef = useRef<THREE.Group | null>(null);
  const auto1Ref = useRef<THREE.Group | null>(null);
  const auto2Ref = useRef<THREE.Group | null>(null);

  const reeferKin = useRef<VehicleKinematics>(makeKinRef());
  const normalVanKin = useRef<VehicleKinematics>(makeKinRef());
  const b2bTruckKin = useRef<VehicleKinematics>(makeKinRef());
  const fwdScooterKin = useRef<VehicleKinematics>(makeKinRef());
  const flowARiderKin = useRef<VehicleKinematics>(makeKinRef());
  const flowBTruckKin = useRef<VehicleKinematics>(makeKinRef());
  const auto1Kin = useRef<VehicleKinematics>(makeKinRef());
  const auto2Kin = useRef<VehicleKinematics>(makeKinRef());

  const fleetState = useRef({
    reeferP: 0.14,
    reeferSpeed: 5.8,
    normalVanP: 0.64,
    normalVanSpeed: 5.5,
    b2bTruckP: 0.22,
    b2bTruckSpeed: 5.2,
    fwdScooterP: 0.68,
    fwdScooterSpeed: 6.0,
    flowAP: 0.18,
    flowASpeed: 5.8,
    flowBP: 0.25,
    flowBSpeed: 5.4,
    autoP: 0.15,
    boostTimer: 0,
  });
  const prevBoost = useRef(returnBoost);
  const prevLaunchSeq = useRef(reeferLaunchSeq);

  const uMidc = useMemo(() => getMidcHubU(), []);
  const uSplit = useMemo(() => getConnectorStartU(), []);
  const uEnd = useMemo(() => getConnectorEndU(), []);

  useFrame((_, delta) => {
    const rawDt = Math.min(delta, 0.05);
    const dt = rawDt * tourSpeed;
    const fs = fleetState.current;

    if (returnBoost !== prevBoost.current) {
      prevBoost.current = returnBoost;
      fs.boostTimer = 3.5;
    }
    if (reeferLaunchSeq !== prevLaunchSeq.current) {
      prevLaunchSeq.current = reeferLaunchSeq;
      fs.reeferP = 0.025;
      fs.reeferSpeed = 0.25;
    }
    const boostMult = fs.boostTimer > 0 ? 2.4 : 1.0;
    if (fs.boostTimer > 0) fs.boostTimer = Math.max(0, fs.boostTimer - dt);

    const totalLen = getMasterCorridorLength();
    const slerpAlpha = 1 - Math.exp(-11 * rawDt);
    const accelAlpha = 1 - Math.exp(-5.5 * rawDt);

    const applySplinePose = (
      grp: THREE.Group | null,
      u: number,
      offset: number,
      reverse: boolean,
      kin: VehicleKinematics,
      speed: number,
      isBraking: boolean,
      portalScale: number
    ) => {
      const { curvature } = sampleMasterLaneInto(u, offset, _flowPos, _flowQuat, reverse);
      if (grp) {
        grp.position.set(_flowPos.x, _flowPos.y + 0.08, _flowPos.z);
        grp.quaternion.slerp(_flowQuat, slerpAlpha);
      }
      kin.speed = speed;
      kin.isBraking = isBraking;
      kin.roll = THREE.MathUtils.clamp(-curvature * (speed / 6.5) * 0.055, -0.075, 0.075);
      kin.portalScale = portalScale;
    };

    // 1. Igatpuri -> MIDC Express Line-Haul (Reefer & Normal Van share +1.85m with 9.5m minimum headway)
    const uIgtStart = 0.042;
    const uIgtEnd = Math.max(uIgtStart + 0.1, uMidc);
    const igtSpanMeters = (uIgtEnd - uIgtStart) * totalLen;

    // Reefer target speed & QR-04 FASTag hold gate (u = 0.052 -> p = 0.018)
    const qr04HoldP = 0.025;
    let reeferTargetSpeed = 5.8;
    let reeferBraking = false;

    if (fastagBlocked) {
      // Smoothly bring reefer to QR-04 gate hold without abrupt teleport
      const distToHold = ((qr04HoldP - fs.reeferP + 1) % 1) * igtSpanMeters;
      if (Math.abs(fs.reeferP - qr04HoldP) < 0.015 || distToHold < 4.5) {
        reeferTargetSpeed = 0;
        reeferBraking = true;
        fs.reeferP = THREE.MathUtils.lerp(fs.reeferP, qr04HoldP, 1 - Math.exp(-6 * rawDt));
      } else {
        fs.reeferP = qr04HoldP;
        reeferTargetSpeed = 0;
        reeferBraking = true;
      }
    } else {
      const gapAheadReefer = ((fs.normalVanP - fs.reeferP + 1) % 1) * igtSpanMeters;
      if (gapAheadReefer > 0.2 && gapAheadReefer < 9.5) {
        reeferTargetSpeed = 5.8 * THREE.MathUtils.clamp((gapAheadReefer - 4.2) / 5.3, 0, 1);
        reeferBraking = reeferTargetSpeed < 2.5;
      }
    }

    fs.reeferSpeed = THREE.MathUtils.lerp(fs.reeferSpeed, reeferTargetSpeed, accelAlpha);
    if (!fastagBlocked) {
      fs.reeferP = (fs.reeferP + (fs.reeferSpeed * dt) / igtSpanMeters) % 1;
    }
    const reeferU = THREE.MathUtils.lerp(uIgtStart, uIgtEnd, fs.reeferP);
    applySplinePose(
      reeferRef.current,
      reeferU,
      1.85,
      false,
      reeferKin.current,
      fs.reeferSpeed,
      reeferBraking || fastagBlocked,
      fastagBlocked ? 1 : computePortalScale(fs.reeferP)
    );
    LIVE_REEFER_POSE.position.set(_flowPos.x, _flowPos.y + 0.08, _flowPos.z);
    LIVE_REEFER_POSE.quaternion.copy(_flowQuat);
    LIVE_REEFER_POSE.forward.set(0, 0, 1).applyQuaternion(_flowQuat).normalize();
    LIVE_REEFER_POSE.u = reeferU;
    LIVE_REEFER_POSE.speed = fs.reeferSpeed;
    LIVE_REEFER_POSE.initialized = true;

    // Normal Van tracks behind/ahead of Reefer maintaining >= 9.5m headway
    const gapAheadNormal = ((fs.reeferP - fs.normalVanP + 1) % 1) * igtSpanMeters;
    let normalTargetSpeed = 5.5;
    let normalBraking = false;
    if (gapAheadNormal > 0.2 && gapAheadNormal < 9.5) {
      normalTargetSpeed = 5.5 * THREE.MathUtils.clamp((gapAheadNormal - 4.2) / 5.3, 0, 1);
      normalBraking = normalTargetSpeed < 2.2;
    }
    fs.normalVanSpeed = THREE.MathUtils.lerp(fs.normalVanSpeed, normalTargetSpeed, accelAlpha);
    fs.normalVanP = (fs.normalVanP + (fs.normalVanSpeed * dt) / igtSpanMeters) % 1;
    const normalU = THREE.MathUtils.lerp(uIgtStart, uIgtEnd, fs.normalVanP);
    applySplinePose(
      normalVanRef.current,
      normalU,
      1.85,
      false,
      normalVanKin.current,
      fs.normalVanSpeed,
      normalBraking,
      computePortalScale(fs.normalVanP)
    );

    // 2. MIDC -> Mumbai Arterial Boulevard Fleet (Dedicated lanes: +1.85m B2B Truck vs +3.35m Scooter)
    const connSpanMeters = Math.max(10, (uEnd - uSplit) * totalLen);

    fs.b2bTruckSpeed = THREE.MathUtils.lerp(fs.b2bTruckSpeed, 5.2, accelAlpha);
    fs.b2bTruckP = (fs.b2bTruckP + (fs.b2bTruckSpeed * dt) / connSpanMeters) % 1;
    applySplinePose(
      b2bTruckRef.current,
      THREE.MathUtils.lerp(uSplit, uEnd, fs.b2bTruckP),
      1.85,
      false,
      b2bTruckKin.current,
      fs.b2bTruckSpeed,
      false,
      computePortalScale(fs.b2bTruckP)
    );

    fs.fwdScooterSpeed = THREE.MathUtils.lerp(fs.fwdScooterSpeed, 6.0, accelAlpha);
    fs.fwdScooterP = (fs.fwdScooterP + (fs.fwdScooterSpeed * dt) / connSpanMeters) % 1;
    applySplinePose(
      fwdScooterRef.current,
      THREE.MathUtils.lerp(uSplit, uEnd, fs.fwdScooterP),
      3.35,
      false,
      fwdScooterKin.current,
      fs.fwdScooterSpeed,
      false,
      computePortalScale(fs.fwdScooterP)
    );

    // 3. Flow A (Cyan): Mumbai -> MIDC Black Cold Bags (-2.15m return lane)
    fs.flowASpeed = THREE.MathUtils.lerp(fs.flowASpeed, 5.8, accelAlpha);
    fs.flowAP = (fs.flowAP + (fs.flowASpeed * dt) / connSpanMeters) % 1;
    applySplinePose(
      flowARiderRef.current,
      THREE.MathUtils.lerp(uEnd, uSplit, fs.flowAP),
      -2.15,
      true,
      flowARiderKin.current,
      fs.flowASpeed,
      false,
      computePortalScale(fs.flowAP)
    );

    // 4. Flow B (Amber): MIDC -> Igatpuri Empty EPS & Crates (-1.85m return lane)
    const revSpanMeters = Math.max(10, (uMidc - 0.048) * totalLen);
    fs.flowBSpeed = THREE.MathUtils.lerp(fs.flowBSpeed, 5.4 * boostMult, accelAlpha);
    fs.flowBP = (fs.flowBP + (fs.flowBSpeed * dt) / revSpanMeters) % 1;
    applySplinePose(
      flowBTruckRef.current,
      THREE.MathUtils.lerp(uMidc, 0.048, fs.flowBP),
      -1.85,
      true,
      flowBTruckKin.current,
      fs.flowBSpeed,
      false,
      computePortalScale(fs.flowBP)
    );

    // 5. Mumbai side-street Black-and-Yellow Auto-Rickshaws (AST-63) with smooth portal edge fades
    const autoSpanMeters = 16.0;
    const autoSpeed = 4.2;
    fs.autoP = (fs.autoP + (autoSpeed * dt) / autoSpanMeters) % 1;
    const p1 = fs.autoP;
    const p2 = (fs.autoP + 0.5) % 1;

    if (auto1Ref.current) {
      auto1Ref.current.position.set(64.5, TIER_Y.MUMBAI + 0.08, THREE.MathUtils.lerp(-5.0, 11.0, p1));
      auto1Ref.current.quaternion.copy(_autoQuatFwd);
      auto1Kin.current.speed = autoSpeed;
      auto1Kin.current.portalScale = computePortalScale(p1, 0.06);
    }
    if (auto2Ref.current) {
      auto2Ref.current.position.set(66.5, TIER_Y.MUMBAI + 0.08, THREE.MathUtils.lerp(11.0, -5.0, p2));
      auto2Ref.current.quaternion.copy(_autoQuatRev);
      auto2Kin.current.speed = autoSpeed;
      auto2Kin.current.portalScale = computePortalScale(p2, 0.06);
    }
  });

  const showMaterial = flowMode === 'material' || flowMode === 'combined';
  const showInfo = flowMode === 'info' || flowMode === 'combined';

  return (
    <group name="diegetic-flows">
      {/* Flush Asphalt Directional Lane Chevrons */}
      <group visible={showMaterial}>
        <FlushLaneArrows tStart={0.04} tEnd={uEnd} lateralOffset={1.85} count={18} color="#4ADE80" speed={0.14 * tourSpeed} />
        <FlushLaneArrows tStart={uSplit} tEnd={uEnd} lateralOffset={-2.15} reverse count={6} color="#38BDF8" speed={0.20 * tourSpeed} />
        <FlushLaneArrows tStart={0.048} tEnd={uMidc} lateralOffset={-1.85} reverse count={11} color="#F59E0B" speed={0.15 * tourSpeed} />
      </group>

      {/* Delicate ERP Light Filaments (Info / Combined ONLY) */}
      <group visible={showInfo}>
        <ErpInfoFilaments />
      </group>

      <group
        ref={reeferRef}
        onPointerOver={(e) => { e.stopPropagation(); setHoveredId('reefer'); }}
        onPointerOut={() => setHoveredId(null)}
      >
        <AnimatedVehicleRig
          assetId="AST-17"
          scale={0.78}
          isPaused={fastagBlocked}
          kinematicsRef={reeferKin}
          onClick={() => onSelectLandmark('truck', 'GPS-5°C')}
        />
        <HoverCargoBadge visible={hoveredId === 'reefer'} title="M2 Reefer · 4.9°C Prime Fruit" tone="#4ADE80" />
      </group>

      <group
        ref={normalVanRef}
        onPointerOver={(e) => { e.stopPropagation(); setHoveredId('normal'); }}
        onPointerOut={() => setHoveredId(null)}
      >
        <AnimatedVehicleRig
          assetId="AST-18"
          scale={0.74}
          kinematicsRef={normalVanKin}
          onClick={() => onSelectLandmark('truck', 'GPS-5°C')}
        />
        <HoverCargoBadge visible={hoveredId === 'normal'} title="EPS Master Boxes · 4.8°C" tone="#4ADE80" />
      </group>

      <group
        ref={b2bTruckRef}
        onPointerOver={(e) => { e.stopPropagation(); setHoveredId('b2b'); }}
        onPointerOut={() => setHoveredId(null)}
      >
        <AnimatedVehicleRig
          assetId="AST-21"
          scale={0.76}
          kinematicsRef={b2bTruckKin}
          onClick={() => onSelectLandmark('b2b_horeca', 'QR-09')}
        />
        <HoverCargoBadge visible={hoveredId === 'b2b'} title="B2B Cold Van · HoReCa Direct" tone="#4ADE80" />
      </group>

      <group
        ref={fwdScooterRef}
        onPointerOver={(e) => { e.stopPropagation(); setHoveredId('fwd-scooter'); }}
        onPointerOut={() => setHoveredId(null)}
      >
        <AnimatedVehicleRig
          assetId="AST-20"
          scale={0.95}
          isScooter
          kinematicsRef={fwdScooterKin}
          onClick={() => onSelectLandmark('b2b_horeca', 'QR-09')}
        />
        <HoverCargoBadge visible={hoveredId === 'fwd-scooter'} title="B2B Express Scooter · ColdCube 35L" tone="#38BDF8" />
      </group>

      {/* Flow A (Cyan): MIDC-Tethered Black Cold Bags returning Mumbai -> MIDC */}
      <group
        ref={flowARiderRef}
        onPointerOver={(e) => { e.stopPropagation(); setHoveredId('flowA'); }}
        onPointerOut={() => setHoveredId(null)}
      >
        <AnimatedVehicleRig
          assetId="AST-20"
          scale={0.95}
          isScooter
          kinematicsRef={flowARiderKin}
          onClick={() => onSelectLandmark('firewall', 'QR-10')}
        >
          <VoxelModel assetId="AST-14" position={[0, 1.4, -0.58]} scale={1.15} />
        </AnimatedVehicleRig>
        <HoverCargoBadge visible={hoveredId === 'flowA'} title="Flow A · Empty Black Bags → MIDC" tone="#38BDF8" />
      </group>

      {/* Flow B (Amber): Igatpuri Return Van carrying Empty 46x33 EPS & Crates MIDC -> Igatpuri */}
      <group
        ref={flowBTruckRef}
        onPointerOver={(e) => { e.stopPropagation(); setHoveredId('flowB'); }}
        onPointerOut={() => setHoveredId(null)}
      >
        <AnimatedVehicleRig
          assetId="AST-18"
          scale={0.74}
          kinematicsRef={flowBTruckKin}
          onClick={() => onSelectLandmark('return_truck', 'QR-10')}
        >
          <VoxelModel assetId="AST-10" position={[0, 2.0, 0.25]} scale={1.15} />
          <VoxelModel assetId="AST-11" position={[0, 2.0, -0.55]} scale={1.2} />
        </AnimatedVehicleRig>
        <HoverCargoBadge visible={hoveredId === 'flowB'} title="Flow B · Empty EPS & Crates → IGT" tone="#F59E0B" />
      </group>

      <group ref={auto1Ref}>
        <AnimatedVehicleRig assetId="AST-63" scale={0.95} isScooter kinematicsRef={auto1Kin} />
      </group>
      <group ref={auto2Ref}>
        <AnimatedVehicleRig assetId="AST-63" scale={0.95} isScooter kinematicsRef={auto2Kin} />
      </group>

      <AmbientHighwayTraffic tourSpeed={tourSpeed} />
    </group>
  );
};
