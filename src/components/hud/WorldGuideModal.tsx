import React from 'react';
import {
  X,
  Question,
  Compass,
  Thermometer,
  QrCode,
  Warning,
  ArrowCounterClockwise,
  BookOpen,
} from '@phosphor-icons/react';
import {
  useWorldStore,
  type ChaosScenario,
  CHAOS_LABELS,
} from '@/stores/useWorldStore';
import { SSOT } from '@/data/ssot';

const SHORTCUT_ITEMS: Array<{ keys: string; desc: string }> = [
  { keys: 'Cinema / Explore', desc: 'Switch between guided tour camera rails and manual exploration' },
  { keys: 'Orbit / 3rd / 1st', desc: 'Orbit inspects whole corridor; 3rd & 1st walk inside MIDC/Mumbai' },
  { keys: 'W A S D / Arrows', desc: 'Walk operator in 3rd-person or 1st-person Explore mode' },
  { keys: 'Keys 1 – 6', desc: 'Fly camera directly to Zone 01 (Igatpuri) through Zone 06 (Annex)' },
  { keys: 'Space', desc: 'Play or pause unhurried event-driven Cinema Auto-Play' },
  { keys: 'H / Esc', desc: 'Toggle HUD (H) or dismiss active drawers, modals & Inspector (Esc)' },
];

const CHAOS_BUTTONS: Array<{ id: ChaosScenario; code: string; label: string }> = [
  { id: 'ghat_jam', code: 'EXC-15', label: 'Kasara Ghat Jam' },
  { id: 'precool_breach', code: 'EXC-07', label: 'Pre-Cool > 4.5°C' },
  { id: 'fastag_hold', code: 'EXC-09', label: 'FASTag ≤ ₹1,000 Hold' },
  { id: 'reverse_mix', code: 'EXC-26', label: 'Reverse Mix Breach' },
  { id: 'b2c_absent', code: 'EXC-21', label: 'B2C Absent → Cold RTO' },
];

export const WorldGuideModal: React.FC = () => {
  const showWorldGuide = useWorldStore((s) => s.showWorldGuide);
  const chaosScenario = useWorldStore((s) => s.chaosScenario);
  const xrayFirewallMode = useWorldStore((s) => s.xrayFirewallMode);

  const toggleWorldGuide = useWorldStore((s) => s.toggleWorldGuide);
  const setChaosScenario = useWorldStore((s) => s.setChaosScenario);
  const toggleXrayFirewall = useWorldStore((s) => s.toggleXrayFirewall);
  const togglePresentationQR = useWorldStore((s) => s.togglePresentationQR);

  if (!showWorldGuide) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/45 backdrop-blur-sm pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="World Guide and Controls"
      onClick={() => toggleWorldGuide(false)}
    >
      <div
        className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-3xl vision-glass-drawer text-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/40 flex items-center justify-between gap-3 bg-white/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 text-amber-300 flex items-center justify-center shadow-sm">
              <Question size={22} weight="bold" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                M²Labo Bharat World Guide
              </h2>
              <p className="text-[12px] text-slate-600">
                Controls, thermal telemetry legend, mobile QR pairing, and live SSOT chaos drills.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => toggleWorldGuide(false)}
            className="w-9 h-9 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-slate-700 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            aria-label="Close World Guide"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* 3 Panels */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Panel 1: Navigation & Shortcuts */}
          <section className="rounded-2xl p-4 bg-white/70 border border-white/60 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Compass size={17} weight="bold" className="text-rose-600" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                1. Navigation &amp; Shortcuts
              </h3>
            </div>

            <div className="space-y-2">
              {SHORTCUT_ITEMS.map((item) => (
                <div
                  key={item.keys}
                  className="p-2 rounded-xl bg-slate-900/[0.04] border border-slate-900/10"
                >
                  <div className="text-[10.5px] font-extrabold font-mono-num text-slate-950">
                    {item.keys}
                  </div>
                  <div className="text-[11px] text-slate-700 leading-snug mt-0.5">{item.desc}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Panel 2: Cold-Chain Thermal & Reverse Flow Legend */}
          <section className="rounded-2xl p-4 bg-white/70 border border-white/60 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Thermometer size={17} weight="bold" className="text-sky-600" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  2. Thermal &amp; Flow Legend
                </h3>
              </div>

              <div className="space-y-2">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-600/25">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold text-emerald-950">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    Emerald Forward Flow
                  </div>
                  <p className="text-[11px] text-slate-700 mt-1 leading-snug">
                    Igatpuri AST-55 Custody Handover → Pre-Cool (≤ {SSOT.hardGates.precoolMaxC}°C) →
                    Kasara Ghat ({SSOT.hardGates.transitHoldC}°C) → MIDC Hub (2.5°C) → Mumbai B2B/B2C.
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-600/25">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold text-sky-950">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />
                    Cyan Reverse Flow A (MIDC)
                  </div>
                  <p className="text-[11px] text-slate-700 mt-1 leading-snug">
                    Reusable insulated delivery bags &amp; Vegibus totes returning from Mumbai to Andheri MIDC sanitize wash loop.
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-600/25">
                  <div className="flex items-center gap-2 text-[11px] font-extrabold text-amber-950">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                    Amber Reverse Flow B (Igatpuri)
                  </div>
                  <p className="text-[11px] text-slate-700 mt-1 leading-snug">
                    Clean washed EPS crates returning directly back up the Ghat to Igatpuri — isolated by the Zero-Mixing Firewall.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                toggleXrayFirewall();
                toggleWorldGuide(false);
              }}
              className={`w-full py-2 px-3 rounded-xl text-[11.5px] font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                xrayFirewallMode
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900'
              }`}
            >
              <Thermometer size={14} weight="bold" />
              {xrayFirewallMode ? 'Disable Thermal X-Ray' : 'Inspect Thermal X-Ray & Firewall'}
            </button>
          </section>

          {/* Panel 3: Mobile QR Sync & Chaos Drills */}
          <section className="rounded-2xl p-4 bg-white/70 border border-white/60 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <QrCode size={17} weight="bold" className="text-slate-900" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  3. Mobile Sync &amp; Chaos Drills
                </h3>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/[0.04] border border-slate-900/10 space-y-2">
                <p className="text-[11px] text-slate-700 leading-snug">
                  Click any 3D QR kiosk or open Pair Phone to control gates live from a mobile device.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      toggleWorldGuide(false);
                      togglePresentationQR();
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1"
                  >
                    <QrCode size={13} weight="bold" />
                    Pair Phone
                  </button>
                  <a
                    href="/spec"
                    className="py-1.5 px-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-900/15 text-slate-900 text-[11px] font-bold flex items-center gap-1"
                  >
                    <BookOpen size={13} weight="bold" />
                    SSOT Spec
                  </a>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1">
                    <Warning size={13} weight="bold" className="text-rose-600" />
                    Exception Drills
                  </span>
                  {chaosScenario !== 'none' && (
                    <button
                      type="button"
                      onClick={() => {
                        setChaosScenario('none');
                      }}
                      className="text-[10px] font-bold text-emerald-800 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowCounterClockwise size={11} weight="bold" />
                      Reset Nominal
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  {CHAOS_BUTTONS.map((b) => {
                    const active = chaosScenario === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setChaosScenario(active ? 'none' : b.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-left text-[11px] font-semibold border transition cursor-pointer flex items-center justify-between ${
                          active
                            ? 'bg-rose-600 text-white border-rose-500 shadow-sm'
                            : 'bg-white/80 hover:bg-white text-slate-800 border-slate-900/10'
                        }`}
                      >
                        <span className="truncate">{b.label}</span>
                        <span
                          className={`text-[9.5px] font-mono-num font-bold px-1.5 py-0.5 rounded ${
                            active ? 'bg-white/20 text-white' : 'bg-slate-900/8 text-slate-700'
                          }`}
                        >
                          {b.code}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="text-[10.5px] px-2.5 py-1.5 rounded-xl bg-slate-900/[0.04] border border-slate-900/10 text-slate-700">
              Active State: <span className="font-bold text-slate-950">{CHAOS_LABELS[chaosScenario]}</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
