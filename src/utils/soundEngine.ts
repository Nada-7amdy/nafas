class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      const saved = localStorage.getItem('auraforge_muted');
      if (saved === 'true') this.muted = true;
    } catch {
      // Ignore storage access errors
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean) {
    this.muted = val;
    try {
      localStorage.setItem('auraforge_muted', String(val));
    } catch {
      // Ignore storage access errors
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) this.playClick();
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.02, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, volume = 0.08, filterFreq = 900) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.01);
  }

  public playClick() {
    this.playTone(540, 680, 0.06, 'triangle', 0.07);
  }

  public playTransition() {
    this.playTone(330, 440, 0.28, 'sine', 0.09, 0);
    this.playTone(494, 659, 0.34, 'triangle', 0.08, 0.07);
    this.playTone(740, 880, 0.42, 'sine', 0.07, 0.14);
  }

  // Action World
  public playActionSlash() {
    this.playNoise(0.11, 0.12, 1800);
    this.playTone(520, 140, 0.13, 'sawtooth', 0.09);
  }

  public playActionDash() {
    this.playNoise(0.09, 0.08, 2400);
    this.playTone(260, 780, 0.11, 'triangle', 0.08);
  }

  public playHeavyImpact() {
    this.playNoise(0.14, 0.16, 420);
    this.playTone(140, 42, 0.18, 'square', 0.14);
  }

  // Garden World
  public playGardenPlant() {
    this.playTone(240, 320, 0.1, 'sine', 0.09);
    this.playTone(392, 440, 0.14, 'triangle', 0.07, 0.05);
  }

  public playGardenWater() {
    this.playTone(620, 920, 0.09, 'sine', 0.06, 0);
    this.playTone(760, 1140, 0.1, 'sine', 0.05, 0.05);
  }

  public playGardenBloom() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.32, 'sine', 0.07, idx * 0.065);
    });
  }

  // Cat Cafe
  public playCatPurr() {
    this.playTone(125, 110, 0.24, 'triangle', 0.08, 0);
    this.playTone(587, 659, 0.14, 'sine', 0.06, 0.04);
  }

  public playCatTreat() {
    this.playTone(440, 587, 0.1, 'triangle', 0.08, 0);
    this.playTone(659, 880, 0.14, 'sine', 0.08, 0.07);
  }

  // Boutique
  public playStyleSnap() {
    this.playTone(740, 988, 0.09, 'sine', 0.08);
  }

  public playStyleRunway() {
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this.playTone(f, f, 0.28, 'triangle', 0.07, i * 0.06);
    });
  }

  // Space
  public playSpaceScan() {
    this.playTone(280, 960, 0.35, 'sine', 0.09);
    this.playTone(420, 1180, 0.32, 'triangle', 0.05, 0.06);
  }

  public playSpaceCollect() {
    this.playTone(660, 990, 0.14, 'sine', 0.09);
    this.playTone(990, 1320, 0.18, 'triangle', 0.06, 0.06);
  }

  // Deep Sea
  public playDeepSonar() {
    this.playTone(1046, 1020, 0.55, 'sine', 0.11, 0);
    this.playTone(523, 515, 0.65, 'sine', 0.06, 0.08);
  }

  public playDeepRelic() {
    this.playTone(392, 587, 0.26, 'sine', 0.09, 0);
    this.playTone(587, 784, 0.34, 'sine', 0.08, 0.09);
  }

  // Boxing
  public playBoxingBell() {
    this.playTone(920, 910, 0.55, 'triangle', 0.13, 0);
    this.playTone(1380, 1365, 0.45, 'sine', 0.08, 0.01);
  }

  public playBoxingJab() {
    this.playNoise(0.08, 0.14, 1100);
    this.playTone(190, 75, 0.1, 'triangle', 0.13);
  }

  public playBoxingHeavy() {
    this.playNoise(0.15, 0.19, 520);
    this.playTone(150, 44, 0.2, 'sawtooth', 0.15);
  }

  public playBoxingDodge() {
    this.playNoise(0.08, 0.08, 2200);
    this.playTone(340, 520, 0.08, 'sine', 0.07);
  }

  // Racing
  public playRacingNitro() {
    this.playNoise(0.28, 0.11, 1600);
    this.playTone(180, 620, 0.32, 'sawtooth', 0.09);
  }

  public playRacingGate() {
    this.playTone(587, 880, 0.12, 'triangle', 0.09);
    this.playTone(880, 1174, 0.16, 'sine', 0.08, 0.06);
  }

  public playRacingBump() {
    this.playNoise(0.18, 0.16, 360);
    this.playTone(110, 45, 0.18, 'square', 0.12);
  }

  // Victory / Trailer
  public playVictory() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, idx) => {
      this.playTone(n, n, 0.42, 'triangle', 0.09, idx * 0.085);
    });
  }

  public playTrailerCue(sceneIndex: number) {
    const roots = [220, 261.63, 293.66, 329.63, 392, 440];
    const root = roots[sceneIndex % roots.length];
    this.playTone(root, root * 1.005, 0.75, 'sine', 0.08, 0);
    this.playTone(root * 1.5, root * 1.5, 0.65, 'triangle', 0.06, 0.1);
  }
}

export const soundEngine = new SoundEngine();
