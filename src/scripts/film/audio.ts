// Browser-synthesised soundtrack: an original trap-style track at 104 BPM. Punchy kick layered with a
// distorted 808 that glides between notes, snappy clap + snare, rolling hats (16ths, 32nd and triplet rolls),
// a warm chord pad and a bell-like lead playing an original four-bar hook, with a build, a drop, a break
// before the gym panel, a second drop and a held ending. Plus brush scratches and key clicks.
// Everything is generated here with Web Audio: no samples, no recorded or borrowed music.
export const BPM = 104;
export const BEAT = 60 / BPM;
const STEP = BEAT / 4; // sixteenth note

const NOTE = (n: string) => {
  const m = /^([A-G])(#?)(\d)$/.exec(n)!;
  const idx = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as 'C']! + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (idx + (Number(m[3]) + 1) * 12 - 69) / 12);
};

// A minor, i – VI – III – VII: Am – F – C – G, one bar each
const CHORDS = [
  { root: 'A1', pad: ['A3', 'C4', 'E4', 'G4'] },
  { root: 'F1', pad: ['A3', 'C4', 'F4', 'A4'] },
  { root: 'C2', pad: ['G3', 'C4', 'E4', 'G4'] },
  { root: 'G1', pad: ['G3', 'B3', 'D4', 'F#4'] },
];
// the hook: [sixteenth step, note, length in steps], one row per bar
const HOOK: [number, string, number][][] = [
  [[0, 'E5', 3], [3, 'D5', 1], [4, 'C5', 2], [6, 'E5', 2], [8, 'A5', 4], [12, 'G5', 2], [14, 'E5', 2]],
  [[0, 'D5', 3], [3, 'C5', 1], [4, 'D5', 2], [6, 'E5', 2], [8, 'C5', 3], [11, 'B4', 1], [12, 'A4', 4]],
  [[0, 'E5', 3], [3, 'D5', 1], [4, 'C5', 2], [6, 'E5', 2], [8, 'A5', 3], [11, 'B5', 1], [12, 'C6', 2], [14, 'B5', 2]],
  [[0, 'G5', 3], [3, 'E5', 1], [4, 'D5', 2], [6, 'B4', 2], [8, 'D5', 2], [10, 'E5', 2], [12, 'G5', 2], [14, 'E5', 2]],
];
// 808 line per bar: [step, length in steps, octave multiplier]
const BASS808: [number, number, number][] = [[0, 6, 1], [6, 2, 1], [10, 3, 1], [14, 2, 2]];
const KICK = [0, 6, 10];
const SNARE = [4, 12];

type Ev = { t: number; play: (when: number) => void };

export class Sound {
  ctx: AudioContext;
  master: GainNode;
  private bus: GainNode;
  private verb: ConvolverNode;
  private delay: DelayNode;
  private drive: WaveShaperNode;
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
    comp.threshold.value = -12;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    comp.release.value = 0.15;
    this.master.connect(comp).connect(this.ctx.destination);

    this.bus = this.ctx.createGain();
    this.bus.gain.value = 0.6;
    this.bus.connect(this.master);

    // short room
    this.verb = this.ctx.createConvolver();
    const len = Math.floor(this.ctx.sampleRate * 1.8);
    const ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.5);
    }
    this.verb.buffer = ir;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.2;
    this.verb.connect(wet).connect(this.bus);

    // dotted-eighth echo for the lead
    this.delay = this.ctx.createDelay(1);
    this.delay.delayTime.value = STEP * 3;
    const fb = this.ctx.createGain();
    fb.gain.value = 0.32;
    const dlp = this.ctx.createBiquadFilter();
    dlp.type = 'lowpass';
    dlp.frequency.value = 3200;
    this.delay.connect(dlp).connect(fb).connect(this.delay);
    const dwet = this.ctx.createGain();
    dwet.gain.value = 0.38;
    dlp.connect(dwet).connect(this.bus);

    // soft clipper that gives the 808 its grit
    this.drive = this.ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) { const x = (i / 511.5) - 1; curve[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); }
    this.drive.curve = curve;
    const dg = this.ctx.createGain();
    dg.gain.value = 0.62;
    this.drive.connect(dg).connect(this.bus);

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
    const drop = BEAT * 6;               // panel 1 is the intro: pad and a filtered hook, then a snare-roll build
    const breakAt = BEAT * 27;           // three beats of air before the gym panel
    const drop2 = BEAT * 30;             // the gym panel: second drop, hook doubled an octave down
    const outro = total - BEAT * 6;      // last panel: drums out, the hook rings over the pad

    for (let b = 0; b < bars; b++) {
      const t0 = b * bar;
      const ci = b % CHORDS.length;
      const ch = CHORDS[ci];
      // pad: one long chord per bar, darker in the intro and the break
      const dark = t0 < drop || (t0 + bar > breakAt && t0 < drop2);
      add(t0, (w) => this.pad(w, ch.pad.map(NOTE), bar, dark ? 900 : 2400));
      for (const [hs, hn, hl] of HOOK[ci]) {
        const t = t0 + hs * STEP;
        const intro = t < drop;
        const second = t >= drop2 && t < outro;
        add(t, (w) => this.lead(w, NOTE(hn), hl * STEP, intro ? 0.55 : 1, intro ? 1400 : 5200));
        if (second) add(t, (w) => this.lead(w, NOTE(hn) / 2, hl * STEP, 0.5, 2600));
      }
      for (let s = 0; s < 16; s++) {
        const t = t0 + s * STEP;
        const drums = t >= drop && t < outro && !(t >= breakAt && t < drop2);
        if (!drums) continue;
        if (KICK.includes(s)) add(t, (w) => this.kick(w));
        if (SNARE.includes(s)) add(t, (w) => { this.clap(w); this.snare(w, 0.5); });
        for (const [bs, bl, mul] of BASS808) {
          if (bs !== s) continue;
          const glideTo = s === 14 ? NOTE(CHORDS[(ci + 1) % 4].root) : 0;
          add(t, (w) => this.b808(w, NOTE(ch.root) * mul, bl * STEP, glideTo));
        }
        // hats: straight sixteenths, with a 32nd roll at the end of odd bars and a triplet roll on beat 3 of every fourth bar
        if (b % 2 === 1 && s >= 12) {
          for (let k = 0; k < 2; k++) add(t + k * STEP / 2, (w) => this.hat(w, false, 0.06 + (s - 12) * 0.02));
        } else if (b % 4 === 2 && s >= 8 && s < 12) {
          if (s === 8) for (let k = 0; k < 6; k++) add(t + k * (STEP * 4) / 6, (w) => this.hat(w, false, 0.08 + k * 0.01));
        } else {
          add(t, (w) => this.hat(w, s === 6 && b % 2 === 0, s % 4 === 0 ? 0.14 : s % 2 ? 0.07 : 0.1));
        }
      }
    }
    // builds: a snare roll that speeds up from sixteenths to 32nds under a riser, a beat of near-silence, then the drop
    const roll = (end: number) => {
      for (let i = 0; i < 8; i++) add(end - BEAT * 3 + i * STEP, (w) => this.snare(w, 0.16 + i * 0.025));
      for (let i = 0; i < 12; i++) add(end - BEAT + i * STEP / 3, (w) => this.snare(w, 0.32 + i * 0.03));
      add(end - BEAT * 3, (w) => this.riser(w, BEAT * 3));
    };
    roll(drop);
    roll(drop2);
    for (const t of [drop, drop2]) add(t, (w) => { this.crash(w); this.impact(w); });
    // final hit as the last panel holds
    add(outro, (w) => this.crash(w));
    add(total - 0.06, (w) => { this.kick(w); this.b808(w, NOTE('A1'), 2.4, 0); this.pad(w, ['A3', 'C4', 'E4', 'A4'].map(NOTE), 2.4, 1800); });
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
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(52, t + 0.06);
    o.connect(this.env(t, 0.9, 0.002, 0.16, this.bus));
    o.start(t);
    o.stop(t + 0.22);
    // click on top so it cuts through the 808
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3000;
    hp.connect(this.bus);
    this.noiseSrc(t, 0.012).connect(this.env(t, 0.35, 0.001, 0.012, hp));
  }

  private b808(t: number, f: number, len: number, glideTo: number) {
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(f * 2.2, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.035);
    if (glideTo) {
      o.frequency.setValueAtTime(f, t + len * 0.55);
      o.frequency.exponentialRampToValueAtTime(glideTo, t + len * 0.95);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.85, t + 0.004);
    g.gain.setValueAtTime(0.85, t + len * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.08);
    o.connect(g).connect(this.drive);
    o.start(t);
    o.stop(t + len + 0.1);
  }

  private clap(t: number) {
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 0.8;
    bp.connect(this.bus);
    bp.connect(this.verb);
    for (const [d, v, len] of [[0, 0.5, 0.015], [0.009, 0.45, 0.015], [0.018, 0.5, 0.015], [0.027, 0.7, 0.16]] as const) {
      this.noiseSrc(t + d, len).connect(this.env(t + d, v, 0.001, len, bp));
    }
  }

  private snare(t: number, vel: number) {
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    hp.connect(this.bus);
    this.noiseSrc(t, 0.11).connect(this.env(t, vel * 0.8, 0.001, 0.11, hp));
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(240, t);
    o.frequency.exponentialRampToValueAtTime(180, t + 0.05);
    o.connect(this.env(t, vel * 0.45, 0.001, 0.07, this.bus));
    o.start(t);
    o.stop(t + 0.1);
  }

  private hat(t: number, open: boolean, vel: number) {
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 8000;
    hp.connect(this.bus);
    const d = open ? 0.22 : 0.03;
    this.noiseSrc(t, d).connect(this.env(t, open ? vel * 0.9 : vel, 0.001, d, hp));
  }

  private pad(t: number, notes: number[], len: number, cutoff: number) {
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    lp.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.08);
    g.gain.setValueAtTime(0.06, t + len * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.25);
    g.connect(lp);
    lp.connect(this.bus);
    lp.connect(this.verb);
    for (const f of notes) {
      for (const det of [-12, 12]) {
        const o = this.ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = det;
        o.connect(g);
        o.start(t);
        o.stop(t + len + 0.3);
      }
    }
  }

  /** Bell-ish lead: square + sine an octave up, pluck envelope, light vibrato, into the echo. */
  private lead(t: number, f: number, len: number, vel: number, cutoff: number) {
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(500, cutoff * 0.4), t + len + 0.1);
    const g = this.ctx.createGain();
    const peak = 0.11 * vel;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(peak * 0.45, t + 0.12);
    g.gain.setValueAtTime(peak * 0.45, t + Math.max(0.12, len - 0.03));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.12);
    g.connect(lp);
    lp.connect(this.bus);
    lp.connect(this.delay);
    lp.connect(this.verb);
    const vib = this.ctx.createOscillator();
    vib.frequency.value = 5.5;
    const vg = this.ctx.createGain();
    vg.gain.value = 6;
    vib.connect(vg);
    const sq = this.ctx.createOscillator();
    sq.type = 'square';
    sq.frequency.value = f;
    const sqg = this.ctx.createGain();
    sqg.gain.value = 0.5;
    sq.connect(sqg).connect(g);
    const bell = this.ctx.createOscillator();
    bell.frequency.value = f * 2;
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.7, t);
    bg.gain.exponentialRampToValueAtTime(0.05, t + 0.3);
    bell.connect(bg).connect(g);
    for (const o of [sq, bell]) { vg.connect(o.detune); o.start(t); o.stop(t + len + 0.15); }
    vib.start(t);
    vib.stop(t + len + 0.15);
  }

  private riser(t: number, dur: number) {
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2;
    bp.frequency.setValueAtTime(400, t);
    bp.frequency.exponentialRampToValueAtTime(7000, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + dur - 0.02);
    g.gain.linearRampToValueAtTime(0, t + dur);
    bp.connect(g).connect(this.bus);
    this.noiseSrc(t, dur).connect(bp);
  }

  private crash(t: number) {
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4500;
    hp.connect(this.bus);
    hp.connect(this.verb);
    this.noiseSrc(t, 1.4).connect(this.env(t, 0.2, 0.002, 1.4, hp));
  }

  /** Low boom under each drop. */
  private impact(t: number) {
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 0.9);
    o.connect(this.env(t, 0.6, 0.003, 1, this.drive));
    o.start(t);
    o.stop(t + 1.05);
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
