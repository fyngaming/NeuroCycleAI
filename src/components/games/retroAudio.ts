/**
 * Lightweight 8-bit Retro Web Audio API Synthesizer (zero external audio files).
 * Safely unlocks on first user gesture and respects Mute/Unmute toggle.
 */

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainVal = 0.06,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playPickup() {
    this.playTone(440, 680, 0.09, 'square', 0.05);
  }

  public playDropSuccess(combo = 1) {
    const base = 523 + Math.min(4, combo - 1) * 60;
    this.playTone(base, base * 1.25, 0.08, 'triangle', 0.07, 0);
    this.playTone(base * 1.5, base * 1.5, 0.12, 'square', 0.05, 0.07);
  }

  public playDropWrong() {
    this.playTone(180, 115, 0.14, 'sawtooth', 0.05);
  }

  public playSplash() {
    this.playTone(260, 140, 0.05, 'triangle', 0.025);
  }

  public playPowerUp() {
    this.playTone(523, 523, 0.07, 'square', 0.05, 0);
    this.playTone(659, 659, 0.07, 'square', 0.05, 0.06);
    this.playTone(784, 1046, 0.14, 'square', 0.055, 0.12);
  }

  public playEnergyRefill() {
    this.playTone(392, 523, 0.08, 'triangle', 0.06, 0);
    this.playTone(523, 784, 0.12, 'triangle', 0.06, 0.08);
  }

  public playCareStep() {
    this.playTone(494, 659, 0.09, 'triangle', 0.06, 0);
    this.playTone(659, 880, 0.14, 'triangle', 0.06, 0.09);
  }

  public playStageWin() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, n, idx === notes.length - 1 ? 0.28 : 0.1, 'square', 0.055, idx * 0.1);
    });
  }
}

export const retroAudio = new RetroAudioEngine();
