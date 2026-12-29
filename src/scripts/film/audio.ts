// Browser-synthesised soundtrack: soft ambient piano at 77 BPM, brush scratches, key clicks.
export const BPM = 77;
export const BEAT = 60 / BPM;

const NOTE = (n: string) => {
  const m = /^([A-G])(#?)(\d)$/.exec(n)!;
  const idx = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C']! + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (idx + (Number(m[3]) + 1) * 12 - 69) / 12);
};

// Cmaj7 – Am7 – Fmaj7 – G6, one bar each, arpeggiated in eighths
const CHORDS = [
  { bass: 'C3', arp: ['E4', 'G4', 'B4', 'D5'] },
  { bass: 'A2', arp: ['C4', 'E4', 'G4', 'A4'] },
  { bass: 'F2', arp: ['A3', 'C4', 'E4', 'G4'] },
  { bass: 'G2', arp: ['B3', 'D4', 'E4', 'G4'] },
];
const PATTERN = [0, 1, 2, 3, 2, 1, 2, 1];

type N = { t: number; f: number; dur: number; vel: number };

export class Sound {
  ctx: AudioContext;
  master: GainNode;
  private piano: GainNode;
  private notes: N[] = [];
  private next = 0;
  private start = 0;
  private noise: AudioBuffer;
  private lastScratch = 0;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);

    // gentle room: generated impulse response
    const verb = this.ctx.createConvolver();
    const len = Math.floor(this.ctx.sampleRate * 2.4);
    const ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    verb.buffer = ir;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.32;
    verb.connect(wet).connect(this.master);

    const tone = this.ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 2400;
    this.piano = this.ctx.createGain();
    this.piano.gain.value = 0.55;
    this.piano.connect(tone);
    tone.connect(this.master);
    tone.connect(verb);

    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }

  /** Lay out the whole piece; notes are scheduled just ahead of time by tick(). */
  begin(total: number) {
    this.ctx.resume();
    this.notes = [];
    const bar = BEAT * 4;
    const bars = Math.ceil(total / bar);
    for (let b = 0; b < bars; b++) {
      const ch = CHORDS[b % CHORDS.length];
      const t0 = b * bar;
      if (t0 >= total - 0.5) break;
      this.notes.push({ t: t0, f: NOTE(ch.bass), dur: bar * 1.1, vel: 0.5 });
      this.notes.push({ t: t0 + 0.02, f: NOTE(ch.bass) * 2, dur: bar, vel: 0.18 });
      PATTERN.forEach((p, k) => {
        const t = t0 + k * (BEAT / 2) + (Math.random() - 0.5) * 0.014;
        if (t < total - 0.3) this.notes.push({ t, f: NOTE(ch.arp[p]), dur: BEAT * 2.2, vel: (k % 2 ? 0.2 : 0.28) + Math.random() * 0.05 });
      });
    }
    // final resolving chord as the last panel holds
    for (const n of ['C3', 'G3', 'E4', 'B4', 'D5']) this.notes.push({ t: total - 0.1, f: NOTE(n), dur: 5, vel: n === 'C3' ? 0.45 : 0.22 });
    this.next = 0;
    this.start = this.ctx.currentTime + 0.08;
  }

  tick() {
    const now = this.ctx.currentTime;
    while (this.next < this.notes.length && this.start + this.notes[this.next].t < now + 0.5) {
      const n = this.notes[this.next++];
      this.note(this.start + n.t, n.f, n.dur, n.vel);
    }
  }

  private note(t: number, f: number, dur: number, vel: number) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.01);
    g.gain.exponentialRampToValueAtTime(vel * 0.3, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.piano);
    const partials: [number, number][] = [[1, 1], [2, 0.42], [3, 0.16], [4.02, 0.07]];
    for (const [m, a] of partials) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.frequency.value = f * m;
      o.detune.value = (Math.random() - 0.5) * 4;
      og.gain.value = a;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  /** Dry brush dragged across paper. */
  scratch(strength = 1) {
    const now = this.ctx.currentTime;
    if (now - this.lastScratch < 0.09) return;
    this.lastScratch = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.6 + Math.random() * 0.6;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + Math.random() * 1600;
    bp.Q.value = 0.9;
    const g = this.ctx.createGain();
    const d = 0.12 + Math.random() * 0.22;
    const v = 0.05 * strength;
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(v, now + 0.03);
    g.gain.linearRampToValueAtTime(v * 0.6, now + d * 0.6);
    g.gain.linearRampToValueAtTime(0, now + d);
    src.connect(bp).connect(g).connect(this.master);
    src.start(now, Math.random() * 0.5, d + 0.05);
  }

  /** Mechanical key click. */
  click() {
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    src.connect(hp).connect(g).connect(this.master);
    src.start(now, Math.random() * 0.8, 0.05);
    const o = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    o.frequency.value = 1400 + Math.random() * 300;
    og.gain.setValueAtTime(0.04, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
    o.connect(og).connect(this.master);
    o.start(now);
    o.stop(now + 0.03);
  }

  setMuted(m: boolean) {
    this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.03);
  }

  stop() {
    this.notes = [];
    this.ctx.close();
  }
}
