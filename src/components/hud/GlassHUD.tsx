import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Play,
  Pause,
  QrCode,
  Eye,
  EyeSlash,
  Warning,
  X,
  CheckCircle,
  ShieldCheck,
  ArrowsClockwise,
  Tag,
  SpeakerHigh,
  SpeakerSlash,
  SunHorizon,
  Sun,
  SunDim,
  MoonStars,
  SlidersHorizontal,
  FilmStrip,
  Compass,
  VideoCamera,
  Lock,
  LockOpen,
  SkipForward,
  Sparkle,
  Question,
  MapPin,
} from '@phosphor-icons/react';
import { WORLD_ZONES, type FlowViewMode } from '@/data/worldLayout';
import { SSOT } from '@/data/ssot';
import {
  useWorldStore,
  type PlayMode,
  type TimeOfDay,
  CHAOS_LABELS,
} from '@/stores/useWorldStore';
import { soundEngine } from '@/audio/SoundEngine';
import { MilestoneAtlasDrawer } from './MilestoneAtlasDrawer';
import { WorldGuideModal } from './WorldGuideModal';

interface GlassHUDProps {
  roomCode: string;
  onSimulateScanAdvance: () => void;
}

const TONE_CHIP: Record<string, string> = {
  green: 'bg-emerald-950/10 text-emerald-950 border-emerald-900/20',
  red: 'bg-rose-950/10 text-rose-900 border-rose-900/20',
  blue: 'bg-sky-950/10 text-sky-950 border-sky-900/20',
  amber: 'bg-amber-950/10 text-amber-950 border-amber-900/20',
};

const TOD_OPTIONS: Array<{ id: TimeOfDay; label: string; icon: React.ReactNode }> = [
  { id: 'dawn', label: 'Dawn', icon: <SunHorizon size={14} weight="bold" /> },
  { id: 'morning', label: 'Morning', icon: <Sun size={14} weight="bold" /> },
  { id: 'midday', label: 'Midday', icon: <SunDim size={14} weight="bold" /> },
  { id: 'sunset', label: 'Sunset', icon: <MoonStars size={14} weight="bold" /> },
];

const SHORT_STAGE_LABELS = ['Farm', 'Pre-Cool', 'Ghat', 'MIDC', 'Mumbai', 'Annex'];

export const GlassHUD: React.FC<GlassHUDProps> = ({ roomCode, onSimulateScanAdvance }) => {
  const [showTodMenu, setShowTodMenu] = useState(false);
  const [showDirectorDrawer, setShowDirectorDrawer] = useState(false);
  const [showTelemetryDrawer, setShowTelemetryDrawer] = useState(false);

  const playMode = useWorldStore((s) => s.playMode);
  const flowMode = useWorldStore((s) => s.flowMode);
  const timeOfDay = useWorldStore((s) => s.timeOfDay);
  const activeMilestone = useWorldStore((s) => s.activeMilestone);
  const isAutoPlaying = useWorldStore((s) => s.isAutoPlaying);
  const tourSpeed = useWorldStore((s) => s.tourSpeed);
  const showLabels = useWorldStore((s) => s.showLabels);
  const chaosScenario = useWorldStore((s) => s.chaosScenario);
  const cinemaMode = useWorldStore((s) => s.cinemaMode);
  const audioEnabled = useWorldStore((s) => s.audioEnabled);
  const inspector = useWorldStore((s) => s.inspector);
  const showPresentationQR = useWorldStore((s) => s.showPresentationQR);
  const lastScanBanner = useWorldStore((s) => s.lastScanBanner);
  const verifiedGates = useWorldStore((s) => s.verifiedGates);
  const directorMode = useWorldStore((s) => s.directorMode);
  const directorState = useWorldStore((s) => s.directorState);
  const gateLockedMode = useWorldStore((s) => s.gateLockedMode);
  const xrayFirewallMode = useWorldStore((s) => s.xrayFirewallMode);
  const cinemaCaption = useWorldStore((s) => s.cinemaCaption);
  const hoveredTooltip = useWorldStore((s) => s.hoveredTooltip);
  const showMilestoneAtlas = useWorldStore((s) => s.showMilestoneAtlas);
  const showWorldGuide = useWorldStore((s) => s.showWorldGuide);

  const setPlayMode = useWorldStore((s) => s.setPlayMode);
  const setFlowMode = useWorldStore((s) => s.setFlowMode);
  const setTimeOfDay = useWorldStore((s) => s.setTimeOfDay);
  const selectMilestone = useWorldStore((s) => s.selectMilestone);
  const toggleAutoPlay = useWorldStore((s) => s.toggleAutoPlay);
  const toggleTourSpeed = useWorldStore((s) => s.toggleTourSpeed);
  const toggleLabels = useWorldStore((s) => s.toggleLabels);
  const cycleChaosScenario = useWorldStore((s) => s.cycleChaosScenario);
  const toggleCinemaMode = useWorldStore((s) => s.toggleCinemaMode);
  const toggleAudio = useWorldStore((s) => s.toggleAudio);
  const closeInspector = useWorldStore((s) => s.closeInspector);
  const togglePresentationQR = useWorldStore((s) => s.togglePresentationQR);
  const boostFlowB = useWorldStore((s) => s.boostFlowB);
  const startQrScan = useWorldStore((s) => s.startQrScan);
  const setDirectorMode = useWorldStore((s) => s.setDirectorMode);
  const skipIntro = useWorldStore((s) => s.skipIntro);
  const replayIntro = useWorldStore((s) => s.replayIntro);
  const toggleGateLockedMode = useWorldStore((s) => s.toggleGateLockedMode);
  const toggleXrayFirewall = useWorldStore((s) => s.toggleXrayFirewall);
  const startChaseCam = useWorldStore((s) => s.startChaseCam);
  const toggleMilestoneAtlas = useWorldStore((s) => s.toggleMilestoneAtlas);
  const toggleWorldGuide = useWorldStore((s) => s.toggleWorldGuide);

  const currentZone = WORLD_ZONES[activeMilestone] ?? WORLD_ZONES[0];
  const scanUrl = typeof window !== 'undefined' ? `${window.location.origin}/?mode=scan&room=${roomCode}` : '';
  const progressPct = Math.round(((activeMilestone + 1) / WORLD_ZONES.length) * 100);
  const currentTod = TOD_OPTIONS.find((t) => t.id === timeOfDay) ?? TOD_OPTIONS[1];
  const isGateVerified = !!verifiedGates[currentZone.primaryGate];

  const isCutsceneLetterbox =
    directorState === 'INTRO_CLOUDS' ||
    directorState === 'QR_GATE_CUTSCENE' ||
    directorState === 'TRANSIT_CHASE_CAM' ||
    directorState === 'REVERSE_FIREWALL_XRAY';

  const handleToggleAudio = () => {
    toggleAudio();
    if (!audioEnabled) soundEngine.start(activeMilestone);
    else soundEngine.stop();
  };

  if (cinemaMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-end p-4">
        <button
          type="button"
          onClick={toggleCinemaMode}
          className="pointer-events-auto vision-glass-dark rounded-full px-3.5 py-2 text-xs font-semibold flex items-center gap-2 cursor-pointer hover:scale-105 transition focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
        >
          <Eye size={14} weight="bold" />
          Show HUD (H)
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Subtle 4vh Cinema Letterbox Bars during active director sequences */}
      <div
        className={`cinema-bar-transition pointer-events-none fixed top-0 inset-x-0 bg-black/80 transition-all duration-500 ${
          isCutsceneLetterbox ? 'h-5 opacity-100' : 'h-0 opacity-0'
        }`}
      />
      <div
        className={`cinema-bar-transition pointer-events-none fixed bottom-0 inset-x-0 bg-black/80 transition-all duration-500 ${
          isCutsceneLetterbox ? 'h-5 opacity-100' : 'h-0 opacity-0'
        }`}
      />

      {/* TOP PERIMETER — Slim Brand + Cinema/Explore (Left) & Mood + Pair Phone (Right) */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-5 pt-3 sm:pt-4">
        {/* TOP-LEFT SINGLE PILL */}
        <div className="pointer-events-auto vision-glass-dark rounded-full px-2.5 py-1.5 flex items-center gap-2.5">
          <div className="flex items-center gap-2 pl-0.5 pr-2 border-r border-white/15">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#D63333] text-white text-xs shadow-sm">
              🍓
            </span>
            <span className="font-display font-bold text-xs tracking-tight text-white whitespace-nowrap">
              M²Labo Bharat <span className="text-white/55 font-normal">·</span>{' '}
              <span className="text-[#4ADE80] font-semibold">ICHIGO</span>
            </span>
          </div>

          <div className="inline-flex rounded-full bg-white/10 p-0.5" role="group" aria-label="Experience mode">
            <button
              type="button"
              onClick={() => setDirectorMode('cinema')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
                directorMode === 'cinema' ? 'bg-white text-slate-950 shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              <FilmStrip size={12} weight="bold" />
              Cinema
            </button>
            <button
              type="button"
              onClick={() => {
                setDirectorMode('explore');
                if (playMode === 'overview') setPlayMode('thirdPerson');
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
                directorMode === 'explore' ? 'bg-[#4ADE80] text-[#0F1E17] shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              <Compass size={12} weight="bold" />
              Explore
            </button>
          </div>

          {directorMode === 'explore' && (
            <div className="inline-flex rounded-full bg-white/10 p-0.5 border-l border-white/10" role="group" aria-label="Camera mode">
              {(
                [
                  ['overview', 'Orbit'],
                  ['thirdPerson', '3rd'],
                  ['firstPerson', '1st'],
                ] as Array<[PlayMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPlayMode(mode)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
                    playMode === mode ? 'bg-white text-slate-950' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* TOP-RIGHT SINGLE CLUSTER: Time-of-Day Popover + Pair Phone */}
        <div className="pointer-events-auto relative flex items-center gap-2">
          {directorState === 'INTRO_CLOUDS' && (
            <button
              type="button"
              onClick={skipIntro}
              className="vision-glass-dark rounded-full px-3 py-1.5 text-[11px] font-semibold flex items-center gap-1.5 hover:bg-white/20 cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
            >
              <SkipForward size={13} weight="fill" />
              Skip Intro
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowTodMenu((v) => !v);
              setShowDirectorDrawer(false);
            }}
            className="vision-glass-dark rounded-full w-9 h-9 flex items-center justify-center text-amber-300 hover:bg-white/15 cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
            title={`Lighting: ${currentTod.label}`}
            aria-label="Time of day"
          >
            {currentTod.icon}
          </button>

          {showTodMenu && (
            <div className="absolute right-28 top-11 vision-glass-dark rounded-2xl p-1.5 flex items-center gap-1 shadow-xl">
              {TOD_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTimeOfDay(t.id);
                    setShowTodMenu(false);
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition ${
                    timeOfDay === t.id ? 'bg-amber-500 text-slate-950' : 'text-white/85 hover:bg-white/15'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setShowTodMenu(false);
              setShowDirectorDrawer(false);
              setShowTelemetryDrawer(false);
              toggleWorldGuide();
            }}
            className={`vision-glass-dark rounded-full w-9 h-9 flex items-center justify-center cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
              showWorldGuide ? 'ring-2 ring-[#4ADE80] text-[#4ADE80]' : 'text-white/90 hover:bg-white/15'
            }`}
            title="World Guide & Shortcuts (?)"
            aria-label="World Guide"
          >
            <Question size={16} weight="bold" />
          </button>

          <button
            type="button"
            onClick={togglePresentationQR}
            className={`vision-glass-dark rounded-full px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
              showPresentationQR ? 'ring-2 ring-[#4ADE80] text-[#4ADE80]' : 'text-white hover:bg-white/15'
            }`}
          >
            <QrCode size={14} weight="bold" />
            Pair Phone
          </button>
        </div>
      </div>

      {/* FLOATING STATUS TOAST / WASD HINT */}
      <div className="pointer-events-none flex flex-col items-center gap-1 px-4 mt-1">
        {lastScanBanner && (
          <div className="vision-glass-dark px-3.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 border border-[#4ADE80]/45">
            <CheckCircle size={14} weight="fill" className="text-[#4ADE80]" />
            {lastScanBanner}
          </div>
        )}
        {!lastScanBanner && playMode === 'thirdPerson' && (
          <div className="vision-glass-dark px-3.5 py-1 rounded-full text-[10px] font-medium text-white/90">
            WASD / Arrows to Walk · Click any QR Pedestal to Scan &amp; Launch
          </div>
        )}
      </div>

      {/* CENTER-RIGHT DRAWERS (Only shown when opened) */}
      <div className="flex-1 relative mx-3 sm:mx-5 my-2">
        {/* Pair Phone QR Drawer */}
        {showPresentationQR && (
          <div className="pointer-events-auto absolute right-0 top-1 w-[285px] max-h-[62vh] overflow-y-auto vision-glass-drawer rounded-2xl p-3.5 flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono-num font-bold text-[#B91C1C] uppercase">
                  Live Mobile Sync · {roomCode}
                </div>
                <h2 className="font-display font-bold text-sm text-slate-950">
                  Scan QR on Phone to Advance
                </h2>
              </div>
              <button
                type="button"
                onClick={togglePresentationQR}
                className="p-1 rounded-lg hover:bg-slate-900/10 text-slate-900 cursor-pointer"
                aria-label="Close Pair Phone QR"
              >
                <X size={15} weight="bold" />
              </button>
            </div>

            <div className="bg-white/90 rounded-xl p-2.5 flex items-center justify-center border border-white shadow-inner">
              <QRCodeSVG value={scanUrl || 'https://m2labo.buildsrivatsa.qzz.io'} size={146} level="M" fgColor="#0F172A" />
            </div>

            <button
              type="button"
              onClick={onSimulateScanAdvance}
              className="w-full py-2 px-3 rounded-xl bg-[#1D4B2C] hover:bg-[#163a22] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <QrCode size={14} weight="bold" />
              Simulate Mobile Scan → Next Gate
            </button>
            <div className="flex gap-1.5">
              <a
                href={scanUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-1.5 px-2 rounded-xl bg-white/70 hover:bg-white text-slate-900 text-[10px] font-semibold text-center border border-slate-900/10 transition"
              >
                Mobile Controller ↗
              </a>
              <a
                href="/qr-print"
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-1.5 px-2 rounded-xl bg-white/70 hover:bg-white text-slate-900 text-[10px] font-semibold text-center border border-slate-900/10 transition"
              >
                A4 QR Kit ↗
              </a>
            </div>
          </div>
        )}

        {/* Landmark SSOT Inspector Drawer */}
        {!showPresentationQR && inspector && (
          <div
            data-testid="inspector-drawer"
            className="pointer-events-auto absolute right-0 top-1 w-[310px] max-w-[92vw] max-h-[62vh] overflow-y-auto vision-glass-drawer rounded-2xl p-3.5 flex flex-col gap-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono-num font-bold text-slate-700 uppercase">
                  {inspector.zoneLabel}
                </div>
                <h2 className="font-display font-bold text-sm text-slate-950 leading-snug">
                  {inspector.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeInspector}
                className="p-1 rounded-lg hover:bg-slate-900/10 text-slate-900 cursor-pointer"
                aria-label="Close inspector"
              >
                <X size={15} weight="bold" />
              </button>
            </div>

            <p className="text-[11px] text-slate-800 leading-relaxed">{inspector.summary}</p>

            <div className="grid grid-cols-2 gap-1.5">
              {inspector.metrics.map((m, i) => (
                <div key={i} className={`rounded-xl px-2 py-1.5 border ${TONE_CHIP[m.tone ?? 'green']}`}>
                  <div className="text-[9px] font-semibold opacity-75">{m.label}</div>
                  <div className="text-[11px] font-mono-num font-bold mt-0.5 leading-tight">{m.value}</div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-white/60 border border-white/75 p-2 space-y-1">
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-950">
                <ShieldCheck size={13} weight="fill" />
                SSOT Guardrails
              </div>
              {inspector.rules.map((r, i) => (
                <div key={i} className="text-[10px] text-slate-800 leading-snug flex gap-1">
                  <span className="text-emerald-700 font-bold">•</span>
                  <span>{r}</span>
                </div>
              ))}
            </div>

            {inspector.gateCode && (
              <button
                type="button"
                onClick={() => startQrScan(inspector.gateCode!)}
                className="w-full py-1.5 px-3 rounded-xl bg-[#1D4B2C] hover:bg-[#163a22] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <QrCode size={14} weight="bold" />
                Walk &amp; Scan {inspector.gateCode} with Phone
              </button>
            )}

            {inspector.kind === 'return_truck' && (
              <button
                type="button"
                onClick={boostFlowB}
                className="w-full py-1.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowsClockwise size={14} weight="bold" />
                Accelerate Flow B EPS Convoy
              </button>
            )}
          </div>
        )}

        {/* Expandable Live SSOT Telemetry Popover (Bottom-Left) */}
        {showTelemetryDrawer && (
          <div className="pointer-events-auto absolute left-0 bottom-1 w-[285px] vision-glass-dark rounded-2xl p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono-num uppercase tracking-wider text-white/70">
                SSOT Cold-Chain Telemetry
              </span>
              <button
                type="button"
                onClick={() => setShowTelemetryDrawer(false)}
                className="p-0.5 rounded hover:bg-white/15 text-white/80 cursor-pointer"
                aria-label="Close telemetry"
              >
                <X size={13} weight="bold" />
              </button>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono-num font-bold text-2xl text-[#7FE3F5]">{currentZone.tempReadout}</span>
              <span className="text-[11px] text-[#4ADE80] font-mono-num">
                Brix 11.8° · Shrinkage 3.5%
              </span>
            </div>
            <div className="text-[11px] text-white/85">{currentZone.subtitle}</div>
            <div className="flex flex-col gap-1 pt-1 border-t border-white/15 text-[10px]">
              <div className="flex items-center justify-between text-[#7FE3F5]">
                <span>● Flow A: MIDC Bags (AST-14/15)</span>
                <span className="font-mono-num">ISO</span>
              </div>
              <div className="flex items-center justify-between text-amber-300">
                <span>● Flow B: Igatpuri EPS (AST-10/11)</span>
                <span className="font-mono-num">ISO</span>
              </div>
            </div>
            <div className="flex gap-1.5 pt-1">
              <a
                href="/spec"
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-center text-[10px] font-semibold"
              >
                SSOT Spec ↗
              </a>
              <a
                href="/qr-print"
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-center text-[10px] font-semibold"
              >
                A4 QR Kit ↗
              </a>
            </div>
          </div>
        )}

        {/* Expandable Director Controls Drawer (Bottom-Left) */}
        {showDirectorDrawer && (
          <div className="pointer-events-auto absolute left-0 bottom-1 w-[310px] vision-glass-dark rounded-2xl p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono-num uppercase tracking-wider text-white/75 flex items-center gap-1.5">
                <VideoCamera size={13} weight="bold" className="text-[#4ADE80]" />
                Director Controls
              </span>
              <button
                type="button"
                onClick={() => setShowDirectorDrawer(false)}
                className="p-0.5 rounded hover:bg-white/15 text-white/80 cursor-pointer"
                aria-label="Close director controls"
              >
                <X size={13} weight="bold" />
              </button>
            </div>

            {/* Flow Mode */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-white/70 font-semibold">Layer View</span>
              <div className="inline-flex rounded-full bg-white/10 p-0.5">
                {(['material', 'info', 'combined'] as FlowViewMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFlowMode(m)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize cursor-pointer ${
                      flowMode === m ? 'bg-[#4ADE80] text-[#0F1E17]' : 'text-white/80 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Cutscene Actions */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  replayIntro();
                  setShowDirectorDrawer(false);
                }}
                className="py-1.5 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Sparkle size={12} weight="bold" />
                Cloud Intro
              </button>
              <button
                type="button"
                onClick={() => {
                  startQrScan('QR-04');
                  setShowDirectorDrawer(false);
                }}
                className="py-1.5 px-2 rounded-xl bg-[#4ADE80] text-[#0F1E17] hover:bg-[#38cf70] text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
              >
                <QrCode size={12} weight="bold" />
                QR-04 Scan &amp; Launch
              </button>
              <button
                type="button"
                onClick={() => {
                  startChaseCam();
                  setShowDirectorDrawer(false);
                }}
                className="py-1.5 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <VideoCamera size={12} weight="bold" />
                Ghat Chase-Cam
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleXrayFirewall();
                  setShowDirectorDrawer(false);
                }}
                className={`py-1.5 px-2 rounded-xl text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                  xrayFirewallMode ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <ShieldCheck size={12} weight="bold" />
                Firewall X-Ray
              </button>
            </div>

            {/* Chaos + Gate Lock + Audio/Pins/Hide */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/15">
              <button
                type="button"
                onClick={cycleChaosScenario}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                  chaosScenario !== 'none' ? 'bg-[#D63333] text-white' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <Warning size={12} weight="bold" />
                {chaosScenario === 'none' ? 'Chaos' : chaosScenario}
              </button>
              <button
                type="button"
                onClick={toggleGateLockedMode}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 cursor-pointer ${
                  gateLockedMode ? 'bg-sky-500 text-slate-950' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                {gateLockedMode ? <Lock size={12} weight="bold" /> : <LockOpen size={12} weight="bold" />}
                Gate-Lock
              </button>
              <button
                type="button"
                onClick={toggleTourSpeed}
                className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-mono-num font-bold cursor-pointer"
              >
                {tourSpeed}×
              </button>
              <button
                type="button"
                onClick={handleToggleAudio}
                className={`p-1.5 rounded-lg cursor-pointer ${audioEnabled ? 'bg-[#4ADE80] text-[#0F1E17]' : 'bg-white/10 hover:bg-white/20'}`}
                aria-label="Toggle audio"
              >
                {audioEnabled ? <SpeakerHigh size={12} weight="bold" /> : <SpeakerSlash size={12} weight="bold" />}
              </button>
              <button
                type="button"
                onClick={toggleLabels}
                className={`p-1.5 rounded-lg cursor-pointer ${showLabels ? 'bg-white/25 text-white' : 'bg-white/10 text-white/60'}`}
                aria-label="Toggle 3D pins"
              >
                <Tag size={12} weight="bold" />
              </button>
              <button
                type="button"
                onClick={toggleCinemaMode}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                title="Hide HUD (H)"
                aria-label="Hide HUD"
              >
                <EyeSlash size={12} weight="bold" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FLOATING SMART HELP TOOLTIP (Bottom-Right above scrubber, pointer-events-none) */}
      {hoveredTooltip && !showMilestoneAtlas && !showWorldGuide && (
        <div
          data-testid="smart-help-tooltip"
          className="pointer-events-none fixed right-4 bottom-20 z-30 w-[290px] max-w-[85vw] vision-glass-dark rounded-2xl p-3.5 shadow-2xl border border-[#4ADE80]/35"
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-display text-xs font-extrabold text-white leading-tight">
              {hoveredTooltip.title}
            </span>
            <span className="text-[9.5px] font-mono-num font-bold uppercase px-2 py-0.5 rounded-full bg-[#4ADE80]/20 text-[#4ADE80] border border-[#4ADE80]/30 shrink-0">
              {hoveredTooltip.badge}
            </span>
          </div>
          <div className="space-y-1 text-[10.5px] leading-snug">
            <p className="text-white/90">
              <span className="font-bold text-sky-300">What: </span>
              {hoveredTooltip.what}
            </p>
            <p className="text-white/85">
              <span className="font-bold text-amber-300">Live: </span>
              {hoveredTooltip.happening}
            </p>
            <p className="text-white/80">
              <span className="font-bold text-[#4ADE80]">Why: </span>
              {hoveredTooltip.why}
            </p>
          </div>
        </div>
      )}

      {/* LOWER-THIRD CINEMA CAPTION (Shown cleanly above scrubber during story acts) */}
      {cinemaCaption && isCutsceneLetterbox && (
        <div className="pointer-events-none self-center mb-1.5 px-4 max-w-xl text-center">
          <div className="vision-glass-dark rounded-full px-4 py-1.5 inline-flex flex-col items-center">
            <span className="font-mono-num text-[10px] font-bold tracking-wider text-[#4ADE80] uppercase">
              {cinemaCaption.title}
            </span>
            <span className="text-[11px] text-white/90 font-medium">{cinemaCaption.subtitle}</span>
          </div>
        </div>
      )}

      {/* BOTTOM PERIMETER — Telemetry + Director Pills (Left) & Sleek Cinema Timeline Scrubber (Center) */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 pb-3 sm:pb-4">
        {/* BOTTOM-LEFT: Compact Live Telemetry Pill + Director Controls Pill */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowTelemetryDrawer((v) => !v);
              setShowDirectorDrawer(false);
            }}
            className="vision-glass-dark rounded-full px-3.5 py-1.5 flex items-center gap-2 text-xs font-semibold cursor-pointer hover:bg-white/15 transition focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
          >
            <span className="font-mono-num font-bold text-[#7FE3F5]">{currentZone.tempReadout}</span>
            <span className="text-white/35">·</span>
            <span className="flex items-center gap-1 font-mono-num text-[11px]">
              <span
                className={`w-2 h-2 rounded-full ${
                  chaosScenario !== 'none'
                    ? 'bg-[#EF4444]'
                    : isGateVerified
                      ? 'bg-[#4ADE80]'
                      : 'bg-[#38BDF8]'
                }`}
              />
              {currentZone.primaryGate}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowDirectorDrawer(false);
              setShowTelemetryDrawer(false);
              toggleMilestoneAtlas();
            }}
            className={`vision-glass-dark rounded-full px-3 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
              showMilestoneAtlas ? 'ring-1 ring-[#4ADE80] text-[#4ADE80]' : 'text-white/90 hover:bg-white/15'
            }`}
            aria-label="Open Milestone Atlas"
          >
            <MapPin size={13} weight="bold" />
            Milestones
          </button>

          <button
            type="button"
            onClick={() => {
              setShowDirectorDrawer((v) => !v);
              setShowTelemetryDrawer(false);
            }}
            className={`vision-glass-dark rounded-full px-3 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
              showDirectorDrawer ? 'ring-1 ring-[#4ADE80] text-[#4ADE80]' : 'text-white/90 hover:bg-white/15'
            }`}
          >
            <SlidersHorizontal size={13} weight="bold" />
            Director Controls
          </button>
        </div>

        {/* BOTTOM-CENTER: Sleek Cinema Timeline Scrubber */}
        <div className="pointer-events-auto vision-glass-dark rounded-full px-3 py-1.5 flex items-center gap-2.5 mx-auto lg:mx-0">
          <button
            type="button"
            onClick={toggleAutoPlay}
            className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
              isAutoPlaying ? 'bg-[#D63333] text-white' : 'bg-[#4ADE80] text-[#0F1E17] hover:bg-[#38cf70]'
            }`}
            title={isAutoPlaying ? 'Pause Cinema Tour (Space)' : 'Play Cinema Tour (Space)'}
            aria-label={isAutoPlaying ? 'Pause tour' : 'Play tour'}
          >
            {isAutoPlaying ? <Pause size={13} weight="fill" /> : <Play size={13} weight="fill" />}
          </button>

          <button
            type="button"
            onClick={() => {
              toggleTourSpeed();
            }}
            className="px-2 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10.5px] font-mono-num font-bold text-white cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
            title="Cycle Tour Speed (1× → 2× → 0.5×)"
            aria-label="Tour Speed"
          >
            {tourSpeed}×
          </button>

          <div className="relative flex items-center gap-2 sm:gap-3.5 px-1">
            <div className="pointer-events-none absolute left-3 right-3 top-2 h-0.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#4ADE80] to-[#38BDF8] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {WORLD_ZONES.map((z, idx) => {
              const active = activeMilestone === z.index;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => selectMilestone(z.index)}
                  className="relative z-10 flex flex-col items-center gap-0.5 cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#4ADE80] rounded"
                  title={`${z.zoneLabel} (${z.primaryGate})`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full border-2 transition ${
                      active
                        ? 'bg-[#4ADE80] border-white scale-110 shadow-[0_0_10px_rgba(74,222,128,0.8)]'
                        : 'bg-slate-900 border-white/50 group-hover:border-white'
                    }`}
                  />
                  <span
                    className={`font-mono-num text-[9px] font-semibold whitespace-nowrap ${
                      active ? 'text-[#4ADE80]' : 'text-white/70 group-hover:text-white'
                    }`}
                  >
                    0{idx + 1} <span className="hidden sm:inline">{SHORT_STAGE_LABELS[idx]}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right spacer pill on large screens for symmetrical timeline centering */}
        <div className="hidden lg:flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={toggleCinemaMode}
            className="vision-glass-dark rounded-full p-2 text-white/80 hover:text-white cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
            title="Hide HUD (H)"
            aria-label="Hide HUD"
          >
            <EyeSlash size={13} weight="bold" />
          </button>
        </div>
      </div>

      {/* Modals & Drawers */}
      <MilestoneAtlasDrawer />
      <WorldGuideModal />
    </div>
  );
};
