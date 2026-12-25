export type InstrumentId =
  | "kick"
  | "snare"
  | "hat"
  | "clap"
  | "bass"
  | "lead"
  | "arp"
  | "chord";

export interface BeatStepEvent {
  instrument: InstrumentId;
  note?: string;
  freq?: number;
  velocity?: number;
  code: string;
  lane: number; // 0..3 for Beat Game lanes
}

export interface BeatPreset {
  id: string;
  name: string;
  bpm: number;
  vibe: string;
  pattern: Record<InstrumentId, boolean[]>; // 16 steps
  bassNotes: number[];
  leadNotes: number[];
  chordNotes: number[][];
}

export const INSTRUMENT_META: Record<
  InstrumentId,
  { label: string; key: string; lane: number; shortCode: string }
> = {
  kick: { label: "Kick", key: "A", lane: 0, shortCode: "kick.drop()" },
  snare: { label: "Snare", key: "S", lane: 1, shortCode: "snare.snap()" },
  hat: { label: "Hat", key: "D", lane: 2, shortCode: "hat.tick()" },
  clap: { label: "Clap", key: "F", lane: 3, shortCode: "clap.burst()" },
  bass: { label: "Bass", key: "J", lane: 0, shortCode: "bass.sub()" },
  lead: { label: "Lead", key: "K", lane: 1, shortCode: "synth.lead()" },
  arp: { label: "Arp", key: "L", lane: 2, shortCode: "arp.pulse()" },
  chord: { label: "Chord", key: ";", lane: 3, shortCode: "pad.swell()" },
};

export const INSTRUMENT_ORDER: InstrumentId[] = [
  "kick",
  "snare",
  "hat",
  "clap",
  "bass",
  "lead",
  "arp",
  "chord",
];

// Minor pentatonic / cyber scale frequencies (D minor / F major feel)
export const SCALE_NOTES: Array<{ name: string; freq: number }> = [
  { name: "D3", freq: 146.83 },
  { name: "F3", freq: 174.61 },
  { name: "G3", freq: 196.0 },
  { name: "A3", freq: 220.0 },
  { name: "C4", freq: 261.63 },
  { name: "D4", freq: 293.66 },
  { name: "F4", freq: 349.23 },
  { name: "G4", freq: 392.0 },
  { name: "A4", freq: 440.0 },
  { name: "C5", freq: 523.25 },
  { name: "D5", freq: 587.33 },
  { name: "F5", freq: 698.46 },
];

const b = (str: string): boolean[] =>
  str
    .replace(/\s+/g, "")
    .split("")
    .map((ch) => ch === "1" || ch === "x" || ch === "X");

export const BEAT_PRESETS: BeatPreset[] = [
  {
    id: "midnight",
    name: "Midnight Matrix",
    bpm: 118,
    vibe: "Deep synth pulse",
    pattern: {
      kick:  b("1000 1000 1000 1010"),
      snare: b("0000 1000 0000 1000"),
      hat:   b("1011 1010 1011 1010"),
      clap:  b("0000 1000 0000 1001"),
      bass:  b("1001 0010 1001 0100"),
      lead:  b("0010 0000 0100 0010"),
      arp:   b("1010 1100 1010 1001"),
      chord: b("1000 0000 1000 0000"),
    },
    bassNotes: [73.42, 73.42, 87.31, 65.41, 73.42, 98.0, 87.31, 82.41],
    leadNotes: [293.66, 349.23, 440.0, 392.0, 523.25, 440.0, 349.23, 392.0],
    chordNotes: [
      [146.83, 220.0, 261.63, 349.23],
      [116.54, 174.61, 220.0, 293.66],
    ],
  },
  {
    id: "cyberfunk",
    name: "Neon Bounce",
    bpm: 126,
    vibe: "Energetic groove",
    pattern: {
      kick:  b("1000 1010 1000 1001"),
      snare: b("0000 1001 0000 1000"),
      hat:   b("1110 1110 1110 1111"),
      clap:  b("0000 1000 0010 1000"),
      bass:  b("1010 0101 1010 0110"),
      lead:  b("0101 0010 0101 1000"),
      arp:   b("1101 1011 1101 1010"),
      chord: b("1000 0010 0000 1000"),
    },
    bassNotes: [82.41, 82.41, 98.0, 110.0, 73.42, 82.41, 65.41, 73.42],
    leadNotes: [392.0, 440.0, 523.25, 587.33, 440.0, 392.0, 349.23, 523.25],
    chordNotes: [
      [164.81, 246.94, 329.63, 392.0],
      [130.81, 196.0, 261.63, 329.63],
    ],
  },
  {
    id: "lofi",
    name: "Late Night Drift",
    bpm: 90,
    vibe: "Chill harmonic loop",
    pattern: {
      kick:  b("1000 0010 1001 0000"),
      snare: b("0000 1000 0000 1000"),
      hat:   b("1010 1010 1011 1010"),
      clap:  b("0000 0000 0000 1001"),
      bass:  b("1000 0010 0010 0000"),
      lead:  b("0010 0000 0000 0100"),
      arp:   b("1001 0010 1000 0100"),
      chord: b("1000 0000 0000 0000"),
    },
    bassNotes: [65.41, 73.42, 87.31, 82.41, 65.41, 55.0, 73.42, 65.41],
    leadNotes: [261.63, 329.63, 392.0, 349.23, 293.66, 392.0, 440.0, 329.63],
    chordNotes: [
      [130.81, 196.0, 246.94, 329.63],
      [110.0, 164.81, 196.0, 261.63],
    ],
  },
  {
    id: "drop",
    name: "Overdrive Drop",
    bpm: 138,
    vibe: "Fast club energy",
    pattern: {
      kick:  b("1010 1010 1010 1110"),
      snare: b("0000 1000 0000 1010"),
      hat:   b("1111 1111 1111 1111"),
      clap:  b("0000 1000 0000 1000"),
      bass:  b("1101 0110 1101 0111"),
      lead:  b("1001 0100 1001 0110"),
      arp:   b("1110 1011 1110 1111"),
      chord: b("1000 0000 1000 0010"),
    },
    bassNotes: [55.0, 55.0, 65.41, 55.0, 73.42, 65.41, 82.41, 73.42],
    leadNotes: [440.0, 523.25, 587.33, 698.46, 523.25, 440.0, 392.0, 587.33],
    chordNotes: [
      [110.0, 164.81, 220.0, 329.63],
      [146.83, 220.0, 293.66, 349.23],
    ],
  },
];

export class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private delay: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayMix: GainNode | null = null;
  public analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.72;
  private filterCutoff = 12000;
  private delayAmount = 0.18;

  public ensure(): AudioContext {
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new Ctx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = this.volume;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = this.filterCutoff;
      filter.Q.value = 1.6;

      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.28;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.34;
      const delayMix = ctx.createGain();
      delayMix.gain.value = this.delayAmount;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;

      // Dry path
      filter.connect(masterGain);
      // Delay wet path
      filter.connect(delay);
      delay.connect(delayFeedback);
      delayFeedback.connect(delay);
      delay.connect(delayMix);
      delayMix.connect(masterGain);

      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      // Build reusable white noise buffer for snare / hat / clap
      const bufferSize = ctx.sampleRate * 0.5;
      const noise = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noise.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.filter = filter;
      this.delay = delay;
      this.delayFeedback = delayFeedback;
      this.delayMix = delayMix;
      this.analyser = analyser;
      this.noiseBuffer = noise;
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public setFilterNormalized(norm: number): void {
    // 0 -> 220 Hz (warm muffled), 1 -> 14000 Hz (wide open)
    const clamped = Math.max(0, Math.min(1, norm));
    this.filterCutoff = 220 * Math.pow(14000 / 220, clamped);
    if (this.filter && this.ctx) {
      this.filter.frequency.setTargetAtTime(
        this.filterCutoff,
        this.ctx.currentTime,
        0.025
      );
    }
  }

  public setDelayNormalized(norm: number): void {
    const clamped = Math.max(0, Math.min(1, norm));
    this.delayAmount = clamped * 0.6;
    if (this.delayMix && this.ctx) {
      this.delayMix.gain.setTargetAtTime(
        this.delayAmount,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  public setDelayTime(seconds: number): void {
    if (this.delay && this.ctx) {
      this.delay.delayTime.setTargetAtTime(
        Math.max(0.08, Math.min(0.65, seconds)),
        this.ctx.currentTime,
        0.04
      );
    }
  }

  public trigger(
    instrument: InstrumentId,
    options?: { freq?: number; chord?: number[]; velocity?: number }
  ): void {
    const ctx = this.ensure();
    const out = this.filter;
    if (!out) return;
    const now = ctx.currentTime;
    const vel = options?.velocity ?? 1;

    switch (instrument) {
      case "kick": {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(155, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        gain.gain.setValueAtTime(0.95 * vel, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.36);
        break;
      }
      case "snare": {
        if (this.noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = "highpass";
          bp.frequency.setValueAtTime(900, now);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.45 * vel, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          src.connect(bp);
          bp.connect(g);
          g.connect(out);
          src.start(now);
          src.stop(now + 0.2);
        }
        const body = ctx.createOscillator();
        const bg = ctx.createGain();
        body.type = "triangle";
        body.frequency.setValueAtTime(210, now);
        body.frequency.exponentialRampToValueAtTime(110, now + 0.08);
        bg.gain.setValueAtTime(0.32 * vel, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        body.connect(bg);
        bg.connect(out);
        body.start(now);
        body.stop(now + 0.12);
        break;
      }
      case "hat": {
        if (!this.noiseBuffer) break;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(6500, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18 * vel, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        src.connect(hp);
        hp.connect(g);
        g.connect(out);
        src.start(now);
        src.stop(now + 0.07);
        break;
      }
      case "clap": {
        if (!this.noiseBuffer) break;
        [0, 0.014, 0.028].forEach((offset, idx) => {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer!;
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.setValueAtTime(1400, now + offset);
          bp.Q.value = 1.4;
          const g = ctx.createGain();
          g.gain.setValueAtTime((idx === 2 ? 0.35 : 0.2) * vel, now + offset);
          g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
          src.connect(bp);
          bp.connect(g);
          g.connect(out);
          src.start(now + offset);
          src.stop(now + offset + 0.15);
        });
        break;
      }
      case "bass": {
        const freq = options?.freq ?? 73.42;
        const osc = ctx.createOscillator();
        const sub = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now);
        sub.type = "sine";
        sub.frequency.setValueAtTime(freq * 0.5, now);
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(620, now);
        lp.frequency.exponentialRampToValueAtTime(180, now + 0.22);
        lp.Q.value = 4;
        g.gain.setValueAtTime(0.32 * vel, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(lp);
        sub.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        sub.start(now);
        osc.stop(now + 0.3);
        sub.stop(now + 0.3);
        break;
      }
      case "lead": {
        const freq = options?.freq ?? 349.23;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g = ctx.createGain();
        osc1.type = "sawtooth";
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 1.005, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14 * vel, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc1.connect(g);
        osc2.connect(g);
        g.connect(out);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.4);
        osc2.stop(now + 0.4);
        break;
      }
      case "arp": {
        const freq = options?.freq ?? 440;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(freq, now);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(2200, now);
        lp.frequency.exponentialRampToValueAtTime(500, now + 0.14);
        g.gain.setValueAtTime(0.1 * vel, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(lp);
        lp.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.18);
        break;
      }
      case "chord": {
        const freqs = options?.chord ?? [146.83, 220.0, 261.63, 349.23];
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.12 * vel, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        g.connect(out);
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx % 2 === 0 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(f, now);
          osc.detune.setValueAtTime((idx - 1.5) * 6, now);
          osc.connect(g);
          osc.start(now);
          osc.stop(now + 1.0);
        });
        break;
      }
    }
  }

  public playCanvasNote(normX: number, normY: number): { name: string; freq: number } {
    const idx = Math.max(
      0,
      Math.min(SCALE_NOTES.length - 1, Math.floor(normX * SCALE_NOTES.length))
    );
    const note = SCALE_NOTES[idx];
    this.setFilterNormalized(1 - normY * 0.8);
    this.trigger(normY < 0.45 ? "arp" : "lead", {
      freq: note.freq,
      velocity: 0.75 + (1 - normY) * 0.35,
    });
    return note;
  }

  public playHitFeedback(grade: "perfect" | "good" | "miss"): void {
    const ctx = this.ensure();
    const out = this.masterGain;
    if (!out) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (grade === "perfect") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(698.46, now);
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.09);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    } else if (grade === "good") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    }
    osc.connect(g);
    g.connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }
}

export function buildStepCodeLine(
  instrument: InstrumentId,
  step: number,
  noteLabel?: string
): string {
  const s = String(step + 1).padStart(2, "0");
  switch (instrument) {
    case "kick":
      return `kick.impact({ step: ${s}, punch: 1.0 });`;
    case "snare":
      return `await snare.crack(${s});`;
    case "hat":
      return `hat.tick(${s}); // shimmer`;
    case "clap":
      return `emit("clap", { bar: ${s} });`;
    case "bass":
      return `const sub_${s} = bass.drop("${noteLabel ?? "D1"}");`;
    case "lead":
      return `synth.sing("${noteLabel ?? "D4"}", { glow: true });`;
    case "arp":
      return `yield arp("${noteLabel ?? "F4"}");`;
    case "chord":
      return `await pad.bloom(["Dm7", "BbMaj7"][${step < 8 ? 0 : 1}]);`;
  }
}
