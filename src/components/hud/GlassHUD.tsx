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
  CaretDown,
  CaretUp,
  Tag,
  SpeakerHigh,
  SpeakerSlash,
  SunHorizon,
  Sun,
  SunDim,
  MoonStars,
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
  { id: 'dawn', label: 'Dawn', icon: <SunHorizon size={12} weight="bold" /> },
  { id: 'morning', label: 'Morning', icon: <Sun size={12} weight="bold" /> },
  { id: 'midday', label: 'Midday', icon: <SunDim size={12} weight="bold" /> },
  { id: 'sunset', label: 'Sunset', icon: <MoonStars size={12} weight="bold" /> },
];

export const GlassHUD: React.FC<GlassHUDProps> = ({ roomCode, onSimulateScanAdvance }) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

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

  const currentZone = WORLD_ZONES[activeMilestone] ?? WORLD_ZONES[0];
  const scanUrl = typeof window !== 'undefined' ? `${window.location.origin}/?mode=scan&room=${roomCode}` : '';
  const progressPct = Math.round(((activeMilestone + 1) / WORLD_ZONES.length) * 100);
  const ringCircumference = 2 * Math.PI * 18;
  const ringOffset = ringCircumference * (1 - (activeMilestone + 1) / WORLD_ZONES.length);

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
          className="pointer-events-auto vision-glass-dark rounded-full px-3.5 py-2 text-xs font-semibold flex items-center gap-2 cursor-pointer hover:scale-105 transition"
        >
          <Eye size={14} weight="bold" />
          Show HUD (H)
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* TOP PERIMETER — 2 VisionOS Frosted Glass Clusters */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* TOP-LEFT: Brand + Flow Mode + 4 Play Modes */}
        <div className="pointer-events-auto vision-glass-light rounded-2xl px-3 py-1.5 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 pr-2 border-r border-slate-900/15">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-[#D63333] text-white text-sm shadow-sm">
              🍓
            </span>
            <div className="leading-tight">
              <div className="font-display font-extrabold text-xs tracking-tight text-slate-950">
                M²LABO BHARAT
              </div>
              <div className="text-[10px] font-semibold text-slate-800/80">
                {SSOT.entity.brands[0]}
              </div>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-900/12 p-0.5" role="group" aria-label="Flow mode">
            {(['material', 'info', 'combined'] as FlowViewMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setFlowMode(m)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#1D4B2C] ${
                  flowMode === m ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-900/85 hover:bg-white/55'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl bg-slate-900/12 p-0.5" role="group" aria-label="Play mode">
            {(
              [
                ['journey', 'Journey'],
                ['thirdPerson', '3rd Person'],
                ['firstPerson', '1st Person'],
                ['overview', 'Overview'],
              ] as Array<[PlayMode, string]>
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPlayMode(mode)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#1D4B2C] ${
                  playMode === mode ? 'bg-[#1D4B2C] text-white shadow-sm' : 'text-slate-900/85 hover:bg-white/55'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* TOP-RIGHT: Time-of-Day + Audio + Chaos + Pair Phone */}
        <div className="pointer-events-auto vision-glass-light rounded-2xl px-3 py-1.5 flex flex-wrap items-center gap-1.5">
          {/* Time-of-Day Switcher */}
          <div className="inline-flex rounded-xl bg-slate-900/10 p-0.5" role="group" aria-label="Time of day">
            {TOD_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTimeOfDay(t.id)}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition ${
                  timeOfDay === t.id ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-900/80 hover:bg-white/40'
                }`}
                title={`Switch lighting to ${t.label}`}
              >
                {t.icon}
                <span className="hidden lg:inline">{t.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleAudio}
            className={`p-1.5 rounded-xl cursor-pointer transition ${
              audioEnabled ? 'bg-[#1D4B2C] text-white' : 'bg-slate-900/10 text-slate-900 hover:bg-white/45'
            }`}
            title={audioEnabled ? 'Mute spatial audio' : 'Enable cozy spatial audio'}
            aria-label="Toggle audio"
          >
            {audioEnabled ? <SpeakerHigh size={14} weight="bold" /> : <SpeakerSlash size={14} weight="bold" />}
          </button>

          <button
            type="button"
            onClick={toggleLabels}
            className={`p-1.5 rounded-xl cursor-pointer transition ${
              showLabels ? 'bg-white/55 text-slate-950' : 'bg-slate-900/10 text-slate-700'
            }`}
            title="Toggle 3D station pins"
            aria-label="Toggle pins"
          >
            <Tag size={14} weight="bold" />
          </button>

          <button
            type="button"
            onClick={cycleChaosScenario}
            className={`px-2 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition ${
              chaosScenario !== 'none'
                ? 'bg-[#D63333] text-white shadow-sm'
                : 'bg-slate-900/10 text-slate-900 hover:bg-white/45'
            }`}
            title={CHAOS_LABELS[chaosScenario]}
          >
            <Warning size={13} weight="bold" />
            Chaos
          </button>

          <button
            type="button"
            onClick={togglePresentationQR}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition ${
              showPresentationQR ? 'bg-[#D63333] text-white shadow-sm' : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <QrCode size={14} weight="bold" />
            Pair Phone
          </button>
        </div>
      </div>

      {/* LIVE BANNER TOAST */}
      {lastScanBanner && (
        <div className="pointer-events-none self-center mt-2">
          <div className="vision-glass-dark px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 border border-[#4ADE80]/50">
            <CheckCircle size={15} weight="fill" className="text-[#4ADE80]" />
            {lastScanBanner}
          </div>
        </div>
      )}

      {!lastScanBanner && playMode === 'thirdPerson' && (
        <div className="pointer-events-none self-center mt-1.5">
          <div className="vision-glass-dark px-3.5 py-1 rounded-full text-[11px] font-medium text-white/90 border border-white/15">
            WASD / Arrows to Move · Click any QR Pedestal to Walk &amp; Scan
          </div>
        </div>
      )}

      {/* MIDDLE OVERLAYS: Mini-Map Radar (Left) + Frosted Glass Drawer (Right) */}
      <div className="flex-1 relative my-2">
        {/* Compact Glassmorphic Mini-Map Radar Pill (Click to Fast-Travel) */}
        <div className="pointer-events-auto hidden md:flex flex-col gap-1 absolute left-0 bottom-0 vision-glass-dark rounded-2xl px-3 py-2 w-[210px]">
          <div className="flex items-center justify-between text-[9px] font-mono-num uppercase text-white/70">
            <span>Corridor Radar</span>
            <span className="text-[#4ADE80]">{playMode === 'thirdPerson' ? 'WASD Active' : currentZone.primaryGate}</span>
          </div>
          <div className="relative h-6 flex items-center justify-between px-1">
            <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-[#4ADE80] via-[#F59E0B] to-[#38BDF8] opacity-60" />
            {WORLD_ZONES.map((z) => {
              const active = activeMilestone === z.index;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => selectMilestone(z.index)}
                  title={`Fast-travel: ${z.zoneLabel}`}
                  className={`relative z-10 w-3 h-3 rounded-full cursor-pointer transition ${
                    active ? 'bg-[#4ADE80] scale-125 ring-2 ring-white' : 'bg-white/60 hover:bg-white'
                  }`}
                />
              );
            })}
          </div>
          <div className="flex justify-between text-[8px] font-mono-num text-white/65">
            <span>IGT +14m</span>
            <span>MIDC +3m</span>
            <span>MUM 0.5m</span>
          </div>
        </div>

        {/* Right Pair Phone QR Drawer */}
        {showPresentationQR && (
          <div className="pointer-events-auto absolute right-0 top-0 w-[290px] max-h-[60vh] overflow-y-auto vision-glass-drawer rounded-2xl p-3.5 flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono-num font-bold text-[#B91C1C] uppercase">
                  Presentation Mode · Room {roomCode}
                </div>
                <h2 className="font-display font-bold text-sm text-slate-950">
                  Scan QR on Mobile to Advance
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
              <QRCodeSVG value={scanUrl || 'https://m2labo.buildsrivatsa.qzz.io'} size={150} level="M" fgColor="#0F172A" />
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
                className="flex-1 py-1.5 px-2 rounded-xl bg-white/55 hover:bg-white/80 text-slate-900 text-[10px] font-semibold text-center border border-slate-900/10 transition"
              >
                Mobile Controller ↗
              </a>
              <a
                href="/qr-print"
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-1.5 px-2 rounded-xl bg-white/55 hover:bg-white/80 text-slate-900 text-[10px] font-semibold text-center border border-slate-900/10 transition"
              >
                A4 QR Kit ↗
              </a>
            </div>
          </div>
        )}

        {/* Right Landmark Inspector Drawer */}
        {!showPresentationQR && inspector && (
          <div className="pointer-events-auto absolute right-0 top-0 w-[315px] max-w-[92vw] max-h-[60vh] overflow-y-auto vision-glass-drawer rounded-2xl p-3.5 flex flex-col gap-2.5">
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

            <div className="rounded-xl bg-white/45 border border-white/60 p-2 space-y-1">
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-950">
                <ShieldCheck size={13} weight="fill" />
                SSOT Operational Guardrails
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

            {inspector.kind === 'qr_pedestal' && (
              <button
                type="button"
                onClick={onSimulateScanAdvance}
                className="w-full py-1.5 px-3 rounded-xl bg-slate-900/10 hover:bg-slate-900/20 text-slate-900 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <QrCode size={14} weight="bold" />
                Quick Advance → Next Gate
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

            <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-900/10">
              {inspector.assetIds.map((id) => (
                <span key={id} className="px-1.5 py-0.5 rounded bg-slate-900/10 text-slate-900 font-mono-num text-[9px] font-bold">
                  {id}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM PERIMETER — Collapsible 4-Widget Smoked Glass Dock */}
      <div className="flex flex-col items-center gap-1.5">
        {dockCollapsed ? (
          <button
            type="button"
            onClick={() => setDockCollapsed(false)}
            className="pointer-events-auto vision-glass-dark rounded-full px-4 py-1.5 text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <CaretUp size={14} weight="bold" />
            <span>{currentZone.primaryGate} · {currentZone.shortTitle}</span>
            <span className="text-[#4ADE80] font-mono-num">{currentZone.tempReadout}</span>
          </button>
        ) : (
          <div className="pointer-events-auto w-full max-w-[1260px] grid grid-cols-1 md:grid-cols-12 gap-2 items-stretch">
            {/* WIDGET 1: Verified M2L-ERP-MASTER-2026 Cold-Chain Telemetry */}
            <div className="md:col-span-3 vision-glass-dark rounded-2xl px-3 py-2 flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                  Cold-Chain Telemetry
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="font-mono-num font-bold text-xl text-[#7FE3F5]">
                    {currentZone.tempReadout}
                  </span>
                  <span className="text-[10px] text-[#4ADE80] font-mono-num">
                    Brix 11.8°
                  </span>
                </div>
                <div className="text-[10px] text-white/75 mt-0.5">
                  Shrinkage <span className="text-[#4ADE80] font-mono-num font-bold">3.5%</span> vs 36.6% mandi
                </div>
              </div>
              <svg width="58" height="32" viewBox="0 0 58 32" className="shrink-0 opacity-90" aria-hidden="true">
                <polyline
                  fill="none"
                  stroke="#7FE3F5"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points="2,24 12,18 22,19 32,12 44,11 56,8"
                />
                <circle cx="56" cy="8" r="2.8" fill="#4ADE80" />
              </svg>
            </div>

            {/* WIDGET 2: Live ERP & Locked Flow A / Flow B Firewall */}
            <div className="md:col-span-4 vision-glass-dark rounded-2xl px-3 py-2 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[10px]">
                <span className="uppercase tracking-wider text-white/70 font-semibold">
                  Live ERP &amp; Dual Reverse Firewall
                </span>
                <span className="font-mono-num text-[#4ADE80] font-bold">{progressPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden my-1">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#4ADE80] to-[#38BDF8] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <span className="flex items-center gap-1.5 text-[#7FE3F5] font-medium">
                  <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                  Flow A: MIDC Bags (AST-14/15)
                </span>
                <span className="flex items-center gap-1.5 text-amber-200 font-medium">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  Flow B: Igatpuri EPS (AST-10/11)
                </span>
              </div>
            </div>

            {/* WIDGET 3: Active Gate QR Progress Ring */}
            <button
              type="button"
              onClick={togglePresentationQR}
              className="md:col-span-2 vision-glass-dark rounded-2xl px-3 py-2 flex items-center gap-2.5 text-left cursor-pointer hover:bg-[#101A16]/60 transition"
            >
              <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
                <svg width="44" height="44" className="-rotate-90" aria-hidden="true">
                  <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="3" />
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="#4ADE80"
                    strokeWidth="3"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <QrCode size={16} weight="bold" className="absolute text-white" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="font-mono-num font-bold text-xs text-[#4ADE80]">
                  {currentZone.primaryGate}
                </div>
                <div className="text-[11px] font-semibold truncate text-white">
                  {currentZone.shortTitle}
                </div>
                <div className="text-[9px] text-white/65">Tap to pair QR</div>
              </div>
            </button>

            {/* WIDGET 4: Compact Tour, Zone Dots & Cinema Mode */}
            <div className="md:col-span-3 vision-glass-dark rounded-2xl px-3 py-2 flex flex-col justify-between gap-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={toggleAutoPlay}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition ${
                    isAutoPlaying ? 'bg-[#D63333] text-white' : 'bg-[#4ADE80] text-[#0F1E17] hover:bg-[#38cf70]'
                  }`}
                >
                  {isAutoPlaying ? <Pause size={12} weight="fill" /> : <Play size={12} weight="fill" />}
                  {isAutoPlaying ? 'Pause' : 'Tour'}
                </button>

                <button
                  type="button"
                  onClick={toggleTourSpeed}
                  className="px-2 py-1 rounded-xl bg-white/12 hover:bg-white/20 text-[10px] font-mono-num font-bold cursor-pointer"
                  title="Toggle animation speed"
                >
                  {tourSpeed}×
                </button>

                <button
                  type="button"
                  onClick={toggleCinemaMode}
                  className="p-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-white cursor-pointer"
                  title="Cinema Mode — Hide HUD (H)"
                  aria-label="Hide HUD"
                >
                  <EyeSlash size={13} weight="bold" />
                </button>

                <button
                  type="button"
                  onClick={() => setDockCollapsed(true)}
                  className="p-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-white cursor-pointer"
                  title="Collapse telemetry dock"
                  aria-label="Collapse dock"
                >
                  <CaretDown size={13} weight="bold" />
                </button>
              </div>

              <div className="grid grid-cols-6 gap-1">
                {WORLD_ZONES.map((z) => {
                  const active = activeMilestone === z.index && playMode !== 'overview';
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => selectMilestone(z.index)}
                      className={`py-1 rounded-lg font-mono-num text-[10px] font-bold cursor-pointer transition focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
                        active ? 'bg-[#4ADE80] text-[#0F1E17]' : 'bg-white/12 text-white/85 hover:bg-white/22'
                      }`}
                      title={`${z.zoneLabel} (${z.primaryGate})`}
                    >
                      0{z.index + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
