// Browser-synthesised soundtrack: an original, upbeat electro hip-hop groove at 104 BPM
// (kick, clap, hats, synth bass and detuned-saw chord stabs), plus brush scratches and key clicks.
// Everything is generated here with Web Audio: no samples, no recorded music.
export const BPM = 104;
export const BEAT = 60 / BPM;
const STEP = BEAT / 4; // sixteenth note

const NOTE = (n: string) => {
  const m = /^([A-G])(#?)(\d)$/.exec(n)!;
  const idx = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C']! + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (idx + (Number(m[3]) + 1) * 12 - 69) / 12);
};

// A minor: Am7 – Fmaj7 – Dm7 – Esus4, one bar each
const CHORDS = [
  { bass: 'A1', stab: ['A3', 'C4', 'E4', 'G4'] },
  { bass: 'F1', stab: ['A3', 'C4', 'E4', 'F4'] },
  { bass: 'D2', stab: ['A3', 'C4', 'D4', 'F4'] },
  { bass: 'E2', stab: ['A3', 'B3', 'E4', 'G#4'] },
];
// sixteenth-step patterns inside one bar
const KICK = [0, 7, 10];
const CLAP = [4, 12];
const STAB: [number, number][] = [[0, 0.32], [3, 0.14], [6, 0.14], [11, 0.2]]; // [step, length s]
const BASS: [number, number, number][] = [[0, 0.3, 1], [7, 0.12, 1], [10, 0.22, 1], [14, 0.1, 2]]; // [step, len, octave mult]

type Ev = { t: number; play: (when: number) => void };

export class Sound {
  ctx: AudioContext;
  master: GainNode;
  private bus: GainNode;
  private verb: ConvolverNode;
  private evs: Ev[] = [];
  private next = 0;
  private start = 0;
  private noise: AudioBuffer;
  private lastScratch = 0;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;
    this.master.connect(comp).connect(this.ctx.destination);

    this.bus = this.ctx.createGain();
    this.bus.gain.value = 0.55;
    this.bus.connect(this.master);

    // short bright room
    this.verb = this.ctx.createConvolver();
    const len = Math.floor(this.ctx.sampleRate * 1.4);
    const ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    }
    this.verb.buffer = ir;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.22;
    this.verb.connect(wet).connect(this.bus);

    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }

  /** Lay out the whole track; events are scheduled just ahead of time by tick(). */
  begin(total: number) {
    this.ctx.resume();
    const ev: Ev[] = [];
    const add = (t: number, play: (w: number) => void) => { if (t < total - 0.02) ev.push({ t, play }); };
    const bar = BEAT * 4;
    const bars = Math.ceil(total / bar);
    const intro = BEAT * 6;              // first panel: hats and filtered stabs only
    const outro = total - BEAT * 6;      // last panel: drums drop out
    const lift = BEAT * 30;              // the gym panel: busier hats and a crash

    for (let b = 0; b < bars; b++) {
      const t0 = b * bar;
      const ch = CHORDS[b % CHORDS.length];
      for (let s = 0; s < 16; s++) {
        const t = t0 + s * STEP;
        const drums = t >= intro && t < outro;
        const swing = s % 2 ? STEP * 0.12 : 0;
        // hats: eighths everywhere, sixteenths after the lift
        if (t < outro && (s % 2 === 0 || (t >= lift && s % 4 === 3))) {
          const open = drums && s === 14 && b % 2 === 1;
          add(t + swing, (w) => this.hat(w, open, s % 4 === 2 ? 0.16 : 0.09));
        }
        if (drums && KICK.includes(s)) add(t, (w) => this.kick(w));
        if (drums && CLAP.includes(s)) add(t, (w) => this.clap(w));
        if (drums) for (const [bs, bl, mul] of BASS) if (bs === s) add(t, (w) => this.bass(w, NOTE(ch.bass) * mul, bl));
        for (const [ss, sl] of STAB) {
          if (ss !== s) continue;
          const cutoff = t < intro ? 700 + (t / intro) * 1800 : 3200;
          if (t < outro || s === 0) add(t, (w) => this.stab(w, ch.stab.map(NOTE), t >= outro ? 0.9 : sl, cutoff));
        }
      }
    }
    // riser into the drop, a crash on the drop and at the gym
    add(intro - BEAT * 2, (w) => this.riser(w, BEAT * 2));
    add(intro, (w) => this.crash(w));
    add(lift, (w) => this.crash(w));
    // final hit as the last panel holds
    add(total - 0.06, (w) => { this.kick(w); this.crash(w); this.stab(w, ['A2', 'E3', 'A3', 'C4', 'E4'].map(NOTE), 2.2, 2600); });
    ev.sort((a, b) => a.t - b.t);
    this.evs = ev;
    this.next = 0;
    this.start = this.ctx.currentTime + 0.08;
  }

  tick() {
    const now = this.ctx.currentTime;
    while (this.next < this.evs.length && this.start + this.evs[this.next].t < now + 0.5) {
      const e = this.evs[this.next++];
      e.play(this.start + e.t);
    }
  }

  private env(t: number, peak: number, attack: number, decay: number, dest: AudioNode) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(dest);
    return g;
  }

  private noiseSrc(t: number, dur: number) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.start(t, Math.random() * 0.5, dur + 0.05);
    return src;
  }

  private kick(t: number) {
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(165, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.13);
    o.connect(this.env(t, 1, 0.003, 0.42, this.bus));
    o.start(t);
    o.stop(t + 0.5);
  }

  private clap(t: number) {
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1500;
    bp.Q.value = 0.9;
    bp.connect(this.bus);
    bp.connect(this.verb);
    for (const [d, v, len] of [[0, 0.5, 0.02], [0.011, 0.45, 0.02], [0.022, 0.6, 0.2]] as const) {
      this.noiseSrc(t + d, len).connect(this.env(t + d, v, 0.002, len, bp));
    }
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    o.connect(this.env(t, 0.18, 0.002, 0.09, this.bus));
    o.start(t);
    o.stop(t + 0.12);
  }

  private hat(t: number, open: boolean, vel: number) {
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    hp.connect(this.bus);
    const d = open ? 0.26 : 0.045;
    this.noiseSrc(t, d).connect(this.env(t, open ? vel * 0.9 : vel, 0.001, d, hp));
  }

  private bass(t: number, f: number, len: number) {
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + len);
    lp.Q.value = 6;
    const g = this.env(t, 0.42, 0.004, len, this.bus);
    lp.connect(g);
    const saw = this.ctx.createOscillator();
    saw.type = 'sawtooth';
    saw.frequency.value = f;
    saw.connect(lp);
    const sub = this.ctx.createOscillator();
    sub.frequency.value = f;
    const sg = this.ctx.createGain();
    sg.gain.value = 0.9;
    sub.connect(sg).connect(g);
    for (const o of [saw, sub]) { o.start(t); o.stop(t + len + 0.05); }
  }

  private stab(t: number, notes: number[], len: number, cutoff: number) {
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(300, cutoff * 0.3), t + len);
    lp.Q.value = 3;
    const g = this.env(t, 0.13, 0.006, len, lp);
    lp.connect(this.bus);
    lp.connect(this.verb);
    for (const f of notes) {
      for (const det of [-9, 0, 9]) {
        const o = this.ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = det;
        o.connect(g);
        o.start(t);
        o.stop(t + len + 0.05);
      }
    }
  }

  private riser(t: number, dur: number) {
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2;
    bp.frequency.setValueAtTime(400, t);
    bp.frequency.exponentialRampToValueAtTime(6000, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + dur);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.02);
    bp.connect(g).connect(this.bus);
    this.noiseSrc(t, dur).connect(bp);
  }

  private crash(t: number) {
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4500;
    hp.connect(this.bus);
    hp.connect(this.verb);
    this.noiseSrc(t, 1.3).connect(this.env(t, 0.2, 0.002, 1.3, hp));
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
    this.evs = [];
    this.ctx.close();
  }
}
