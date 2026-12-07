import React from 'react';
import {
  X,
  MapPin,
  QrCode,
  CheckCircle,
  Thermometer,
  VideoCamera,
  ShieldCheck,
  NavigationArrow,
} from '@phosphor-icons/react';
import { WORLD_ZONES } from '@/data/worldLayout';
import { SSOT, getGateByCode } from '@/data/ssot';
import { useWorldStore } from '@/stores/useWorldStore';

const ACT_NOTES: Record<string, string> = {
  'zone-01-farm':
    'HiMedia hydroponic polyhouses sit strictly outside the AST-55 custody wall. Operators carry 18°C harvest crates across the boundary gate into M²Labo custody.',
  'zone-02-precool':
    'Berries pass through the intake roller conveyor and hydro/air Pre-Cool chamber (≤ 4.5°C). Pallet jacks load AST-16 before the QR-04 + FASTag > ₹1,000 gate lifts.',
  'zone-03-kasara':
    'AST-16 descends the Kasara Ghat viaduct and Samruddhi tunnel holding ≤ 5.0°C, triggering automatic toll deduction (-₹150) along the express corridor.',
  'zone-04-midc':
    'Inside the open-cutaway Andheri MIDC Hub (2.5°C), operators sort into 4 mass-balance buckets (B1+B2+B3+B4), branch B3 to the -18°C Annex, and pack Vegibus trays.',
  'zone-05-mumbai':
    'Rebuilt golden-hour coastal precinct: Colaba B2B trucks pull into dedicated heritage service bays (no arterial blocking), while Bandra B2C EV scooters run zero-drop Milk-Run & Cold RTO.',
  'zone-06-annex':
    'Dual Reverse Zero-Mixing Firewall: Flow A Cyan returns reusable bags from MIDC, Flow B Amber returns EPS boxes to Igatpuri, physically split by the -18°C Frozen Annex barrier.',
};

export const MilestoneAtlasDrawer: React.FC = () => {
  const showMilestoneAtlas = useWorldStore((s) => s.showMilestoneAtlas);
  const activeMilestone = useWorldStore((s) => s.activeMilestone);
  const verifiedGates = useWorldStore((s) => s.verifiedGates);
  const xrayFirewallMode = useWorldStore((s) => s.xrayFirewallMode);

  const toggleMilestoneAtlas = useWorldStore((s) => s.toggleMilestoneAtlas);
  const selectMilestone = useWorldStore((s) => s.selectMilestone);
  const startQrScan = useWorldStore((s) => s.startQrScan);
  const startChaseCam = useWorldStore((s) => s.startChaseCam);
  const toggleXrayFirewall = useWorldStore((s) => s.toggleXrayFirewall);

  if (!showMilestoneAtlas) return null;

  const verifiedCount = WORLD_ZONES.filter(
    (z) => z.primaryGate !== 'GPS-5°C' && Boolean(verifiedGates[z.primaryGate]),
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/45 backdrop-blur-sm pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Milestone Atlas"
      onClick={() => toggleMilestoneAtlas(false)}
    >
      <div
        className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-3xl vision-glass-drawer text-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/40 flex flex-wrap items-center justify-between gap-3 bg-white/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
              <MapPin size={20} weight="bold" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                  M²Labo Supply Chain Milestone Atlas
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-900 border border-emerald-600/25 font-mono-num">
                  {verifiedCount} / {WORLD_ZONES.length - 1} Gates Verified
                </span>
              </div>
              <p className="text-[12px] text-slate-600">
                SSOT Baseline <span className="font-mono-num font-semibold text-slate-800">{SSOT.baseline}</span> ·{' '}
                Jump straight to any zone, launch chase-cam, or walk the operator to scan any QR gate.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                toggleXrayFirewall();
                toggleMilestoneAtlas(false);
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                xrayFirewallMode
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-slate-900/5 hover:bg-slate-900/10 text-slate-800 border-slate-900/15'
              }`}
            >
              <Thermometer size={14} weight="bold" />
              {xrayFirewallMode ? 'Exit X-Ray Mode' : 'Thermal X-Ray'}
            </button>

            <button
              type="button"
              onClick={() => toggleMilestoneAtlas(false)}
              className="w-9 h-9 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-slate-700 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              aria-label="Close Milestone Atlas"
            >
              <X size={16} weight="bold" />
            </button>
          </div>
        </div>

        {/* 6-Act Zone Cards Grid */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {WORLD_ZONES.map((zone) => {
            const isActive = activeMilestone === zone.index;
            const gateDef = zone.primaryGate !== 'GPS-5°C' ? getGateByCode(zone.primaryGate) : undefined;
            const isVerified =
              zone.primaryGate !== 'GPS-5°C' && Boolean(verifiedGates[zone.primaryGate]);
            const note = ACT_NOTES[zone.id] ?? zone.subtitle;

            return (
              <div
                key={zone.id}
                className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                  isActive
                    ? 'bg-white/90 border-rose-500/60 shadow-md ring-1 ring-rose-500/20'
                    : 'bg-white/60 hover:bg-white/80 border-white/60'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900 text-white font-mono-num">
                      Zone 0{zone.index + 1} · {zone.stageId}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-900 border border-sky-500/25 font-mono-num">
                        {zone.tempReadout}
                      </span>
                      {zone.primaryGate === 'GPS-5°C' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-500/25 font-mono-num">
                          GPS-5°C
                        </span>
                      ) : isVerified ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-900 border border-emerald-600/25 flex items-center gap-1 font-mono-num">
                          <CheckCircle size={12} weight="fill" />
                          {zone.primaryGate}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/8 text-slate-700 border border-slate-900/15 font-mono-num">
                          {zone.primaryGate}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-slate-950 leading-snug">
                      {zone.shortTitle}
                    </h3>
                    <p className="text-[11.5px] text-slate-700 leading-relaxed mt-1">{note}</p>
                  </div>

                  {gateDef && (
                    <div className="text-[10.5px] px-2.5 py-1.5 rounded-xl bg-slate-900/[0.04] border border-slate-900/10 text-slate-700">
                      <span className="font-bold text-slate-900">Hard Gate:</span> {gateDef.hardGateRule}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      selectMilestone(zone.index);
                      toggleMilestoneAtlas(false);
                    }}
                    className={`flex-1 py-2 px-3 rounded-xl text-[11.5px] font-bold transition cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
                      isActive
                        ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    <NavigationArrow size={13} weight="bold" />
                    Fly To Act
                  </button>

                  {zone.primaryGate === 'GPS-5°C' ? (
                    <button
                      type="button"
                      onClick={() => {
                        startChaseCam();
                        toggleMilestoneAtlas(false);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-700/25 text-emerald-950 text-[11.5px] font-bold transition cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                    >
                      <VideoCamera size={14} weight="bold" />
                      Ride Chase-Cam
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        selectMilestone(zone.index);
                        startQrScan(zone.primaryGate);
                        toggleMilestoneAtlas(false);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-900/15 text-slate-900 text-[11.5px] font-bold transition cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                    >
                      <QrCode size={14} weight="bold" />
                      Walk & Scan {zone.primaryGate}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Guardrail Bar */}
        <div className="px-6 py-3 border-t border-white/40 bg-white/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
            <ShieldCheck size={15} weight="bold" className="text-emerald-700" />
            Enforced Hard Gates:
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono-num text-[10.5px] font-bold">
            <span className="px-2 py-0.5 rounded-md bg-white/80 border border-slate-900/10">
              Pre-Cool ≤ {SSOT.hardGates.precoolMaxC}°C
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white/80 border border-slate-900/10">
              Transit {SSOT.hardGates.transitHoldC}°C
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white/80 border border-slate-900/10">
              Frozen ≤ {SSOT.hardGates.frozenMaxC}°C
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white/80 border border-slate-900/10">
              FASTag &gt; ₹{SSOT.hardGates.fastagMinInr.toLocaleString('en-IN')}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-white/80 border border-slate-900/10">
              Zero-Mixing Firewall
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
