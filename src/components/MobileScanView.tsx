import React, { useEffect, useState } from 'react';
import { QrCode, CheckCircle, ArrowRight, ArrowCounterClockwise } from '@phosphor-icons/react';
import { WORLD_ZONES } from '@/data/worldLayout';
import { SSOT } from '@/data/ssot';

interface MobileScanViewProps {
  roomCode: string;
}

/**
 * Zero-form Mobile Presentation Controller opened when scanning the QR code
 * displayed on the main 3D Supply Chain World screen.
 */
export const MobileScanView: React.FC<MobileScanViewProps> = ({ roomCode }) => {
  const [milestoneIndex, setMilestoneIndex] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string>('Ready — tap below to advance the main display');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetch(`/api/presentation/state?room=${encodeURIComponent(roomCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.milestoneIndex === 'number') {
          setMilestoneIndex(data.milestoneIndex);
        }
      })
      .catch(() => {});
  }, [roomCode]);

  const sendAdvance = async (nextIndex: number) => {
    setSending(true);
    const zone = WORLD_ZONES[nextIndex] ?? WORLD_ZONES[0];

    // 1. Same-browser BroadcastChannel for instant multi-tab sync
    try {
      const ch = new BroadcastChannel('m2labo-presentation');
      ch.postMessage({
        type: 'ADVANCE_MILESTONE',
        room: roomCode,
        milestoneIndex: nextIndex,
        gate: zone.primaryGate,
      });
      ch.close();
    } catch {
      // ignore if unsupported
    }

    // 2. LAN dev-server relay for real mobile phone -> laptop/TV sync
    try {
      await fetch(`/api/presentation/advance?room=${encodeURIComponent(roomCode)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ milestoneIndex: nextIndex, gate: zone.primaryGate }),
      });
    } catch {
      // still update local state cleanly
    }

    setMilestoneIndex(nextIndex);
    setStatusMsg(`Main screen synced → ${zone.zoneLabel} (${zone.primaryGate})`);
    setSending(false);
  };

  const currentZone = WORLD_ZONES[milestoneIndex] ?? WORLD_ZONES[0];
  const nextIndex = (milestoneIndex + 1) % WORLD_ZONES.length;
  const nextZone = WORLD_ZONES[nextIndex];

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#14281B] to-[#1D4B2C] text-white flex flex-col justify-between p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#D63333] flex items-center justify-center text-lg">
            🍓
          </span>
          <div>
            <div className="font-display font-extrabold text-sm">M²LABO BHARAT</div>
            <div className="text-[11px] text-white/70 font-mono-num">
              PRESENTATION SCAN · ROOM {roomCode}
            </div>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[#4ADE80]/20 text-[#4ADE80] font-mono-num text-xs font-bold">
          {currentZone.primaryGate}
        </span>
      </div>

      <div className="my-6 glass-dark rounded-3xl p-5 border border-white/15 space-y-4">
        <div className="text-xs font-mono-num text-[#4ADE80] uppercase tracking-wider">
          Active Milestone ({milestoneIndex + 1} / {WORLD_ZONES.length})
        </div>
        <h1 className="font-display font-extrabold text-2xl leading-tight">
          {currentZone.zoneLabel}
        </h1>
        <p className="text-sm text-white/80 leading-relaxed">{currentZone.subtitle}</p>

        <div className="rounded-2xl bg-white/8 px-3.5 py-2.5 text-xs flex items-center gap-2 text-[#BAE6FD]">
          <CheckCircle size={16} weight="fill" className="text-[#4ADE80] shrink-0" />
          <span>{statusMsg}</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 pt-2">
          {WORLD_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => sendAdvance(z.index)}
              className={`py-2 px-2 rounded-xl text-xs font-mono-num font-semibold cursor-pointer transition ${
                z.index === milestoneIndex
                  ? 'bg-[#4ADE80] text-[#14281B]'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              0{z.index + 1} · {z.primaryGate}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 pb-4">
        <button
          type="button"
          disabled={sending}
          onClick={() => sendAdvance(nextIndex)}
          className="w-full py-4 px-5 rounded-2xl bg-[#D63333] hover:bg-[#b91c1c] active:scale-[0.99] text-white font-display font-bold text-base shadow-xl flex items-center justify-center gap-2 cursor-pointer transition"
        >
          <QrCode size={22} weight="bold" />
          <span>Advance to {nextZone.shortTitle}</span>
          <ArrowRight size={20} weight="bold" />
        </button>

        <div className="flex items-center justify-between text-[11px] text-white/65 px-1">
          <span>{SSOT.entity.brands[0]} · Zero-Form Presentation Mode</span>
          <button
            type="button"
            onClick={() => sendAdvance(0)}
            className="flex items-center gap-1 text-white/85 hover:text-white cursor-pointer"
          >
            <ArrowCounterClockwise size={13} />
            Reset to Zone 01
          </button>
        </div>
      </div>
    </div>
  );
};
