import React, { Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, AdaptiveEvents, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { SupplyChainWorld } from '@/scene/SupplyChainWorld';
import { CameraAndPlayerRig } from '@/scene/gameplay/CameraAndPlayerRig';
import { PostProcessing } from '@/scene/effects/PostProcessing';
import { GlassHUD } from '@/components/hud/GlassHUD';
import { MobileScanView } from '@/components/MobileScanView';
import { OVERVIEW_CAMERA, WORLD_ZONES } from '@/data/worldLayout';
import { LIVE_REEFER_POSE } from '@/scene/core/FleetTelemetryRef';
import { useWorldStore } from '@/stores/useWorldStore';
import { soundEngine } from '@/audio/SoundEngine';

function getUrlParams() {
  if (typeof window === 'undefined') return { mode: null, room: 'ICHIGO' };
  const params = new URLSearchParams(window.location.search);
  return {
    mode: params.get('mode'),
    room: (params.get('room') || 'ICHIGO').toUpperCase(),
  };
}

/**
 * Single React Island mounted via Astro `client:only="react"` (Zero SSR WebGL errors).
 * Shares one Zustand store across <Canvas> and <GlassHUD>.
 */
export const WorldExperience: React.FC = () => {
  const { mode, room } = useMemo(() => getUrlParams(), []);

  if (mode === 'scan') {
    return <MobileScanView roomCode={room} />;
  }

  return <OpenWorldIsland roomCode={room} />;
};

const OpenWorldIsland: React.FC<{ roomCode: string }> = ({ roomCode }) => {
  const playMode = useWorldStore((s) => s.playMode);
  const flowMode = useWorldStore((s) => s.flowMode);
  const activeMilestone = useWorldStore((s) => s.activeMilestone);
  const isAutoPlaying = useWorldStore((s) => s.isAutoPlaying);
  const tourSpeed = useWorldStore((s) => s.tourSpeed);
  const showLabels = useWorldStore((s) => s.showLabels);
  const chaosScenario = useWorldStore((s) => s.chaosScenario);
  const cinemaMode = useWorldStore((s) => s.cinemaMode);
  const returnBoost = useWorldStore((s) => s.returnBoost);
  const audioEnabled = useWorldStore((s) => s.audioEnabled);

  const selectMilestone = useWorldStore((s) => s.selectMilestone);
  const setPlayMode = useWorldStore((s) => s.setPlayMode);
  const toggleAutoPlay = useWorldStore((s) => s.toggleAutoPlay);
  const toggleCinemaMode = useWorldStore((s) => s.toggleCinemaMode);
  const closeInspector = useWorldStore((s) => s.closeInspector);
  const selectLandmark = useWorldStore((s) => s.selectLandmark);
  const setBanner = useWorldStore((s) => s.setBanner);
  const setHighQualityPost = useWorldStore((s) => s.setHighQualityPost);

  const lastSeqRef = useRef(0);

  // Sync adaptive spatial audio frequency when zone changes
  useEffect(() => {
    if (audioEnabled) soundEngine.setZone(activeMilestone);
  }, [activeMilestone, audioEnabled]);

  // Unhurried Event-Driven Cinema Auto-Play Loop (Zero artificial 4.8s cuts!)
  useEffect(() => {
    if (!isAutoPlaying) return;
    let cancelled = false;
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        cleanupTimers.push(id);
      });
    const cleanupTimers: number[] = [];

    const runDirectorCycle = async () => {
      const store = useWorldStore.getState();
      if (store.inspector) store.closeInspector();

      while (!cancelled) {
        const speed = useWorldStore.getState().tourSpeed || 1;
        const waitScaled = (baseMs: number) => sleep(Math.round(baseMs / speed));

        // Act 1A: Igatpuri Farm & Intake Conveyor (01)
        useWorldStore.getState().selectMilestone(0);
        await waitScaled(6500);
        if (cancelled) break;

        // Act 1B: Pre-Cool & QR-04 Gate Launch (walks, scans, waves all-clear, auto-triggers Ghat Chase-Cam)
        useWorldStore.getState().selectMilestone(1);
        await waitScaled(4500);
        if (cancelled) break;

        useWorldStore.getState().startQrScan('QR-04');
        await sleep(3400);
        if (cancelled) break;

        // Act 2: Full Kasara Ghat Chase-Cam tracking AST-17 until it nears MIDC (u >= 0.48)
        useWorldStore.getState().startChaseCam();
        const chaseDeadline = Date.now() + Math.round(24000 / speed);
        while (!cancelled && Date.now() < chaseDeadline) {
          if (LIVE_REEFER_POSE.initialized && LIVE_REEFER_POSE.u >= 0.48) break;
          await sleep(320);
        }
        if (cancelled) break;

        // Act 3: Unobstructed Andheri MIDC Cutaway Conveyors & 4-Bucket Sorting (15s at 1x)
        useWorldStore.getState().selectMilestone(3);
        await waitScaled(15000);
        if (cancelled) break;

        // Act 4: Rebuilt Spacious Mumbai Colaba B2B & Bandra B2C Deliveries (16s at 1x)
        useWorldStore.getState().selectMilestone(4);
        await waitScaled(16000);
        if (cancelled) break;

        // Act 5: True Dark-Slate Thermal X-Ray & Reverse Firewall Mode (12s at 1x)
        useWorldStore.getState().selectMilestone(5);
        await waitScaled(12000);
        if (cancelled) break;
      }
    };

    runDirectorCycle();

    return () => {
      cancelled = true;
      cleanupTimers.forEach((id) => window.clearTimeout(id));
    };
  }, [isAutoPlaying]);

  // Presentation Mode mobile QR sync (BroadcastChannel + Astro server API)
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('m2labo-presentation');
      channel.onmessage = (ev) => {
        const msg = ev.data;
        if (msg?.type === 'ADVANCE_MILESTONE' && msg.room === roomCode) {
          soundEngine.playQrChime();
          selectMilestone(msg.milestoneIndex, `Mobile QR Scan (${msg.gate}) → ${WORLD_ZONES[msg.milestoneIndex]?.zoneLabel}`);
        }
      };
    } catch {
      // ignore
    }

    const poll = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/presentation/state?room=${encodeURIComponent(roomCode)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data.seq === 'number' && data.seq > lastSeqRef.current) {
          lastSeqRef.current = data.seq;
          soundEngine.playQrChime();
          selectMilestone(data.milestoneIndex, `Mobile QR Scan (${data.lastGate}) → ${WORLD_ZONES[data.milestoneIndex]?.zoneLabel}`);
        }
      } catch {
        // ignore offline
      }
    }, 1500);

    return () => {
      channel?.close();
      window.clearInterval(poll);
    };
  }, [roomCode, selectMilestone]);

  // Keyboard shortcuts: 1-6 zones, Space tour, R overview, H cinema mode, Esc close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key >= '1' && e.key <= '6') {
        selectMilestone(Number(e.key) - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        toggleAutoPlay();
      } else if (e.key.toLowerCase() === 'r') {
        setPlayMode('overview');
      } else if (e.key.toLowerCase() === 'h') {
        toggleCinemaMode();
      } else if (e.key === 'Escape') {
        closeInspector();
        useWorldStore.setState({
          showPresentationQR: false,
          showMilestoneAtlas: false,
          showWorldGuide: false,
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectMilestone, toggleAutoPlay, setPlayMode, toggleCinemaMode, closeInspector]);

  const handleSimulateScanAdvance = useCallback(() => {
    const cur = useWorldStore.getState().activeMilestone;
    const mode = useWorldStore.getState().playMode;
    const next = mode === 'overview' ? 0 : (cur + 1) % WORLD_ZONES.length;
    soundEngine.playQrChime();
    selectMilestone(next, `QR Scan Verified → ${WORLD_ZONES[next].zoneLabel} (${WORLD_ZONES[next].primaryGate})`);
    window.setTimeout(() => setBanner(null), 3400);
  }, [selectMilestone, setBanner]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#C7E5FC]">
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{
          position: OVERVIEW_CAMERA.pos,
          fov: 38,
          near: 0.5,
          far: 380,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <AdaptiveDpr pixelated />
        <AdaptiveEvents />
        <PerformanceMonitor
          onDecline={() => setHighQualityPost(false)}
          onIncline={() => setHighQualityPost(true)}
        />

        <Suspense fallback={null}>
          <SupplyChainWorld
            activeMilestone={activeMilestone}
            midcCutaway={true}
            showLabels={showLabels && !cinemaMode}
            flowMode={flowMode}
            chaosMode={chaosScenario !== 'none'}
            returnBoost={returnBoost}
            tourSpeed={tourSpeed}
            onSelectLandmark={selectLandmark}
          />
          <CameraAndPlayerRig />
          <PostProcessing />
        </Suspense>
      </Canvas>

      <GlassHUD roomCode={roomCode} onSimulateScanAdvance={handleSimulateScanAdvance} />
    </div>
  );
};

export default WorldExperience;
