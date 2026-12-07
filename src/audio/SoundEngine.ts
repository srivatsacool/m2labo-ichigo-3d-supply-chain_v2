/**
 * Cozy Procedural Web Audio Spatial SoundEngine (zero external MP3 404s):
 * - Soft sunlit acoustic/marimba arpeggio BGM
 * - Zone-adaptive ambient texture (Igatpuri dawn breeze -> Ghat highway -> MIDC chiller hum -> Mumbai waves)
 * - Crisp UI click & QR verification chime SFX
 */
class WorldSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private ambientGain: GainNode | null = null;
  private seqTimer: number | null = null;
  private step = 0;
  private active = false;

  private ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.25;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  start(zoneIndex = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.active) return;
    this.active = true;

    // Gentle warm ambient bed (frequency adapts softly per zone)
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = this.zoneFreq(zoneIndex);
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    gain.gain.value = 0.08;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    this.ambientOsc = osc;
    this.ambientGain = gain;

    // Cozy sunlit pentatonic marimba notes
    const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    this.seqTimer = window.setInterval(() => {
      if (!this.active || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const nOsc = this.ctx.createOscillator();
      const nGain = this.ctx.createGain();
      nOsc.type = 'triangle';
      nOsc.frequency.value = notes[this.step % notes.length];
      this.step += 1;
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.exponentialRampToValueAtTime(0.06, now + 0.03);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      nOsc.connect(nGain);
      nGain.connect(this.masterGain);
      nOsc.start(now);
      nOsc.stop(now + 0.6);
    }, 820);
  }

  stop() {
    this.active = false;
    if (this.seqTimer !== null) {
      window.clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    if (this.ambientOsc) {
      try {
        this.ambientOsc.stop();
        this.ambientOsc.disconnect();
      } catch {
        // ignore
      }
      this.ambientOsc = null;
    }
    if (this.ambientGain) {
      this.ambientGain.disconnect();
      this.ambientGain = null;
    }
  }

  private zoneFreq(zoneIndex: number) {
    // Igatpuri breeze -> Ghat -> MIDC soft chiller hum -> Mumbai harbor waves
    const map = [196, 174, 146, 110, 164, 123];
    return map[zoneIndex % map.length] ?? 164;
  }

  setZone(zoneIndex: number) {
    if (!this.ctx || !this.ambientOsc) return;
    this.ambientOsc.frequency.setTargetAtTime(this.zoneFreq(zoneIndex), this.ctx.currentTime, 0.6);
  }

  playQrChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.active) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, now + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.35);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.38);
    });
  }
}

export const soundEngine = new WorldSoundEngine();
