import { create } from 'zustand';
import {
  buildInspectorTarget,
  WORLD_ZONES,
  type FlowViewMode,
  type InspectorTarget,
  type LandmarkKind,
} from '@/data/worldLayout';

import { resolveQrStation } from '@/data/qrStations';

export type PlayMode = 'journey' | 'thirdPerson' | 'firstPerson' | 'overview';
export type TimeOfDay = 'dawn' | 'morning' | 'midday' | 'sunset';
export type ChaosScenario = 'none' | 'ghat_jam' | 'precool_breach' | 'fastag_hold' | 'reverse_mix' | 'b2c_absent';

export interface ActiveQrScan {
  stationId: string;
  gateCode: string;
  seq: number;
}

export interface CameraFocusOverride {
  pos: [number, number, number];
  target: [number, number, number];
  seq: number;
}

interface WorldState {
  playMode: PlayMode;
  flowMode: FlowViewMode;
  timeOfDay: TimeOfDay;
  activeMilestone: number;
  resetSignal: number;
  isAutoPlaying: boolean;
  tourSpeed: number;
  showLabels: boolean;
  chaosScenario: ChaosScenario;
  cinemaMode: boolean;
  audioEnabled: boolean;
  audioVolume: number;
  highQualityPost: boolean;
  inspector: InspectorTarget | null;
  showPresentationQR: boolean;
  returnBoost: number;
  lastScanBanner: string | null;
  playerWorldPos: [number, number, number];
  activeQrScan: ActiveQrScan | null;
  verifiedGates: Record<string, number>;
  cameraFocusOverride: CameraFocusOverride | null;

  setPlayMode: (mode: PlayMode) => void;
  setFlowMode: (mode: FlowViewMode) => void;
  setTimeOfDay: (tod: TimeOfDay) => void;
  selectMilestone: (index: number, banner?: string) => void;
  toggleAutoPlay: () => void;
  toggleTourSpeed: () => void;
  toggleLabels: () => void;
  cycleChaosScenario: () => void;
  setChaosScenario: (c: ChaosScenario) => void;
  toggleCinemaMode: () => void;
  toggleAudio: () => void;
  setHighQualityPost: (v: boolean) => void;
  selectLandmark: (kind: LandmarkKind, gateCode?: string) => void;
  closeInspector: () => void;
  togglePresentationQR: () => void;
  boostFlowB: () => void;
  setBanner: (msg: string | null) => void;
  setPlayerWorldPos: (pos: [number, number, number]) => void;
  startQrScan: (stationOrGate: string) => void;
  completeQrScan: (stationId: string, gateCode: string) => void;
  cancelQrScan: () => void;
  focusCameraAt: (pos: [number, number, number], target: [number, number, number]) => void;
}

const CHAOS_CYCLE: ChaosScenario[] = ['none', 'ghat_jam', 'precool_breach', 'fastag_hold', 'reverse_mix', 'b2c_absent'];

export const CHAOS_LABELS: Record<ChaosScenario, string> = {
  none: 'Nominal',
  ghat_jam: 'EXC-15: Kasara Ghat Jam + Rescue Reefer (AST-19)',
  precool_breach: 'EXC-07: Pre-Cool > 4.5°C Hard Block',
  fastag_hold: 'EXC-09: Igatpuri Exit Gate BLOCKED — FASTag ≤ ₹1,000 (QR-04)',
  reverse_mix: 'EXC-26: Flow A / Flow B Firewall Alert',
  b2c_absent: 'EXC-21: B2C Customer Absent — Zero Doorstep Abandonment → Cold RTO',
};

export const useWorldStore = create<WorldState>((set, get) => ({
  playMode: 'overview',
  flowMode: 'combined',
  timeOfDay: 'morning',
  activeMilestone: 0,
  resetSignal: 0,
  isAutoPlaying: false,
  tourSpeed: 1,
  showLabels: true,
  chaosScenario: 'none',
  cinemaMode: false,
  audioEnabled: false,
  audioVolume: 0.35,
  highQualityPost: true,
  inspector: null,
  showPresentationQR: false,
  returnBoost: 0,
  lastScanBanner: null,
  playerWorldPos: [16, 3.05, 5.2],
  activeQrScan: null,
  verifiedGates: {},
  cameraFocusOverride: null,

  setPlayMode: (mode) =>
    set((s) => ({
      playMode: mode,
      isAutoPlaying: mode === 'journey' ? s.isAutoPlaying : false,
      activeQrScan: mode === 'thirdPerson' ? s.activeQrScan : null,
      cameraFocusOverride: null,
      resetSignal: s.resetSignal + 1,
    })),

  setFlowMode: (flowMode) => set({ flowMode }),

  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),

  selectMilestone: (index, banner) => {
    const clamped = ((index % WORLD_ZONES.length) + WORLD_ZONES.length) % WORLD_ZONES.length;
    set((s) => ({
      activeMilestone: clamped,
      playMode: s.playMode === 'thirdPerson' || s.playMode === 'firstPerson' ? s.playMode : 'journey',
      cameraFocusOverride: null,
      activeQrScan: null,
      lastScanBanner: banner ?? s.lastScanBanner,
    }));
  },

  toggleAutoPlay: () =>
    set((s) => ({
      isAutoPlaying: !s.isAutoPlaying,
      playMode: !s.isAutoPlaying ? 'journey' : s.playMode,
    })),

  toggleTourSpeed: () => set((s) => ({ tourSpeed: s.tourSpeed === 1 ? 2 : 1 })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),

  cycleChaosScenario: () => {
    const cur = get().chaosScenario;
    const next = CHAOS_CYCLE[(CHAOS_CYCLE.indexOf(cur) + 1) % CHAOS_CYCLE.length];
    set({
      chaosScenario: next,
      lastScanBanner: next === 'none' ? 'Chaos Simulator Cleared — Nominal Cold Chain' : CHAOS_LABELS[next],
    });
  },

  setChaosScenario: (chaosScenario) =>
    set({
      chaosScenario,
      lastScanBanner: chaosScenario === 'none' ? 'Chaos Cleared' : CHAOS_LABELS[chaosScenario],
    }),

  toggleCinemaMode: () => set((s) => ({ cinemaMode: !s.cinemaMode })),
  toggleAudio: () => set((s) => ({ audioEnabled: !s.audioEnabled })),
  setHighQualityPost: (highQualityPost) => set({ highQualityPost }),

  selectLandmark: (kind, gateCode) =>
    set((s) => ({
      showPresentationQR: false,
      inspector: buildInspectorTarget(kind, gateCode),
      returnBoost: kind === 'return_truck' ? s.returnBoost + 1 : s.returnBoost,
    })),

  closeInspector: () => set({ inspector: null }),

  togglePresentationQR: () =>
    set((s) => ({
      showPresentationQR: !s.showPresentationQR,
      inspector: !s.showPresentationQR ? null : s.inspector,
    })),

  boostFlowB: () =>
    set((s) => ({
      returnBoost: s.returnBoost + 1,
      lastScanBanner: 'Flow B Convoy Boosted: Empty 46×33 EPS & Crates → Igatpuri',
    })),

  setBanner: (lastScanBanner) => set({ lastScanBanner }),
  setPlayerWorldPos: (playerWorldPos) => set({ playerWorldPos }),

  startQrScan: (stationOrGate) => {
    const station = resolveQrStation(stationOrGate);
    set((s) => ({
      playMode: 'thirdPerson',
      isAutoPlaying: false,
      showPresentationQR: false,
      cameraFocusOverride: null,
      activeMilestone: station.milestoneIndex,
      activeQrScan: {
        stationId: station.id,
        gateCode: station.gateCode,
        seq: (s.activeQrScan?.seq ?? 0) + 1,
      },
      lastScanBanner: `Operator walking to ${station.id} to scan QR…`,
    }));
  },

  completeQrScan: (stationId, gateCode) => {
    const station = resolveQrStation(stationId);
    set((s) => ({
      verifiedGates: {
        ...s.verifiedGates,
        [gateCode]: Date.now(),
        [stationId]: Date.now(),
      },
      activeMilestone: station.milestoneIndex,
      inspector: buildInspectorTarget(station.landmarkKind, gateCode),
      returnBoost: gateCode === 'QR-10' ? s.returnBoost + 1 : s.returnBoost,
      lastScanBanner: station.badgeText,
    }));
  },

  cancelQrScan: () => set({ activeQrScan: null }),

  focusCameraAt: (pos, target) =>
    set((s) => ({
      playMode: 'journey',
      isAutoPlaying: false,
      activeQrScan: null,
      cameraFocusOverride: {
        pos,
        target,
        seq: (s.cameraFocusOverride?.seq ?? 0) + 1,
      },
    })),
}));

if (typeof window !== 'undefined') {
  (window as unknown as { __m2Store?: typeof useWorldStore }).__m2Store = useWorldStore;
}
