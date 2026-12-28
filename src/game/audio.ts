/**
 * Procedural Web Audio synthesizer for Pinecrest Plow.
 * Cozy, playful, punchy mix with soft-limiter dynamics compression and zero external audio assets.
 */
export class PlowAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private scrapeSource: AudioBufferSourceNode | null = null;
  private scrapeFilter: BiquadFilterNode | null = null;
  private scrapeGain: GainNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private masterVolume = 0.9;
  private sfxVolume = 1.0;
  private initialized = false;
  private lastTickTime = 0;
  private lastPreviewTime = 0;
  private onUnlockCallback: ((ctx: AudioContext, dest: AudioNode) => void) | null = null;

  // Pentatonic scale (C major pentatonic) for playful combo chimes
  private readonly scaleHz = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

  private effectiveMasterGain(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1, this.masterVolume)) * 0.96;
  }

  private effectiveSfxGain(): number {
    return Math.max(0, Math.min(1, this.sfxVolume));
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.effectiveMasterGain(), now, 0.035);
    }
  }

  public setVolumes(masterVolume: number, sfxVolume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, masterVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.effectiveMasterGain(), now, 0.035);
    }
    if (this.sfxBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.sfxBus.gain.cancelScheduledValues(now);
      this.sfxBus.gain.setTargetAtTime(this.effectiveSfxGain(), now, 0.035);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getMusicRoute(): { ctx: AudioContext; destination: AudioNode } | null {
    if (!this.initialized || !this.ctx || !this.masterGain) return null;
    return { ctx: this.ctx, destination: this.masterGain };
  }

  public setOnUnlock(cb: (ctx: AudioContext, dest: AudioNode) => void): void {
    this.onUnlockCallback = cb;
    if (this.initialized && this.ctx && this.masterGain) {
      cb(this.ctx, this.masterGain);
    }
  }

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.ctx && this.masterGain && this.onUnlockCallback) {
        this.onUnlockCallback(this.ctx, this.masterGain);
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;
      this.compressor.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.effectiveMasterGain();
      this.masterGain.connect(this.compressor);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.effectiveSfxGain();
      this.sfxBus.connect(this.masterGain);

      // Build reusable soft pink-ish noise buffer (2s loop)
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.45));
      }

      // Cozy truck engine loop
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 240;
      this.engineFilter.Q.value = 2.1;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc1 = this.ctx.createOscillator();
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc1.frequency.value = 54;

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 108;

      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = 0.55;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(osc2Gain);
      osc2Gain.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxBus);

      this.engineOsc1.start();
      this.engineOsc2.start();

      // Continuous snow scraping / ASMR crunch bed
      this.scrapeSource = this.ctx.createBufferSource();
      this.scrapeSource.buffer = this.noiseBuffer;
      this.scrapeSource.loop = true;

      this.scrapeFilter = this.ctx.createBiquadFilter();
      this.scrapeFilter.type = 'bandpass';
      this.scrapeFilter.frequency.value = 720;
      this.scrapeFilter.Q.value = 0.95;

      this.scrapeGain = this.ctx.createGain();
      this.scrapeGain.gain.value = 0;

      this.scrapeSource.connect(this.scrapeFilter);
      this.scrapeFilter.connect(this.scrapeGain);
      this.scrapeGain.connect(this.sfxBus);
      this.scrapeSource.start();

      // Continuous drift swoosh bed
      const driftSource = this.ctx.createBufferSource();
      driftSource.buffer = this.noiseBuffer;
      driftSource.loop = true;

      this.driftFilter = this.ctx.createBiquadFilter();
      this.driftFilter.type = 'bandpass';
      this.driftFilter.frequency.value = 1480;
      this.driftFilter.Q.value = 1.6;

      this.driftGain = this.ctx.createGain();
      this.driftGain.gain.value = 0;

      driftSource.connect(this.driftFilter);
      this.driftFilter.connect(this.driftGain);
      this.driftGain.connect(this.sfxBus);
      driftSource.start();

      // Continuous dynamic wind howling bed
      const windSource = this.ctx.createBufferSource();
      windSource.buffer = this.noiseBuffer;
      windSource.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 320;
      this.windFilter.Q.value = 3.0;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;

      windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.sfxBus);
      windSource.start();

      this.initialized = true;
      if (this.onUnlockCallback && this.ctx && this.masterGain) {
        this.onUnlockCallback(this.ctx, this.masterGain);
      }
    } catch {
      // gracefully ignore audio initialization errors
    }
  }

  public setStormWind(intensity: number, gustActive: boolean): void {
    if (!this.initialized || !this.ctx || !this.windGain || !this.windFilter) return;
    const now = this.ctx.currentTime;
    const targetGain = Math.min(0.38, intensity * 0.24 + (gustActive ? 0.14 : 0));
    this.windGain.gain.setTargetAtTime(targetGain, now, 0.2);
    const targetFreq = 260 + intensity * 380 + (gustActive ? 160 : 0);
    this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.15);
  }

  public playWeatherAlertChime(): void {
    if (!this.initialized || !this.ctx || !this.sfxBus) return;
    try {
      const now = this.ctx.currentTime;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(880, now);
      osc1.frequency.setValueAtTime(1174.66, now + 0.14);
      osc2.frequency.setValueAtTime(440, now);
      osc2.frequency.setValueAtTime(587.33, now + 0.14);

      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.42, now + 0.02);
      g.gain.setValueAtTime(0.42, now + 0.24);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      osc1.connect(g);
      osc2.connect(g);
      g.connect(this.sfxBus);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.62);
      osc2.stop(now + 0.62);
    } catch {
      // ignore
    }
  }

  public updateContinuous(
    active: boolean,
    speedNorm: number,
    snowIntensity: number,
    driftIntensity: number,
    turboActive: boolean,
  ): void {
    if (
      !this.initialized ||
      !this.ctx ||
      !this.engineGain ||
      !this.engineOsc1 ||
      !this.engineOsc2 ||
      !this.engineFilter ||
      !this.scrapeGain ||
      !this.scrapeFilter ||
      !this.driftGain ||
      !this.driftFilter
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      this.scrapeGain.gain.setTargetAtTime(0, now, 0.08);
      this.driftGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const baseFreq = 48 + speedNorm * 66 + (turboActive ? 30 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(200 + speedNorm * 340 + (turboActive ? 260 : 0), now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.14 + speedNorm * 0.17 + (turboActive ? 0.08 : 0), now, 0.06);

    const scrapeVol = Math.min(0.46, snowIntensity * (0.16 + speedNorm * 0.34));
    this.scrapeFilter.frequency.setTargetAtTime(520 + speedNorm * 720 + snowIntensity * 300, now, 0.04);
    this.scrapeGain.gain.setTargetAtTime(scrapeVol, now, 0.045);

    const driftVol = Math.min(0.36, driftIntensity * (0.14 + speedNorm * 0.24));
    this.driftFilter.frequency.setTargetAtTime(1250 + driftIntensity * 880 + speedNorm * 420, now, 0.04);
    this.driftGain.gain.setTargetAtTime(driftVol, now, 0.045);
  }

  public playAudioPreview(): void {
    this.unlock();
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastPreviewTime < 0.18) return;
    this.lastPreviewTime = now;

    [659.25, 880.0].forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playComboTick(comboLevel: number): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastTickTime < 0.075) return;
    this.lastTickTime = now;

    const idx = Math.min(this.scaleHz.length - 1, Math.max(0, comboLevel - 1));
    const freq = this.scaleHz[idx];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.09);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playHorn(): void {
    if (!this.ctx || !this.sfxBus || this.muted || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime;
    // Playful dual-tone vintage truck horn
    [293.66, 369.99].forEach((freq) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.setValueAtTime(freq * 0.985, now + 0.17);
      filt.type = 'lowpass';
      filt.frequency.value = 1350;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.02);
      gain.gain.setValueAtTime(0.24, now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.28);
    });
  }

  public playComboCashIn(comboLevel: number): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = comboLevel >= 5 ? [0, 2, 4, 5, 7] : comboLevel >= 3 ? [0, 2, 4, 5] : [0, 2, 4];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(this.scaleHz[n], t);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playBellPickup(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    [1046.5, 1318.5, 1567.98].forEach((freq, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.035;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.26, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  public playDriftSmash(): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    // Pillowy low thump
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    oGain.gain.setValueAtTime(0.42, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(oGain);
    oGain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.25);

    // Big sparkling snow poof
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(920, now);
    filt.frequency.exponentialRampToValueAtTime(2250, now + 0.22);
    filt.Q.value = 0.7;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.44, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
    src.connect(filt);
    filt.connect(nGain);
    nGain.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 0.31);
  }

  public playSnowmanBoing(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(215, now);
    osc.frequency.exponentialRampToValueAtTime(435, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.26);
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.33);
  }

  public playBump(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.11);
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playTurboStart(): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(340, now);
    filt.frequency.exponentialRampToValueAtTime(2000, now + 0.22);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.sfxBus);
    src.start(now);
    src.stop(now + 0.36);
  }

  public playUpgradeBuy(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    // Playful mechanical double-click + bright brass chime
    [320, 440].forEach((f, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.055);
    });
    [783.99, 1046.5].forEach((f, i) => {
      if (!this.ctx || !this.sfxBus) return;
      const t = now + 0.12 + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playShiftComplete(): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    const now = this.ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0, d: 0.16 },
      { f: 659.25, t: 0.13, d: 0.16 },
      { f: 783.99, t: 0.26, d: 0.16 },
      { f: 1046.5, t: 0.4, d: 0.55 },
      { f: 783.99, t: 0.4, d: 0.55 },
      { f: 659.25, t: 0.4, d: 0.55 },
    ];
    melody.forEach((n) => {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.26, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(this.sfxBus);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    });
  }

  public dispose(): void {
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.scrapeSource?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.sfxBus = null;
    this.compressor = null;
    this.initialized = false;
  }
}
