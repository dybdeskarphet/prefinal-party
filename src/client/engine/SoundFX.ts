// Lightweight ZzFX-inspired retro WebAudio micro-synthesizer (zero audio downloads)
class SoundFX {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private unlocked = false;

  constructor(defaultMuted = false) {
    this.muted = defaultMuted;
    if (typeof window !== 'undefined') {
      // iOS Safari strictly requires synchronous AudioContext unlock inside a user gesture
      const unlock = () => {
        if (this.unlocked) return;
        const ctx = this.ensureContext();
        if (!ctx) return;
        try {
          const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          src.start(0);
          if (ctx.state === 'suspended') void ctx.resume();
          this.unlocked = true;
          window.removeEventListener('touchstart', unlock);
          window.removeEventListener('pointerdown', unlock);
          window.removeEventListener('keydown', unlock);
        } catch {
          // retry on next gesture
        }
      };
      window.addEventListener('touchstart', unlock, { passive: true });
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) this.playUiTap();
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private zzfx(
    volume = 0.22,
    frequency = 440,
    attack = 0.005,
    sustain = 0.04,
    release = 0.12,
    shape: 'sine' | 'triangle' | 'square' = 'triangle',
    slide = 0,
    pitchJump = 0,
    pitchJumpTime = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleRate = ctx.sampleRate;
    const totalDur = Math.max(0.02, attack + sustain + release);
    const length = Math.floor(sampleRate * totalDur);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let phase = 0;
    let freq = frequency;
    const jumpSample = Math.floor(pitchJumpTime * sampleRate);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      if (pitchJump !== 0 && i === jumpSample) freq += pitchJump;
      freq = Math.max(40, freq + (slide * 1000) / sampleRate);
      phase += (freq * Math.PI * 2) / sampleRate;

      let env = 1;
      if (t < attack) env = t / Math.max(0.0001, attack);
      else if (t > attack + sustain) env = Math.max(0, 1 - (t - attack - sustain) / Math.max(0.0001, release));

      let wave = Math.sin(phase);
      if (shape === 'square') wave = wave >= 0 ? 0.6 : -0.6;
      else if (shape === 'triangle') wave = (2 / Math.PI) * Math.asin(wave);

      data[i] = wave * env * volume;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start();
  }

  playUiTap() {
    this.zzfx(0.14, 540, 0.003, 0.02, 0.05, 'triangle', 1.2);
  }

  playJoin() {
    this.zzfx(0.18, 440, 0.005, 0.06, 0.16, 'triangle', 0.4, 220, 0.06);
  }

  playEmote() {
    this.zzfx(0.16, 600, 0.004, 0.03, 0.1, 'sine', 2.4, 160, 0.04);
  }

  playInteract() {
    this.zzfx(0.22, 523.25, 0.004, 0.05, 0.18, 'triangle', 0.6, 261.6, 0.055);
  }

  playError() {
    this.zzfx(0.18, 210, 0.005, 0.05, 0.14, 'square', -1.8);
  }

  playPickup() {
    this.zzfx(0.18, 480, 0.004, 0.03, 0.1, 'triangle', 1.8, 200, 0.04);
  }

  playDrink() {
    this.zzfx(0.18, 360, 0.005, 0.05, 0.12, 'sine', 2.6, 180, 0.05);
    setTimeout(() => this.zzfx(0.16, 540, 0.004, 0.04, 0.12, 'sine', 2.2, 220, 0.04), 90);
  }

  playMunch() {
    this.zzfx(0.17, 260, 0.003, 0.03, 0.06, 'square', -1.6);
    setTimeout(() => this.zzfx(0.17, 320, 0.003, 0.03, 0.07, 'square', -1.2), 85);
  }

  playArcade() {
    this.zzfx(0.16, 523, 0.003, 0.04, 0.06, 'square', 0, 260, 0.04);
    setTimeout(() => this.zzfx(0.16, 784, 0.003, 0.05, 0.12, 'square', 0, 262, 0.05), 80);
  }

  playCamera() {
    this.zzfx(0.2, 920, 0.002, 0.02, 0.05, 'square', -4.5);
    setTimeout(() => this.zzfx(0.16, 660, 0.004, 0.04, 0.14, 'sine', 1.5), 65);
  }

  playJukebox(trackIdx = 0) {
    const patterns: [number, number, number][] = [
      [392, 587, 784],    // Synthwave
      [330, 440, 659],    // Lo-Fi
      [440, 554, 659],    // Neon Groove
      [523, 659, 784],    // Midnight Club
    ];
    const p = patterns[Math.abs(trackIdx) % patterns.length];
    this.zzfx(0.15, p[0], 0.005, 0.06, 0.14, 'triangle', 0, p[1] - p[0], 0.06);
    setTimeout(() => this.zzfx(0.15, p[1], 0.005, 0.06, 0.16, 'sine', 0, p[2] - p[1], 0.06), 110);
  }

  playBeatDrop() {
    this.zzfx(0.24, 130, 0.005, 0.12, 0.28, 'sine', -0.4);
    setTimeout(() => this.zzfx(0.16, 440, 0.004, 0.08, 0.18, 'triangle', 3.0), 80);
  }

  playConfetti() {
    this.zzfx(0.2, 680, 0.002, 0.03, 0.08, 'square', -3.2);
    setTimeout(() => this.zzfx(0.17, 523, 0.004, 0.05, 0.16, 'triangle', 1.6, 261, 0.05), 60);
  }

  playKaraoke() {
    this.zzfx(0.16, 440, 0.01, 0.08, 0.16, 'sine', 0.4, 110, 0.08);
    setTimeout(() => this.zzfx(0.16, 587, 0.01, 0.09, 0.2, 'triangle', 0.3, 147, 0.08), 110);
  }

  playDiscoSwitch() {
    this.zzfx(0.16, 620, 0.003, 0.03, 0.1, 'sine', 2.8, 220, 0.04);
  }

  playGacha(isRare: boolean) {
    if (isRare) {
      this.playEnlightenment();
      return;
    }
    this.zzfx(0.16, 380, 0.003, 0.04, 0.08, 'square', 1.8);
    setTimeout(() => this.zzfx(0.18, 620, 0.004, 0.05, 0.14, 'triangle', 1.2, 240, 0.05), 95);
  }

  playGameHit() {
    this.zzfx(0.17, 340, 0.002, 0.02, 0.06, 'triangle', 2.4);
    setTimeout(() => this.zzfx(0.15, 680, 0.003, 0.03, 0.09, 'sine', 0.8), 65);
  }

  playFingerSnap() {
    // Crisp percussive finger snap click + glam pop synth sparkle chord!
    this.zzfx(0.24, 1550, 0.001, 0.008, 0.028, 'square', -9.5);
    setTimeout(() => this.zzfx(0.16, 659.25, 0.004, 0.04, 0.14, 'triangle', 0.6), 55);
    setTimeout(() => this.zzfx(0.16, 830.61, 0.004, 0.04, 0.16, 'sine', 0.6), 115);
    setTimeout(() => this.zzfx(0.18, 987.77, 0.004, 0.06, 0.24, 'triangle', 0.8), 175);
  }

  playSeytanTrip() {
    // Wild psychedelic rising rave arpeggio when drinking Şeytan Güldüren!
    const notes = [330, 440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, idx) => {
      setTimeout(() => this.zzfx(0.17, f, 0.004, 0.06, 0.16, idx % 2 === 0 ? 'triangle' : 'sine', 1.4), idx * 70);
    });
  }

  playHalayJoin() {
    // Festive darbuka beat + zurna-style upbeat folk flourish
    this.zzfx(0.22, 140, 0.003, 0.05, 0.11, 'sine', -0.9);
    setTimeout(() => this.zzfx(0.16, 587.33, 0.004, 0.05, 0.12, 'triangle', 0.3), 65);
    setTimeout(() => this.zzfx(0.16, 659.25, 0.004, 0.05, 0.12, 'triangle', 0.3), 140);
    setTimeout(() => this.zzfx(0.18, 783.99, 0.004, 0.07, 0.18, 'triangle', 0.5), 215);
  }

  playEnlightenment() {
    // Serene ascending radiant major-9th harmonic chime
    this.zzfx(0.15, 523.25, 0.02, 0.15, 0.45, 'sine', 0.08);
    setTimeout(() => this.zzfx(0.14, 659.25, 0.02, 0.16, 0.48, 'sine', 0.08), 85);
    setTimeout(() => this.zzfx(0.14, 783.99, 0.02, 0.18, 0.52, 'sine', 0.1), 175);
    setTimeout(() => this.zzfx(0.14, 1046.5, 0.03, 0.22, 0.68, 'triangle', 0.12), 270);
  }
}

export const sfx = new SoundFX(false);
