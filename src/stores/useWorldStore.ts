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
export type DirectorMode = 'cinema' | 'explore';
export type DirectorState =
  | 'INTRO_CLOUDS'
  | 'OVERVIEW_SWEEP'
  | 'ZONE_IDLE'
  | 'QR_GATE_CUTSCENE'
  | 'TRANSIT_CHASE_CAM'
  | 'MIDC_CUTAWAY'
  | 'DUAL_CHANNEL_DELIVERY'
  | 'REVERSE_FIREWALL_XRAY'
  | 'CHAOS_INTERRUPT';

export interface CinemaCaption {
  title: string;
  subtitle: string;
  gate?: string;
}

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

  // Cinema Director state machine
  directorMode: DirectorMode;
  directorState: DirectorState;
  gateLockedMode: boolean;
  xrayFirewallMode: boolean;
  introCompleted: boolean;
  introSeq: number;
  reeferLaunchSeq: number;
  cinemaCaption: CinemaCaption | null;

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

  // Director actions
  setDirectorMode: (mode: DirectorMode) => void;
  setDirectorState: (state: DirectorState, caption?: CinemaCaption | null) => void;
  skipIntro: () => void;
  replayIntro: () => void;
  toggleGateLockedMode: () => void;
  toggleXrayFirewall: () => void;
  startChaseCam: () => void;
  triggerReeferLaunch: () => void;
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

function milestoneToDirectorState(idx: number): { state: DirectorState; caption: CinemaCaption } {
  const z = WORLD_ZONES[idx] ?? WORLD_ZONES[0];
  if (idx === 3) {
    return {
      state: 'MIDC_CUTAWAY',
      caption: { title: 'ACT 3 · ANDHERI MIDC COLD HUB', subtitle: '2.5°C Open Dollhouse Cutaway · 4-Bucket QC & Vegibus Packing', gate: z.primaryGate },
    };
  }
  if (idx === 4) {
    return {
      state: 'DUAL_CHANNEL_DELIVERY',
      caption: { title: 'ACT 4 · MUMBAI DUAL-CHANNEL SPLIT', subtitle: 'Colaba B2B HoReCa Direct vs Bandra B2C 3PL Milk-Run & Cold RTO', gate: z.primaryGate },
    };
  }
  if (idx === 5) {
    return {
      state: 'REVERSE_FIREWALL_XRAY',
      caption: { title: 'ZERO-MIXING REVERSE FIREWALL X-RAY', subtitle: '-18.0°C Frozen Annex · Flow A Cyan (MIDC) vs Flow B Amber (Igatpuri)', gate: 'QR-10' },
    };
  }
  if (idx === 2) {
    return {
      state: 'ZONE_IDLE',
      caption: { title: 'ACT 2 · KASARA GHAT EXPRESS CORRIDOR', subtitle: 'Samruddhi Tunnel & Sahyadri Monsoon Gorge · ≤ 5.0°C Reefer Transit', gate: z.primaryGate },
    };
  }
  if (idx === 1) {
    return {
      state: 'ZONE_IDLE',
      caption: { title: 'ACT 1 · FARM HANDOVER & PRE-COOL', subtitle: '≤ 4.5°C Pre-Cool Chamber · QR-04 FASTag > ₹1,000 Dispatch Check', gate: z.primaryGate },
    };
  }
  return {
    state: 'ZONE_IDLE',
    caption: { title: 'ACT 1 · IGATPURI HIGHLANDS (OUTSIDE CUSTODY)', subtitle: 'HiMedia Hydroponic Polyhouses → M²Labo Custody Starts at AST-55 Arch', gate: z.primaryGate },
  };
}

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

  directorMode: 'cinema',
  directorState: 'INTRO_CLOUDS',
  gateLockedMode: false,
  xrayFirewallMode: false,
  introCompleted: false,
  introSeq: 1,
  reeferLaunchSeq: 0,
  cinemaCaption: {
    title: 'M²LABO BHARAT · ICHIGO® DIGITAL TWIN',
    subtitle: 'Descending over the Sahyadri Cold-Chain Corridor · Igatpuri to Mumbai',
  },

  setPlayMode: (mode) =>
    set((s) => ({
      playMode: mode,
      directorMode: mode === 'thirdPerson' || mode === 'firstPerson' ? 'explore' : s.directorMode,
      directorState:
        mode === 'overview'
          ? 'OVERVIEW_SWEEP'
          : mode === 'journey'
            ? milestoneToDirectorState(s.activeMilestone).state
            : 'ZONE_IDLE',
      introCompleted: true,
      isAutoPlaying: mode === 'journey' ? s.isAutoPlaying : false,
      activeQrScan: mode === 'thirdPerson' ? s.activeQrScan : null,
      cameraFocusOverride: null,
      resetSignal: s.resetSignal + 1,
    })),

  setFlowMode: (flowMode) => set({ flowMode }),

  setTimeOfDay: (timeOfDay) => set({ timeOfDay }),

  selectMilestone: (index, banner) => {
    const clamped = ((index % WORLD_ZONES.length) + WORLD_ZONES.length) % WORLD_ZONES.length;
    const mapped = milestoneToDirectorState(clamped);
    set((s) => ({
      activeMilestone: clamped,
      introCompleted: true,
      directorState: mapped.state,
      xrayFirewallMode: clamped === 5 ? true : false,
      cinemaCaption: mapped.caption,
      playMode: s.playMode === 'thirdPerson' || s.playMode === 'firstPerson' ? s.playMode : 'journey',
      cameraFocusOverride: null,
      activeQrScan: null,
      lastScanBanner: banner ?? null,
    }));
  },

  toggleAutoPlay: () =>
    set((s) => ({
      introCompleted: true,
      isAutoPlaying: !s.isAutoPlaying,
      playMode: !s.isAutoPlaying ? 'journey' : s.playMode,
      directorState: !s.isAutoPlaying ? milestoneToDirectorState(s.activeMilestone).state : s.directorState,
    })),

  toggleTourSpeed: () => set((s) => ({ tourSpeed: s.tourSpeed === 1 ? 2 : 1 })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),

  cycleChaosScenario: () => {
    const cur = get().chaosScenario;
    const next = CHAOS_CYCLE[(CHAOS_CYCLE.indexOf(cur) + 1) % CHAOS_CYCLE.length];
    set((s) => ({
      chaosScenario: next,
      introCompleted: true,
      directorState: next === 'none' ? milestoneToDirectorState(s.activeMilestone).state : 'CHAOS_INTERRUPT',
      xrayFirewallMode: next === 'reverse_mix' ? true : s.xrayFirewallMode,
      cinemaCaption:
        next === 'none'
          ? null
          : { title: 'CHAOS SCENARIO ACTIVE', subtitle: CHAOS_LABELS[next], gate: 'SSOT GATE' },
      lastScanBanner: next === 'none' ? 'Chaos Simulator Cleared — Nominal Cold Chain' : CHAOS_LABELS[next],
    }));
  },

  setChaosScenario: (chaosScenario) =>
    set((s) => ({
      chaosScenario,
      introCompleted: true,
      directorState: chaosScenario === 'none' ? milestoneToDirectorState(s.activeMilestone).state : 'CHAOS_INTERRUPT',
      xrayFirewallMode: chaosScenario === 'reverse_mix' ? true : s.xrayFirewallMode,
      cinemaCaption:
        chaosScenario === 'none'
          ? null
          : { title: 'CHAOS SCENARIO ACTIVE', subtitle: CHAOS_LABELS[chaosScenario], gate: 'SSOT GATE' },
      lastScanBanner: chaosScenario === 'none' ? 'Chaos Cleared' : CHAOS_LABELS[chaosScenario],
    })),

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
      introCompleted: true,
      directorState: 'QR_GATE_CUTSCENE',
      showPresentationQR: false,
      cameraFocusOverride: null,
      activeMilestone: station.milestoneIndex,
      activeQrScan: {
        stationId: station.id,
        gateCode: station.gateCode,
        seq: (s.activeQrScan?.seq ?? 0) + 1,
      },
      cinemaCaption: {
        title: `CHECKPOINT ${station.gateCode} · PHONE SCAN`,
        subtitle: `Field Operator verifying cold-chain custody with AST-76 scanner…`,
        gate: station.gateCode,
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
      reeferLaunchSeq: gateCode === 'QR-04' ? s.reeferLaunchSeq + 1 : s.reeferLaunchSeq,
      cinemaCaption: {
        title: `${gateCode} VERIFIED · ALL-CLEAR DISPATCH`,
        subtitle: station.badgeText,
        gate: gateCode,
      },
      lastScanBanner: station.badgeText,
    }));
  },

  cancelQrScan: () => set({ activeQrScan: null }),

  focusCameraAt: (pos, target) =>
    set((s) => ({
      playMode: 'journey',
      isAutoPlaying: false,
      introCompleted: true,
      activeQrScan: null,
      cameraFocusOverride: {
        pos,
        target,
        seq: (s.cameraFocusOverride?.seq ?? 0) + 1,
      },
    })),

  setDirectorMode: (directorMode) =>
    set((s) => ({
      directorMode,
      introCompleted: true,
      playMode: directorMode === 'cinema' ? 'overview' : s.playMode,
      directorState: directorMode === 'cinema' ? 'OVERVIEW_SWEEP' : 'ZONE_IDLE',
      activeQrScan: directorMode === 'cinema' ? null : s.activeQrScan,
    })),

  setDirectorState: (directorState, caption) =>
    set((s) => ({
      directorState,
      introCompleted: directorState === 'INTRO_CLOUDS' ? false : true,
      cinemaCaption: caption !== undefined ? caption : s.cinemaCaption,
    })),

  skipIntro: () =>
    set((s) => {
      if (s.introCompleted && s.directorState !== 'INTRO_CLOUDS') return s;
      return {
        introCompleted: true,
        directorState: 'OVERVIEW_SWEEP',
        playMode: 'overview',
        cinemaCaption: null,
      };
    }),

  replayIntro: () =>
    set((s) => ({
      introCompleted: false,
      introSeq: s.introSeq + 1,
      directorMode: 'cinema',
      directorState: 'INTRO_CLOUDS',
      playMode: 'overview',
      activeQrScan: null,
      cameraFocusOverride: null,
      isAutoPlaying: false,
      xrayFirewallMode: false,
      cinemaCaption: {
        title: 'M²LABO BHARAT · ICHIGO® DIGITAL TWIN',
        subtitle: 'Descending over the Sahyadri Cold-Chain Corridor · Igatpuri to Mumbai',
      },
    })),

  toggleGateLockedMode: () => set((s) => ({ gateLockedMode: !s.gateLockedMode })),

  toggleXrayFirewall: () =>
    set((s) => {
      const next = !s.xrayFirewallMode;
      return {
        xrayFirewallMode: next,
        introCompleted: true,
        playMode: 'journey',
        activeMilestone: 5,
        lastScanBanner: null,
        directorState: next ? 'REVERSE_FIREWALL_XRAY' : 'MIDC_CUTAWAY',
        flowMode: next ? 'combined' : s.flowMode,
        cinemaCaption: next
          ? {
              title: 'REVERSE FIREWALL X-RAY · ZERO-MIXING',
              subtitle: 'AST-53 (-18.0°C Flow B Amber) strictly isolated from AST-28 (2.5°C Flow A Cyan)',
              gate: 'QR-10',
            }
          : null,
      };
    }),

  startChaseCam: () =>
    set({
      introCompleted: true,
      directorMode: 'cinema',
      directorState: 'TRANSIT_CHASE_CAM',
      playMode: 'journey',
      activeMilestone: 2,
      activeQrScan: null,
      cameraFocusOverride: null,
      xrayFirewallMode: false,
      lastScanBanner: null,
      cinemaCaption: {
        title: 'KASARA GHAT CHASE-CAM · 5.0°C TRANSIT',
        subtitle: 'Tracking AST-17 M2 Reefer down the Samruddhi Ghat Viaduct past Sahyadri Waterfall',
        gate: 'GPS-5°C',
      },
    }),

  triggerReeferLaunch: () =>
    set((s) => ({
      reeferLaunchSeq: s.reeferLaunchSeq + 1,
      lastScanBanner: 'AST-17 Reefer Launched through Igatpuri QR-04 Boom Gate!',
    })),
}));

if (typeof window !== 'undefined') {
  (window as unknown as { __m2Store?: typeof useWorldStore }).__m2Store = useWorldStore;
}
