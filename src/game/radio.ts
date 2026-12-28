/**
 * Procedural Web Audio Cozy Alpine Radio synthesizer.
 * Plays warm chill lo-fi & winter acoustic loops offline with zero external audio files.
 */

export interface RadioStation {
  id: string;
  name: string;
  genre: 'Chill Lo-Fi' | 'Winter Acoustic';
  bpm: number;
  description: string;
  accent: string;
}

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'lofi-pine',
    name: 'Pinecrest Lo-Fi',
    genre: 'Chill Lo-Fi',
    bpm: 72,
    description: 'Rhodes hangat, ketukan santai & desis vinyl lembut.',
    accent: '#E6A93B',
  },
  {
    id: 'fireside-guitar',
    name: 'Fireside Acoustic',
    genre: 'Winter Acoustic',
    bpm: 84,
    description: 'Petikan gitar akustik musim dingin yang menenangkan.',
    accent: '#D97B4A',
  },
  {
    id: 'frosty-rhodes',
    name: 'Frosty Rhodes',
    genre: 'Chill Lo-Fi',
    bpm: 64,
    description: 'Akord jazz alpine lambat di bawah bintang malam.',
    accent: '#6CB4EE',
  },
  {
    id: 'snowfall-bells',
    name: 'Snowfall Music Box',
    genre: 'Winter Acoustic',
    bpm: 90,
    description: 'Kotak musik kristal & lonceng salju berkilau.',
    accent: '#9AE6B4',
  },
];

// Helper: MIDI note number to frequency in Hz
function midiHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

interface ChordBar {
  chords: number[]; // MIDI notes
  bass: number;
  melody: (number | null)[]; // 8 eighth-note steps
}

const TRACK_PROGRESSIONS: Record<string, ChordBar[]> = {
  // Fmaj7 - Em7 - Dm7 - Cmaj7 warm lo-fi loop
  'lofi-pine': [
    { chords: [53, 57, 60, 64, 67], bass: 41, melody: [76, null, 72, 74, null, 76, 79, null] },
    { chords: [52, 55, 59, 62, 67], bass: 40, melody: [74, null, 71, null, 69, 71, 74, null] },
    { chords: [50, 53, 57, 60, 64], bass: 38, melody: [72, null, 69, 72, null, 74, 72, null] },
    { chords: [48, 52, 55, 59, 62], bass: 36, melody: [71, null, 67, null, 72, null, 67, null] },
  ],
  // Cozy G - D/F# - Em7 - Cadd9 acoustic fingerpicking
  'fireside-guitar': [
    { chords: [55, 59, 62, 67, 71], bass: 43, melody: [67, 71, 74, 71, 79, 74, 71, 67] },
    { chords: [54, 57, 62, 66, 69], bass: 42, melody: [66, 69, 74, 69, 78, 74, 69, 66] },
    { chords: [52, 55, 59, 62, 67], bass: 40, melody: [64, 67, 71, 67, 76, 71, 67, 64] },
    { chords: [48, 55, 60, 62, 67], bass: 36, melody: [60, 67, 72, 74, 72, 67, 64, 62] },
  ],
  // Dreamy Bbmaj7 - Am7 - Gm7 - Fmaj7 late-night jazz chords
  'frosty-rhodes': [
    { chords: [50, 53, 57, 58, 62], bass: 34, melody: [null, 74, null, 72, 69, null, 70, null] },
    { chords: [48, 52, 55, 57, 60], bass: 33, melody: [null, 72, null, 69, 67, null, 69, null] },
    { chords: [46, 50, 53, 55, 58], bass: 31, melody: [null, 70, null, 67, 65, null, 67, null] },
    { chords: [45, 48, 52, 53, 57], bass: 29, melody: [null, 69, 67, null, 65, null, null, 64] },
  ],
  // Sparkling celesta/music-box winter waltz feel
  'snowfall-bells': [
    { chords: [60, 64, 67], bass: 48, melody: [84, null, 79, 83, null, 79, 76, null] },
    { chords: [57, 60, 64], bass: 45, melody: [81, null, 76, 79, null, 76, 72, null] },
    { chords: [53, 57, 60], bass: 41, melody: [77, null, 72, 76, null, 72, 69, null] },
    { chords: [55, 59, 62], bass: 43, melody: [79, null, 74, 83, null, 79, 74, null] },
  ],
};

export class CozyAlpineRadio {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private vinylSource: AudioBufferSourceNode | null = null;
  private vinylGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private stationId = RADIO_STATIONS[0].id;
  private enabled = true;
  private volume = 0.65;
  private timerId: number | null = null;
  private nextNoteTime = 0;
  private step = 0;

  public attach(ctx: AudioContext, destination: AudioNode): void {
    if (this.ctx === ctx && this.bus) {
      this.syncVinylAndScheduler();
      return;
    }
    this.detach();
    this.ctx = ctx;

    // Gentle lo-fi master filter for cozy warmth
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 2600;
    this.filter.Q.value = 0.5;

    this.bus = ctx.createGain();
    this.bus.gain.value = this.enabled ? this.effectiveGain() : 0;

    this.filter.connect(this.bus);
    this.bus.connect(destination);

    // Subtle crackle / brushed shaker noise buffer
    const sr = ctx.sampleRate;
    const len = sr * 2;
    this.noiseBuffer = ctx.createBuffer(1, len, sr);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      let sample = (Math.random() * 2 - 1) * 0.06;
      // Sparse soft vinyl pops
      if (Math.random() < 0.0014) {
        sample += (Math.random() * 2 - 1) * 0.42;
      }
      data[i] = sample;
    }

    this.vinylGain = ctx.createGain();
    this.vinylGain.gain.value = 0;
    this.vinylGain.connect(this.bus);

    this.vinylSource = ctx.createBufferSource();
    this.vinylSource.buffer = this.noiseBuffer;
    this.vinylSource.loop = true;

    const vinylBp = ctx.createBiquadFilter();
    vinylBp.type = 'bandpass';
    vinylBp.frequency.value = 2800;
    vinylBp.Q.value = 0.8;

    this.vinylSource.connect(vinylBp);
    vinylBp.connect(this.vinylGain);
    this.vinylSource.start();

    this.nextNoteTime = ctx.currentTime + 0.08;
    this.syncVinylAndScheduler();
  }

  private effectiveGain(): number {
    return Math.max(0, Math.min(1, this.volume)) * 0.78;
  }

  public getStation(): RadioStation {
    return RADIO_STATIONS.find((s) => s.id === this.stationId) ?? RADIO_STATIONS[0];
  }

  public getStationId(): string {
    return this.getStation().id;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setState(enabled: boolean, stationId: string, volume: number): void {
    const stationChanged = stationId !== this.stationId;
    this.enabled = enabled;
    this.stationId = RADIO_STATIONS.some((s) => s.id === stationId) ? stationId : RADIO_STATIONS[0].id;
    this.volume = Math.max(0, Math.min(1, volume));

    if (stationChanged) {
      this.step = 0;
      if (this.ctx) {
        this.nextNoteTime = this.ctx.currentTime + 0.06;
      }
    }

    if (this.bus && this.ctx) {
      const now = this.ctx.currentTime;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(this.enabled ? this.effectiveGain() : 0, now, 0.14);
    }

    if (this.filter && this.ctx) {
      const st = this.getStation();
      const targetHz = st.genre === 'Chill Lo-Fi' ? 2150 : 4200;
      this.filter.frequency.setTargetAtTime(targetHz, this.ctx.currentTime, 0.15);
    }

    this.syncVinylAndScheduler();
  }

  private syncVinylAndScheduler(): void {
    if (!this.ctx) return;

    if (this.vinylGain) {
      const st = this.getStation();
      const crackle = this.enabled && st.genre === 'Chill Lo-Fi' ? 0.16 : this.enabled ? 0.03 : 0;
      this.vinylGain.gain.setTargetAtTime(crackle, this.ctx.currentTime, 0.25);
    }

    if (this.enabled && this.timerId === null) {
      this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.05);
      this.timerId = window.setInterval(() => this.scheduler(), 120);
    } else if (!this.enabled && this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private scheduler(): void {
    if (!this.ctx || !this.filter || !this.enabled) return;
    if (this.ctx.state !== 'running') return;

    const st = this.getStation();
    const eighthDur = 60 / st.bpm / 2;
    const lookAhead = 0.28;

    // If tab was backgrounded, snap schedule forward cleanly
    if (this.nextNoteTime < this.ctx.currentTime - 0.5) {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      this.scheduleStep(st, this.step, this.nextNoteTime, eighthDur);
      this.nextNoteTime += eighthDur;
      this.step = (this.step + 1) % 32; // 4 bars * 8 eighth-notes
    }
  }

  private scheduleStep(st: RadioStation, globalStep: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.filter) return;
    const prog = TRACK_PROGRESSIONS[st.id] ?? TRACK_PROGRESSIONS['lofi-pine'];
    const barIdx = Math.floor(globalStep / 8) % prog.length;
    const s = globalStep % 8;
    const bar = prog[barIdx];
    const barDur = stepDur * 8;

    // Gentle lo-fi swing on odd eighth-notes
    const swing = st.genre === 'Chill Lo-Fi' && s % 2 === 1 ? stepDur * 0.14 : 0;
    const t = time + swing;

    if (st.id === 'lofi-pine' || st.id === 'frosty-rhodes') {
      // Warm Rhodes chord pad on beat 1 (and subtle re-articulation on beat 3.5 for Lo-Fi)
      if (s === 0) {
        this.playRhodesChord(bar.chords, t, barDur * 0.96, st.id === 'frosty-rhodes' ? 0.08 : 0.095);
        this.playSoftBass(bar.bass, t, barDur * 0.88, 0.14);
      } else if (st.id === 'lofi-pine' && s === 5) {
        this.playSoftBass(bar.bass + 7, t, stepDur * 2.2, 0.075);
      }

      // Soft brushed lo-fi beat
      if (st.id === 'lofi-pine') {
        if (s === 0 || s === 5) this.playLoFiKick(t, 0.14);
        if (s === 2 || s === 6) this.playSoftSnare(t, 0.06);
        if (s % 2 === 0) this.playShaker(t, 0.025);
      } else {
        if (s === 0) this.playLoFiKick(t, 0.08);
        if (s === 4) this.playShaker(t, 0.022);
      }

      // Sparse cozy melody note
      const mel = bar.melody[s];
      if (mel !== null) {
        this.playRhodesNote(mel, t, stepDur * 2.4, 0.065);
      }
    } else if (st.id === 'fireside-guitar') {
      // Fingerpicked winter acoustic guitar arpeggio
      const note = bar.melody[s];
      if (note !== null) {
        this.playAcousticPluck(note, t, stepDur * 2.8, s === 0 ? 0.12 : 0.085);
      }
      if (s === 0 || s === 4) {
        this.playAcousticPluck(bar.bass + (s === 4 ? 7 : 0), t, barDur * 0.52, 0.11);
      }
      // Subtle ambient warmth pad on bar start
      if (s === 0) {
        this.playWarmPad(bar.chords.slice(0, 3), t, barDur * 1.02, 0.028);
      }
    } else {
      // Snowfall Music Box: sparkling celesta + soft alpine harp chord
      if (s === 0) {
        this.playWarmPad(bar.chords, t, barDur * 1.02, 0.036);
        this.playSoftBass(bar.bass, t, barDur * 0.72, 0.085);
      }
      if (s === 1 || s === 4) {
        const arp = bar.chords[s === 1 ? 1 : 2];
        this.playMusicBox(arp + 12, t, stepDur * 3.0, 0.055);
      }
      const mel = bar.melody[s];
      if (mel !== null) {
        this.playMusicBox(mel, t, stepDur * 3.4, 0.075);
      }
    }
  }

  private playRhodesChord(notes: number[], t: number, dur: number, vol: number): void {
    notes.forEach((n, i) => {
      // Tiny strum stagger for organic human feel
      this.playRhodesNote(n, t + i * 0.018, dur, vol * 0.65);
    });
  }

  private playRhodesNote(midi: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const freq = midiHz(midi);
    const osc = this.ctx.createOscillator();
    const bell = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const bellG = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    // Subtle warm tape pitch drift
    osc.detune.setValueAtTime((Math.random() - 0.5) * 6, t);

    bell.type = 'triangle';
    bell.frequency.setValueAtTime(freq * 2, t);
    bellG.gain.setValueAtTime(vol * 0.25, t);
    bellG.gain.exponentialRampToValueAtTime(0.0005, t + Math.min(0.35, dur * 0.4));

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    osc.connect(g);
    bell.connect(bellG);
    bellG.connect(g);
    g.connect(this.filter);

    osc.start(t);
    bell.start(t);
    osc.stop(t + dur + 0.05);
    bell.stop(t + dur + 0.05);
  }

  private playWarmPad(notes: number[], t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    notes.forEach((m) => {
      if (!this.ctx || !this.filter) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiHz(m), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.35);
      g.gain.setValueAtTime(vol * 0.85, t + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      osc.connect(g);
      g.connect(this.filter);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  private playAcousticPluck(midi: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const freq = midiHz(midi);
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(freq * 4.5, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.4), t + dur * 0.65);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(this.filter);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  private playMusicBox(midi: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const freq = midiHz(midi);
    const osc = this.ctx.createOscillator();
    const shimmer = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const sG = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(freq * 2.996, t);

    sG.gain.setValueAtTime(vol * 0.22, t);
    sG.gain.exponentialRampToValueAtTime(0.0005, t + 0.22);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0004, t + dur);

    osc.connect(g);
    shimmer.connect(sG);
    sG.connect(g);
    g.connect(this.filter);
    osc.start(t);
    shimmer.start(t);
    osc.stop(t + dur + 0.05);
    shimmer.stop(t + dur + 0.05);
  }

  private playSoftBass(midi: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiHz(midi), t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.028);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    osc.connect(g);
    g.connect(this.filter);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  private playLoFiKick(t: number, vol: number): void {
    if (!this.ctx || !this.filter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.filter);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  private playSoftSnare(t: number, vol: number): void {
    if (!this.ctx || !this.filter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1400;
    filt.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.filter);
    src.start(t);
    src.stop(t + 0.12);
  }

  private playShaker(t: number, vol: number): void {
    if (!this.ctx || !this.filter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 4600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.055);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.filter);
    src.start(t);
    src.stop(t + 0.065);
  }

  private detach(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    try {
      this.vinylSource?.stop();
    } catch {
      // ignore
    }
    this.vinylSource = null;
    this.vinylGain = null;
    this.filter = null;
    this.bus = null;
    this.ctx = null;
  }

  public dispose(): void {
    this.detach();
  }
}
