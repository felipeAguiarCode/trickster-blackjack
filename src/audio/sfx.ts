/** Casino sound effects (Kenney "Casino Audio", CC0) plus small synthesized jingles. */

const GROUPS: Record<string, string[]> = {
  slide: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `card-slide-${n}`),
  place: [1, 2, 3, 4].map((n) => `card-place-${n}`),
  shove: [1, 2, 3, 4].map((n) => `card-shove-${n}`),
  fan: ['card-fan-1', 'card-fan-2'],
  shuffle: ['card-shuffle'],
  chip: ['chip-lay-1', 'chip-lay-2', 'chip-lay-3'],
  chips: [1, 2, 3, 4].map((n) => `chips-collide-${n}`),
  handle: [1, 2, 3, 4, 5, 6].map((n) => `chips-handle-${n}`),
  stack: [1, 2, 3, 4, 5, 6].map((n) => `chips-stack-${n}`),
};

export type SfxName = keyof typeof GROUPS;

/** The boss's laugh, overall. */
const LAUGH_GAIN = 0.75;

/** A boss's laugh: how its "bwa-ha-ha" sounds (sfx.bossLaugh; each boss's in table/bossFlight.ts). */
export interface LaughVoice {
  /** Pitch, 1 = The Gentleman's deep 90–130 Hz. */
  pitch: number;
  /** How many "ha"s follow the "bwa". */
  has: number;
  /** How long the syllables are, 1 = The Gentleman's. */
  pace: number;
  /** The vowel: an open "a", a round "o", an "e", a dark "u". */
  vowel: 'a' | 'o' | 'e' | 'u';
  /** How rough the throat is (2.6 The Gentleman's). */
  grit: number;
  /** The hall: the echo's delay (s) and how long it rings (its feedback). */
  echo: [number, number];
  /** How much breath is in the voice (a whispering ghost's, 0.7). */
  air?: number;
  /** The "ha"s climb (a madman's cackle) instead of falling. */
  climb?: boolean;
}

/** The Gentleman's laugh, the one the others vary. */
const BWAHAHA: LaughVoice = { pitch: 1, has: 6, pace: 1, vowel: 'a', grit: 2.6, echo: [0.21, 0.34] };

/** The first three formants of each vowel (a man's voice). */
const VOWELS: Record<LaughVoice['vowel'], [number, number, number]> = {
  a: [700, 1150, 2600],
  o: [480, 820, 2450],
  e: [540, 1650, 2500],
  u: [360, 720, 2350],
};

export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer[]>();
  private lastPick = new Map<string, number>();
  private volume = 0.8;
  private muted = false;

  constructor(private base: string) {
    const unlock = () => {
      this.ensure();
      this.ctx?.resume();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
  }

  private ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  setVolume(v: number, muted: boolean) {
    this.volume = v;
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : v;
  }

  async load(onProgress?: (f: number) => void) {
    const ctx = this.ensure();
    if (!ctx) return;
    const names = Object.values(GROUPS).flat();
    let done = 0;
    const decoded = new Map<string, AudioBuffer>();
    await Promise.all(
      names.map(async (n) => {
        try {
          const res = await fetch(`${this.base}${n}.wav`);
          const buf = await ctx.decodeAudioData(await res.arrayBuffer());
          decoded.set(n, buf);
        } catch {
          /* missing sound: stay silent */
        }
        onProgress?.(++done / names.length);
      }),
    );
    for (const [g, list] of Object.entries(GROUPS)) this.buffers.set(g, list.map((n) => decoded.get(n)).filter(Boolean) as AudioBuffer[]);
  }

  play(name: SfxName, o: { vol?: number; rate?: number; delay?: number } = {}) {
    const ctx = this.ctx;
    const list = this.buffers.get(name);
    if (!ctx || !this.master || !list || !list.length || ctx.state !== 'running') return;
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === this.lastPick.get(name)) i = (i + 1) % list.length;
    this.lastPick.set(name, i);
    const src = ctx.createBufferSource();
    src.buffer = list[i];
    src.playbackRate.value = (o.rate ?? 1) * (0.95 + Math.random() * 0.1);
    const g = ctx.createGain();
    g.gain.value = (o.vol ?? 1) * 0.9;
    src.connect(g).connect(this.master);
    src.start(ctx.currentTime + (o.delay ?? 0));
  }

  private tone(freq: number, at: number, dur: number, type: OscillatorType, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, at + dur);
    o.connect(g).connect(this.master!);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  private ready() {
    return !!(this.ctx && this.master && this.ctx.state === 'running');
  }

  click() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.tone(1650, t, 0.06, 'sine', 0.12);
    this.tone(2480, t, 0.04, 'triangle', 0.05);
  }

  /** Bright arpeggio for a win; `big` adds a shimmering tail (blackjack, top hands). */
  win(big = false) {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    const notes = big ? [784, 988, 1175, 1568, 1976, 2349] : [1047, 1319, 1568, 2093];
    notes.forEach((f, i) => {
      this.tone(f, t + i * 0.075, 0.45, 'triangle', 0.13);
      this.tone(f * 2, t + i * 0.075, 0.25, 'sine', 0.04);
    });
    if (big)
      for (let i = 0; i < 10; i++) this.tone(2600 + Math.random() * 1600, t + 0.45 + i * 0.05, 0.25, 'sine', 0.035);
  }

  lose() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.tone(392, t, 0.28, 'sine', 0.1);
    this.tone(311, t + 0.16, 0.5, 'sine', 0.1);
  }

  push() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.tone(660, t, 0.22, 'sine', 0.08);
    this.tone(660, t + 0.14, 0.22, 'sine', 0.06);
  }

  // ---------------------------------------------------------------- the Slot Machine
  /** The lever: a heavy clack and a spring. */
  slotPull() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.08, 0.14, 'lowpass', 900, 0.8);
    this.tone(140, t, 0.18, 'triangle', 0.12);
    this.tone(620, t + 0.12, 0.25, 'sine', 0.03);
  }

  /** The reels spinning: a run of fast ticks that slows down, `dur` seconds long. */
  slotSpin(dur: number) {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    let at = 0;
    let gap = 0.045;
    while (at < dur) {
      this.noise(t + at, 0.018, 0.05, 'bandpass', 3200, 2.5);
      at += gap;
      gap *= 1.022;
    }
  }

  /** The roulette's pointer clicking over a pin. */
  rouletteTick() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.014, 0.07, 'bandpass', 4200, 3);
    this.tone(2100, t, 0.03, 'square', 0.015);
  }

  /** One reel stopping: a clunk, a little higher for every reel. */
  reelStop(i: number) {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.05, 0.12, 'lowpass', 1400, 1);
    this.tone(220 + i * 30, t, 0.14, 'triangle', 0.09);
    this.tone(880 + i * 120, t + 0.01, 0.2, 'sine', 0.035);
  }

  // ---------------------------------------------------------------- achievements
  /**
   * An achievement unlocking, in the spirit of a console's achievement pop: an airy swell, a warm
   * round "bloop" gliding up, then two soft bells a fifth apart ringing into a short echo. A rare
   * one (gold, platinum) adds a third bell and a sparkle. An original sound, synthesized.
   */
  achievement(rare = false) {
    if (!this.ready()) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + 0.01;
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(this.master!);
    const send = ctx.createGain();
    send.gain.value = 0.28;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.13;
    const fb = ctx.createGain();
    fb.gain.value = 0.3;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3000;
    send.connect(delay).connect(lp).connect(fb).connect(delay);
    lp.connect(out);
    const bus = ctx.createGain();
    bus.connect(out);
    bus.connect(send);
    this.noise(t, 0.42, 0.045, 'bandpass', 450, 0.8, 2800);
    const bloop = (type: OscillatorType, f0: number, f1: number, vol: number) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + 0.085);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(vol * 0.4, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.55);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + 0.6);
    };
    bloop('sine', 233, 466, 0.26);
    bloop('triangle', 466, 932, 0.07);
    const bell = (f: number, at: number, dur: number, vol: number) => {
      for (const [mul, v, d] of [
        [1, 1, 1],
        [1.004, 0.6, 1],
        [2.76, 0.18, 0.3],
      ] as const) {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f * mul;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(vol * v, at + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0006, at + dur * d);
        o.connect(g).connect(bus);
        o.start(at);
        o.stop(at + dur * d + 0.05);
      }
    };
    bell(1318.51, t + 0.07, 0.9, 0.075);
    bell(1975.53, t + 0.17, 1.1, 0.06);
    if (rare) {
      bell(2637.02, t + 0.29, 1.3, 0.05);
      for (let i = 0; i < 6; i++) bell(3500 + Math.random() * 1800, t + 0.36 + i * 0.06, 0.35, 0.016);
    }
    setTimeout(() => out.disconnect(), 2600);
  }

  /** A boss fight begins: a low drum hit under a dark minor chord. */
  bossIntro() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.5, 0.12, 'lowpass', 300, 0.7);
    this.tone(55, t, 1.2, 'triangle', 0.18);
    for (const [f, d] of [
      [220, 0.2],
      [261.6, 0.32],
      [329.6, 0.44],
    ] as const)
      this.tone(f, t + d, 1.4, 'sawtooth', 0.025);
  }

  private noiseBuf: AudioBuffer | null = null;

  /** A burst of filtered white noise (one second of noise, made once). */
  private noise(at: number, dur: number, vol: number, filter: BiquadFilterType, freq: number, q = 1, freqTo?: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer();
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, at);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, at + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + Math.min(0.01, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0008, at + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(at, Math.random() * 0.5);
    src.stop(at + dur + 0.05);
  }

  /**
   * A trump card coming out of the deck with a hit: a rising shimmer as it flies out, a soft snap
   * as it turns over, then a quick run of glassy bells that lands on a chord. Each rarity rings
   * higher and longer: uncommon brighter, rare climbs and sparkles, epic adds a low swell under a
   * longer run, legendary a fanfare chord with a shower of sparkles. `faceDown`: the dealer's, a
   * quieter shimmer and the landing only. Timed to the flight in trump21/trumpUi.ts. Original,
   * synthesized.
   */
  trumpDraw(rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' = 'common', faceDown = false, speed = 1) {
    if (!this.ready()) return;
    const ctx = this.ctx!;
    const k = 1 / Math.max(0.25, speed);
    const t = ctx.currentTime + 0.01;
    this.noise(t, 0.46 * k, faceDown ? 0.025 : 0.05, 'bandpass', 700, 2.2, 6500);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(330, t);
    o.frequency.exponentialRampToValueAtTime(990, t + 0.42 * k);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(faceDown ? 0.015 : 0.03, t + 0.2 * k);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.46 * k);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + 0.5 * k);
    if (faceDown) {
      this.noise(t + 0.5 * k, 0.04, 0.05, 'bandpass', 2200, 1.2);
      this.tone(1568, t + 0.5 * k, 0.25, 'sine', 0.03);
      return;
    }
    const flip = t + 0.43 * k;
    this.noise(flip, 0.035, 0.08, 'highpass', 2800, 0.8);
    this.tone(196, flip, 0.16, 'sine', 0.09);
    const runs = {
      common: [784, 880, 1047, 1319, 1568],
      uncommon: [880, 1047, 1175, 1397, 1760],
      rare: [1047, 1175, 1397, 1568, 2093, 2637],
      epic: [880, 1109, 1319, 1661, 1760, 2217, 2637],
      legendary: [784, 988, 1175, 1568, 1976, 2349, 3136, 3951],
    };
    if (rarity === 'epic' || rarity === 'legendary') {
      // a low swell under the run
      const sw = t + 0.48 * k;
      this.tone(rarity === 'legendary' ? 98 : 110, sw, 1.4, 'triangle', 0.06);
      this.tone(rarity === 'legendary' ? 147 : 165, sw, 1.4, 'sine', 0.04);
    }
    const run = runs[rarity];
    const at0 = t + 0.53 * k;
    run.forEach((f, i) => {
      const at = at0 + i * 0.05 * k;
      this.tone(f, at, 0.42, 'sine', 0.065);
      this.tone(f * 2.005, at, 0.16, 'triangle', 0.018);
    });
    const end = at0 + run.length * 0.05 * k;
    const chord =
      rarity === 'legendary'
        ? [784, 988, 1175, 1568, 1976, 2349]
        : rarity === 'epic'
          ? [880, 1109, 1319, 1760]
          : rarity === 'rare'
            ? [1047, 1319, 1568, 2093]
            : [run[0], run[2], run[4]];
    chord.forEach((f) => {
      this.tone(f, end, 1.1, 'sine', 0.045);
      this.tone(f * 1.003, end, 1.1, 'sine', 0.025);
    });
    const sparkles = { common: 0, uncommon: 4, rare: 10, epic: 14, legendary: 22 }[rarity];
    for (let i = 0; i < sparkles; i++) this.tone(2800 + Math.random() * 2400, end + 0.04 + i * 0.06, 0.3, 'sine', 0.018);
  }

  /** A trump card lifted to be read (held): a soft paper lift. */
  trumpLift() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.09, 0.05, 'bandpass', 1800, 1.4, 3200);
    this.tone(1175, t + 0.02, 0.12, 'sine', 0.025);
  }

  /** A Barrier stopping an attack: a glassy clang with a ring that falls away. */
  barrier() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.06, 0.16, 'bandpass', 3400, 1.6);
    [[620, 0.09, 0.7], [1490, 0.05, 0.45], [2310, 0.03, 0.3]].forEach(([f, v, d]) => this.tone(f, t, d, 'sine', v));
    this.tone(180, t, 0.14, 'triangle', 0.08);
  }

  /** One second of white noise, made once. */
  private noiseBuffer() {
    const ctx = this.ctx!;
    if (!this.noiseBuf) {
      this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noiseBuf;
  }

  // ---------------------------------------------------------------- the booster pack (original, synthesized)
  /** A booster pack lands: a soft thump and a glitter of high bells. */
  boosterDrop() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.3, 0.07, 'lowpass', 420, 0.8);
    this.tone(98, t, 0.45, 'sine', 0.16);
    for (let i = 0; i < 6; i++) this.tone(1900 + i * 240 + Math.random() * 120, t + 0.1 + i * 0.05, 0.4, 'sine', 0.022);
  }

  /** A step of the swipe along the pack's seam: a dry little rip. */
  tearTick() {
    if (!this.ready()) return;
    this.noise(this.ctx!.currentTime, 0.05, 0.045, 'bandpass', 2200 + Math.random() * 1600, 1.4);
  }

  /** The seam gives way: a long foil rip. */
  boosterTear() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.34, 0.13, 'bandpass', 1500, 0.9, 5600);
    this.noise(t + 0.04, 0.24, 0.06, 'highpass', 3200, 0.7);
  }

  /** Light gathering: a swell of rising noise, a climbing tone and a run of bells, `dur` seconds long. */
  boosterCharge(dur = 0.75) {
    if (!this.ready()) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const swell = (src: AudioScheduledSourceNode, f0: number, f1: number, vol: number) => {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 0.9;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + dur);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
      src.connect(f).connect(g).connect(this.master!);
      src.start(t);
      src.stop(t + dur + 0.15);
    };
    const n = ctx.createBufferSource();
    n.buffer = this.noiseBuffer();
    n.loop = true;
    swell(n, 400, 5000, 0.09);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(660, t + dur);
    swell(o, 300, 2400, 0.035);
    for (let i = 0; i < 8; i++) this.tone(880 * Math.pow(1.14, i), t + (dur * i) / 8, 0.22, 'sine', 0.016 + i * 0.003);
  }

  /** The pack bursts open: a deep boom, a bright crack and a shimmering chord. */
  boosterBurst() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.7, 0.17, 'lowpass', 900, 0.7, 110);
    this.tone(62, t, 1, 'sine', 0.24);
    this.tone(124, t, 0.5, 'triangle', 0.07);
    this.noise(t, 0.16, 0.08, 'highpass', 4200, 0.7);
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      this.tone(f, t + 0.05 + i * 0.03, 1.5, 'triangle', 0.045);
      this.tone(f * 2, t + 0.05 + i * 0.03, 0.9, 'sine', 0.016);
    });
    for (let i = 0; i < 14; i++) this.tone(2400 + Math.random() * 2600, t + 0.18 + i * 0.045, 0.3, 'sine', 0.018);
  }

  /** A card locks into its slot in the hand: a click and three bells, higher for the rarer. */
  cardSnap(rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' = 'rare') {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.play('place', { vol: 0.9 });
    const f = { common: 880, uncommon: 987.77, rare: 1174.66, epic: 1318.51, legendary: 1567.98 }[rarity];
    this.tone(f, t + 0.02, 0.5, 'triangle', 0.07);
    this.tone(f * 1.5, t + 0.08, 0.6, 'sine', 0.045);
    this.tone(f * 2, t + 0.14, 0.75, 'sine', 0.03);
  }

  /** A card burns away: a crackle over a falling hiss. */
  cardBurn() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.85, 0.08, 'bandpass', 2800, 0.6, 420);
    for (let i = 0; i < 10; i++) this.noise(t + Math.random() * 0.6, 0.025, 0.07, 'highpass', 3600, 1);
    this.tone(140, t + 0.1, 0.6, 'triangle', 0.05);
  }

  // ---------------------------------------------------------------- a boss's entrance (original, synthesized)
  /**
   * A boss's laugh as its beasts wake: a deep, gravelly villain's "bwa-ha-ha-ha-ha-haaa", echoing as
   * in a great hall, over a rumble. Original and synthesized: a buzzing throat (a saw, and a square an
   * octave below it, roughened) through the formants of a vowel, a breath of noise for each h, the
   * "bwa" gliding up out of an "u". The pitch climbs on the "bwa" and falls through the "ha"s (or
   * climbs, in a cackle). Each boss has its own voice, and no two laughs are quite alike: the pitch,
   * the pace and the number of "ha"s vary a little every time.
   */
  bossLaugh(laugh: LaughVoice = BWAHAHA) {
    if (!this.ready()) return;
    const ctx = this.ctx!;
    const t0 = ctx.currentTime + 0.02;
    const p = laugh.pitch * (1 + (Math.random() - 0.5) * 0.08);
    const pace = laugh.pace * (1 + (Math.random() - 0.5) * 0.12);
    const has = Math.max(3, laugh.has + Math.floor(Math.random() * 3) - 1);
    const air = laugh.air ?? 0;
    // bwa, then the ha's (the last one long): [start, length, pitch from, pitch to]
    const syllables: [number, number, number, number][] = [[0, 0.36 * pace, 90 * p, 122 * p]];
    for (let i = 0; i < has; i++) {
      const last = i === has - 1;
      const f = i / Math.max(1, has - 1);
      const from = laugh.climb ? (last ? 190 : 116 + 66 * f) : last ? 98 : 132 - 34 * f;
      const to = laugh.climb ? (last ? 150 : 110 + 66 * f) : last ? 70 : 122 - 34 * f;
      syllables.push([(0.44 + i * 0.175) * pace, (last ? 0.55 : 0.17) * pace, from * p, to * p]);
    }
    const [lastAt, lastLen] = syllables[syllables.length - 1];
    const length = lastAt + lastLen + 0.1;
    // the hall: a dark echo, and a rumble under it all
    const out = ctx.createGain();
    out.gain.value = LAUGH_GAIN;
    out.connect(this.master!);
    const send = ctx.createGain();
    send.gain.value = 0.28;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = laugh.echo[0];
    const fb = ctx.createGain();
    fb.gain.value = laugh.echo[1];
    const dark = ctx.createBiquadFilter();
    dark.type = 'lowpass';
    dark.frequency.value = 1600;
    send.connect(delay).connect(dark).connect(fb).connect(delay);
    dark.connect(out);
    this.noise(t0, length + 0.3, 0.055, 'lowpass', 160, 0.8, 380);
    // the throat
    const saw = ctx.createOscillator();
    saw.type = 'sawtooth';
    const sub = ctx.createOscillator();
    sub.type = 'square';
    const subGain = ctx.createGain();
    subGain.gain.value = 0.45;
    const flutter = ctx.createOscillator();
    flutter.frequency.value = 29;
    const flutterDepth = ctx.createGain();
    flutterDepth.gain.value = 6;
    flutter.connect(flutterDepth).connect(saw.frequency);
    const voice = ctx.createGain();
    voice.gain.value = 0;
    saw.connect(voice);
    sub.connect(subGain).connect(voice);
    const grit = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i / (curve.length - 1)) * 2 - 1) * laugh.grit);
    grit.curve = curve;
    // a breath for each h
    const breath = ctx.createBufferSource();
    breath.buffer = this.noiseBuffer();
    breath.loop = true;
    const breathGain = ctx.createGain();
    breathGain.gain.value = 0;
    breath.connect(breathGain);
    const throat = ctx.createGain();
    voice.connect(grit).connect(throat);
    breathGain.connect(throat);
    // the mouth: the voice's vowel (a little higher in a higher voice)
    const bus = ctx.createGain();
    const vowel = VOWELS[laugh.vowel].map((f) => f * (1 + (p - 1) * 0.3));
    const formants = (
      [
        [vowel[0], 6, 1.7],
        [vowel[1], 8, 1.05],
        [vowel[2], 10, 0.4],
      ] as const
    ).map(([f, q, g]) => {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = q;
      const level = ctx.createGain();
      level.gain.value = g;
      throat.connect(bp).connect(level).connect(bus);
      return bp;
    });
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3400;
    bus.connect(lp);
    lp.connect(out);
    lp.connect(send);
    syllables.forEach(([at, dur, f0, f1], n) => {
      const t = t0 + at;
      const e = t + dur;
      saw.frequency.setValueAtTime(f0, t);
      saw.frequency.linearRampToValueAtTime(f1, e);
      sub.frequency.setValueAtTime(f0 / 2, t);
      sub.frequency.linearRampToValueAtTime(f1 / 2, e);
      const peak = (n === 0 ? 0.9 : Math.max(0.45, 0.8 - n * 0.05)) * (1 - air * 0.45);
      // the voice comes in after the h (straight away on the b)
      const v = t + (n === 0 ? 0.03 : 0.05);
      voice.gain.setValueAtTime(0, t);
      voice.gain.linearRampToValueAtTime(peak, v + 0.04);
      voice.gain.setValueAtTime(peak, e - 0.06);
      voice.gain.linearRampToValueAtTime(0, e);
      if (n === 0) {
        // the b: the lips burst open and the vowel glides from "u" up to "a"
        this.tone(70, t, 0.12, 'sine', 0.22);
        formants[0].frequency.setValueAtTime(320, t);
        formants[0].frequency.linearRampToValueAtTime(vowel[0], t + 0.14);
        formants[1].frequency.setValueAtTime(800, t);
        formants[1].frequency.linearRampToValueAtTime(vowel[1], t + 0.14);
      } else {
        breathGain.gain.setValueAtTime(0, t);
        breathGain.gain.linearRampToValueAtTime(0.5, t + 0.015);
        breathGain.gain.exponentialRampToValueAtTime(0.03 + air * 0.3, t + 0.07);
        breathGain.gain.setValueAtTime(0.03 + air * 0.3, e - 0.04);
        breathGain.gain.linearRampToValueAtTime(0, e);
      }
    });
    for (const o of [saw, sub, flutter, breath]) {
      o.start(t0);
      o.stop(t0 + length + 0.1);
    }
    setTimeout(() => out.disconnect(), (length + 1.6) * 1000);
  }

  /** A serpent's hiss: a breath of bright noise that swells and dies away. */
  hiss(vol = 0.05) {
    if (!this.ready()) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer();
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(4200, t);
    bp.frequency.linearRampToValueAtTime(6400, t + 0.7);
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.1);
    g.gain.setValueAtTime(vol, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.95);
    src.connect(bp).connect(g).connect(this.master!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 1);
  }

  /** Something big rushing past: a sweep of noise over a low thud. */
  whoosh(vol = 0.1) {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.noise(t, 0.45, vol, 'bandpass', 280, 1.1, 2600);
    this.tone(58, t, 0.35, 'sine', vol * 1.2);
  }

  /** A boss's name strikes the screen: a great drum, a crack, a dark chord and a hiss of cymbal. */
  bossTitle() {
    if (!this.ready()) return;
    const t = this.ctx!.currentTime;
    this.tone(56, t, 1.2, 'sine', 0.3);
    this.tone(84, t, 0.6, 'triangle', 0.1);
    this.noise(t, 0.55, 0.2, 'lowpass', 760, 0.7, 90);
    this.noise(t, 0.12, 0.12, 'highpass', 3000, 0.7);
    [110, 130.81, 164.81, 207.65].forEach((f) => this.tone(f, t + 0.02, 1.9, 'sawtooth', 0.016));
    this.noise(t + 0.04, 1.3, 0.03, 'highpass', 6500, 0.5);
  }
}
