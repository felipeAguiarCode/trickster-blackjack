import gsap from 'gsap';
import * as THREE from 'three';
import type { LaughVoice, Sfx } from '../audio/sfx';
import type { Hud } from '../ui/hud';
import { CARD_H, CARD_W, REST_Y, type Card3D } from './cardMesh';
import { rnd, STEP, tw } from './showClock';
import type { Stage } from './stage';

/**
 * A boss's entrance. Instead of a cardistry routine the deck wakes as beasts of cards (dragons,
 * serpents, a hydra) that fly over the whole table, each a chain of cards following its glowing
 * head: their bodies ripple, a wave turns their scales face up as it runs down them, embers stream
 * from their heads, and when they strike the table jolts, the screen flashes and sparks burst from
 * the heads. Then they dive back into one deck.
 *
 * Every boss fight draws one of the flights (never the one the last boss flew), and every boss
 * has its own colours and its own laugh (a little different every time; sfx.ts).
 */

type V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** 0 → 1 between e0 and e1 (either way round), smoothly. */
const smooth = (e0: number, e1: number, x: number) => {
  const k = clamp((x - e0) / (e1 - e0), 0, 1);
  return k * k * (3 - 2 * k);
};

// ================================================================= light: heads and embers
let glowTex: THREE.Texture | null = null;
/** A soft round light, white at the heart (tinted by each sprite). */
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.7)');
  r.addColorStop(0.6, 'rgba(255,255,255,0.16)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

interface Ember {
  s: THREE.Sprite;
  age: number;
  life: number;
  size: number;
  v: V3;
}

/** Light in the scene: the beasts' glowing heads and the embers they shed (additive sprites, pooled). */
class Embers {
  private free: THREE.Sprite[] = [];
  private live: Ember[] = [];
  private lights: THREE.Sprite[] = [];
  constructor(private scene: THREE.Scene) {}

  private sprite(color: THREE.ColorRepresentation) {
    const s =
      this.free.pop() ??
      new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.material.color.set(color);
    s.material.opacity = 1;
    s.renderOrder = 10;
    s.visible = true;
    this.scene.add(s);
    return s;
  }

  /** A light that stays until disposed (a head). */
  light(color: THREE.ColorRepresentation, size: number) {
    const s = this.sprite(color);
    s.scale.setScalar(size);
    this.lights.push(s);
    return s;
  }

  /** An ember that drifts and fades. */
  spark(p: V3, color: THREE.ColorRepresentation, size = 0.2, life = 0.7, v = new THREE.Vector3(rnd(0.6), 0.25 + Math.random() * 0.4, rnd(0.6))) {
    if (this.live.length > 320) return;
    const s = this.sprite(color);
    s.position.copy(p);
    s.scale.setScalar(size);
    this.live.push({ s, age: 0, life: life * (0.7 + Math.random() * 0.6), size, v });
  }

  update(dt: number) {
    this.live = this.live.filter((e) => {
      e.age += dt;
      const f = 1 - e.age / e.life;
      if (f <= 0) {
        this.scene.remove(e.s);
        this.free.push(e.s);
        return false;
      }
      e.s.position.addScaledVector(e.v, dt);
      e.v.multiplyScalar(Math.pow(0.4, dt));
      e.s.material.opacity = f;
      e.s.scale.setScalar(e.size * (0.4 + 0.6 * f));
      return true;
    });
  }

  dispose() {
    for (const s of [...this.lights, ...this.live.map((e) => e.s), ...this.free]) {
      this.scene.remove(s);
      s.material.dispose();
    }
    this.lights = [];
    this.live = [];
    this.free = [];
  }
}

// ================================================================= the flights
/** The table they fly over: the deck at C, their reach across it (Ax) and up and down it (Az), and `a`, 0 at the deck and 1 in full flight. */
export interface Field {
  C: V3;
  Ax: number;
  Az: number;
  a: (s: number) => number;
}

/** What the deck flies as. */
export interface Flight {
  /** How many beasts the deck splits into (the first is the top of the deck, its head the top card). */
  bodies: number;
  /** How long the flight is, in path time, and in seconds at the show's pace. */
  end: number;
  seconds: number;
  /**
   * Where beast k's body is at path time s (0 → end): x and z on the table, y its height above it.
   * It starts and ends at the deck. Every card of a body follows its head along the same path.
   */
  path: (k: number, s: number, f: Field, out: V3) => V3;
  /** Path times when they strike: a rush of air, the table jolts, the screen flashes, sparks burst from the heads. */
  hits: number[];
  /** Path time between two cards of a body (how much the scales overlap). */
  gap?: number;
  /** How high the bodies ripple. */
  ripple?: number;
  /** Serpents hiss as they strike. */
  hiss?: boolean;
}

/** The table a flight flies over: the deck at C, reaches Ax and Az. */
export const fieldFor = (fl: Flight, C: V3, Ax: number, Az: number): Field => ({
  C,
  Ax,
  Az,
  // out of the deck they open wide at once, and at the end they close in on it
  a: (s) => smooth(0, 0.3, s) * smooth(fl.end, fl.end - 0.45, s),
});

/** A path through key points [s, x, z, y] (x, z in reaches from the deck, y the height), smooth through them (Catmull-Rom). */
function keyed(keys: [number, number, number, number][]): Flight['path'] {
  return (_k, s, f, o) => {
    let j = 0;
    while (j < keys.length - 2 && s > keys[j + 1][0]) j++;
    const p0 = keys[Math.max(0, j - 1)];
    const p1 = keys[j];
    const p2 = keys[j + 1];
    const p3 = keys[Math.min(keys.length - 1, j + 2)];
    const u = clamp((s - p1[0]) / (p2[0] - p1[0]), 0, 1);
    const cr = (i: number) => {
      const [a, b, c, d] = [p0[i], p1[i], p2[i], p3[i]];
      return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
    };
    return o.set(f.C.x + f.Ax * cr(1), cr(3), f.C.z + f.Az * cr(2));
  };
}

export const FLIGHTS: Record<string, Flight> = {
  /** Twin dragons chase each other round a great figure of eight standing up the table, mirror images; the table jolts as their heads cross. */
  dragons: {
    bodies: 2,
    end: 2,
    seconds: 5.2,
    hits: [0.5, 1, 1.5],
    path: (k, s, f, o) => {
      const a = f.a(s);
      const q = s + k * 0.25;
      return o.set(f.C.x + (k ? -1 : 1) * f.Ax * a * Math.sin(2 * TAU * q), 0.5 + k * 0.28, f.C.z + f.Az * a * Math.sin(TAU * q));
    },
  },
  /** One great serpent, the whole deck long, sweeps from side to side up the table and down it in wide S turns, its back rising and falling in humps. */
  serpent: {
    bodies: 1,
    end: 2.4,
    seconds: 6,
    gap: 0.0095,
    ripple: 0.34,
    hiss: true,
    hits: [0.5, 7 / 6, 11 / 6],
    path: (_k, s, f, o) => {
      const a = f.a(s);
      return o.set(f.C.x + f.Ax * a * Math.sin(1.5 * TAU * s), 0.55 + 0.22 * Math.sin(TAU * s), f.C.z - f.Az * a * 0.85 * Math.sin((Math.PI * s) / 1.2));
    },
  },
  /** A hydra: three heads out of the deck, lashing from side to side as they lunge out to the table's edges and draw back, wheeling round the deck between lunges. */
  hydra: {
    bodies: 3,
    end: 2.1,
    seconds: 5.6,
    hiss: true,
    hits: [1 / 3, 1, 5 / 3],
    path: (k, s, f, o) => {
      const reach = f.a(s) * (0.42 + 0.58 * Math.pow(Math.abs(Math.sin(1.5 * Math.PI * s)), 1.6));
      const th = -Math.PI / 2 + (k * TAU) / 3 + (TAU / 3) * s + 0.42 * Math.sin(2.2 * TAU * s + k * 2);
      return o.set(f.C.x + f.Ax * reach * Math.cos(th), 0.4 + 0.12 * k + 0.45 * reach, f.C.z + f.Az * reach * Math.sin(th));
    },
  },
  /** A whirlwind: four dragons wheel round the deck as one, wider and higher, then wrench round the other way and plunge back into it. */
  whirlwind: {
    bodies: 4,
    end: 2,
    seconds: 5,
    ripple: 0.14,
    hits: [1, 1.85],
    path: (k, s, f, o) => {
      const r = 0.92 * f.a(s) * (0.6 + 0.32 * Math.sin(2 * TAU * s));
      const th = (k * TAU) / 4 + 1.6 * TAU * Math.sin((Math.PI * s) / 2);
      return o.set(f.C.x + f.Ax * r * Math.cos(th), 0.3 + 0.95 * Math.sin((Math.PI * s) / 2) + 0.12 * k, f.C.z + f.Az * r * Math.sin(th));
    },
  },
  /** Two serpents twined round each other, sweeping from side to side across the table and up it and back, over and under. */
  twined: {
    bodies: 2,
    end: 2,
    seconds: 5.2,
    ripple: 0.1,
    hits: [0.5, 1, 1.5],
    path: (k, s, f, o) => {
      const a = f.a(s);
      const ph = 3 * TAU * s + k * Math.PI;
      return o.set(f.C.x + f.Ax * a * Math.sin(TAU * s), 0.62 + 0.34 * Math.sin(ph), f.C.z - f.Az * a * 0.6 * Math.sin(Math.PI * s) + 0.42 * a * Math.cos(ph));
    },
  },
  /** A cobra: it coils once round the deck, rears up at the far side of the table swaying from side to side, and strikes down the table at you, twice. */
  cobra: {
    bodies: 1,
    end: 2.6,
    seconds: 6.4,
    gap: 0.0095,
    ripple: 0.1,
    hiss: true,
    hits: [1.58, 2.09],
    path: keyed([
      [0, 0, 0, 0.1],
      [0.15, 0.5, 0.05, 0.3],
      [0.3, 0, 0.5, 0.35],
      [0.45, -0.5, 0.05, 0.4],
      [0.6, 0, -0.4, 0.45],
      [0.75, 0.55, -0.1, 0.5],
      [0.92, 0.2, -0.6, 0.75],
      // reared up at the far side, swaying
      [1.06, -0.65, -0.7, 0.85],
      [1.2, 0.65, -0.65, 0.9],
      [1.34, -0.55, -0.7, 0.85],
      [1.46, 0, -0.85, 0.95],
      // the strike, in a curve down the table
      [1.52, -0.35, -0.1, 0.7],
      [1.58, 0.1, 0.8, 0.3],
      [1.72, 0.45, -0.3, 0.75],
      [1.86, -0.6, -0.65, 0.85],
      [1.98, 0.1, -0.85, 0.95],
      [2.03, 0.4, -0.05, 0.7],
      [2.09, -0.1, 0.85, 0.28],
      // coiling home
      [2.27, -0.45, 0.2, 0.5],
      [2.45, 0, 0.15, 0.25],
      [2.6, 0, 0, 0.05],
    ]),
  },
};

/** Names of the flights (testing). */
export const BOSS_FLIGHTS = Object.keys(FLIGHTS);

// ================================================================= the bosses
/** A beast's colours: its glowing head, and its embers. */
type Palette = [number, number, number];

/** Each boss's two colours (the beasts take them in turn) and laugh. */
export const BOSS_LOOK: Record<number, { palette: [Palette, Palette]; voice: LaughVoice }> = {
  // The Gentleman: crimson and gold, the deep "bwa-ha-ha"
  1: { palette: [[0xff3b2f, 0xff7a2a, 0xffb347], [0xffc84a, 0xfff1c4, 0xff9d2a]], voice: { pitch: 1, has: 6, pace: 1, vowel: 'a', grit: 2.6, echo: [0.21, 0.34] } },
  // The Guardian: steel blue and silver, a slow, deeper "bwo-ho-ho"
  2: { palette: [[0x8fc8ff, 0xd6ecff, 0x5f93f2], [0xe8eef8, 0xffffff, 0xaeb6c1]], voice: { pitch: 0.78, has: 4, pace: 1.3, vowel: 'o', grit: 2, echo: [0.26, 0.38] } },
  // The Butcher: blood and fire, a fast, ragged laugh
  3: { palette: [[0xff2a2a, 0xff5a1a, 0xb3001b], [0xff7a1a, 0xffb347, 0xff3b2f]], voice: { pitch: 0.9, has: 8, pace: 0.8, vowel: 'a', grit: 4.6, echo: [0.16, 0.3] } },
  // The Oracle: emerald and jade, a hollow "hu-hu-hu" in a long echo
  4: { palette: [[0x3dff9a, 0xb8ffcf, 0x19c46e], [0xb8ffcf, 0xffffff, 0x63c46e]], voice: { pitch: 1.3, has: 6, pace: 1.05, vowel: 'u', grit: 1.5, echo: [0.33, 0.5], air: 0.35 } },
  // The Banker: gold on gold, a fat, rolling "ho-ho-ho"
  5: { palette: [[0xffc84a, 0xfff1c4, 0xffa21a], [0xffe7a0, 0xffffff, 0xe8b84e]], voice: { pitch: 1.1, has: 7, pace: 0.85, vowel: 'o', grit: 2.2, echo: [0.2, 0.32] } },
  // The Phantom: violet and ghost white, a breathy laugh that hangs in the air
  6: { palette: [[0xb36bff, 0xe9dcff, 0x7a3cff], [0xe9dcff, 0xffffff, 0xa97ff0]], voice: { pitch: 1.18, has: 5, pace: 1.15, vowel: 'a', grit: 1.2, echo: [0.38, 0.55], air: 0.7 } },
  // The Architect: sapphire and cyan, an even, measured "heh-heh"
  7: { palette: [[0x4f7dff, 0x7fe8ff, 0x2a4fd6], [0x7fe8ff, 0xe0fbff, 0x4f7dff]], voice: { pitch: 0.95, has: 5, pace: 1, vowel: 'e', grit: 2, echo: [0.24, 0.36] } },
  // The Grandmaster: platinum and gold, a very deep, unhurried laugh
  8: { palette: [[0xdfe6ee, 0xffffff, 0xaeb6c1], [0xffd36a, 0xfff1c4, 0xe8b84e]], voice: { pitch: 0.72, has: 4, pace: 1.4, vowel: 'o', grit: 2.8, echo: [0.3, 0.42] } },
  // The Monarch: diamond and royal gold, a long, grand laugh
  9: { palette: [[0x6ff0ff, 0xe0fbff, 0x2fb7d6], [0xffc84a, 0xfff1c4, 0xff9d2a]], voice: { pitch: 0.85, has: 7, pace: 1.12, vowel: 'a', grit: 3, echo: [0.3, 0.45] } },
  // The Joker: purple and acid green, a manic cackle that climbs
  10: { palette: [[0xc04bff, 0xe9b8ff, 0x7a1fff], [0x7dff4a, 0xd4ffb8, 0x3dd62a]], voice: { pitch: 1.65, has: 10, pace: 0.66, vowel: 'e', grit: 2.2, echo: [0.22, 0.4], climb: true } },
};

let lastFlight = '';

/** A flight for the next boss: any but the last one flown. */
function pickFlight(forced?: string) {
  if (forced && FLIGHTS[forced]) return forced;
  const names = BOSS_FLIGHTS.filter((k) => k !== lastFlight);
  lastFlight = names[Math.floor(Math.random() * names.length)];
  return lastFlight;
}

export interface FlightCtx {
  C: V3;
  sfx: Sfx;
  stage: Stage;
  hud: Hud;
}

/** A dark tint of a colour, for the screen's edges. */
const dim = (hex: number, k: number, alpha: number) => `rgba(${Math.round(((hex >> 16) & 255) * k)},${Math.round(((hex >> 8) & 255) * k)},${Math.round((hex & 255) * k)},${alpha})`;

/**
 * The boss of `world` makes its entrance with the deck (bottom to top in `order`; `forced` names a
 * flight, for testing): the deck stirs (it trembles, a glow wells up under it, the boss laughs),
 * the beasts fly, and they dive back into one deck, their cards interleaved. Returns the new order.
 */
export async function bossFlight(order: Card3D[], { C, sfx, stage, hud }: FlightCtx, world = 1, forced?: string): Promise<Card3D[]> {
  const look = BOSS_LOOK[world] ?? BOSS_LOOK[1];
  const fl = FLIGHTS[pickFlight(forced)];
  const n = order.length;
  const m = fl.bodies;
  const cut = (k: number) => Math.round((n * k) / m);
  // beast 0 is the top of the deck, its head the top card
  const bodies = Array.from({ length: m }, (_, k) => order.slice(n - cut(k + 1), n - cut(k)).reverse());
  const pal = (k: number) => look.palette[k % 2];
  const left = stage.screenToTable(0.1, 0.46);
  const right = stage.screenToTable(0.9, 0.46);
  const top = stage.screenToTable(0.5, 0.2);
  const bottom = stage.screenToTable(0.5, 0.7);
  const END = fl.end;
  const GAP = fl.gap ?? 0.011;
  const ripple = fl.ripple ?? 0.18;
  const field = fieldFor(fl, C, Math.max(0.8, (right.x - left.x) / 2 - CARD_W * 0.6), Math.max(0.6, (bottom.z - top.z) / 2 - CARD_H * 0.45));
  const canvas = stage.renderer.domElement;
  const jolt = (x: number) => gsap.fromTo(canvas, { x }, { x: 0, duration: 0.5, ease: 'elastic.out(2.4, 0.3)', clearProps: 'transform' });
  const fx = new Embers(stage.scene);
  const off = stage.onFrame((dt) => fx.update(dt));
  // the screen's edges darken in the boss's colour while they fly, and flash when they strike
  const veil = document.createElement('div');
  veil.style.cssText = `position:absolute;inset:0;pointer-events:none;z-index:4;opacity:0;background:radial-gradient(ellipse at 50% 46%, transparent 40%, ${dim(pal(0)[0], 0.47, 0.64)} 100%)`;
  const flash = document.createElement('div');
  flash.style.cssText = `position:absolute;inset:0;pointer-events:none;z-index:4;opacity:0;mix-blend-mode:screen;background:radial-gradient(ellipse at 50% 46%, ${dim(pal(0)[1], 1, 0.55)}, transparent 70%)`;
  hud.root.append(veil, flash);
  gsap.to(veil, { opacity: 1, duration: 0.6 });
  const pulse = gsap.to(veil, { opacity: 0.55, duration: 0.45, repeat: -1, yoyo: true, delay: 0.6, ease: 'sine.inOut' });
  const heads = bodies.map((_, k) => fx.light(pal(k)[0], 0.01));
  heads.forEach((h) => h.position.set(C.x, REST_Y + 0.2, C.z));
  const spot = new THREE.Vector3();
  const burst = (p: V3, colors: Palette, count: number, speed: number, life: number) => {
    for (let j = 0; j < count; j++) {
      const a = Math.random() * TAU;
      const sp = speed * (0.4 + Math.random());
      fx.spark(spot.copy(p), colors[(Math.random() * 3) | 0], 0.18 + Math.random() * 0.18, life, new THREE.Vector3(Math.cos(a) * sp, 0.5 + Math.random() * 1.3, Math.sin(a) * sp));
    }
  };
  try {
    // ---- the deck stirs: the boss laughs, the cards riffle
    sfx.bossLaugh(look.voice);
    sfx.play('shuffle', { vol: 0.8 });
    const stir = { t: 0 };
    await Promise.all([
      tw(stir, {
        t: 1,
        duration: 0.75,
        ease: 'none',
        onUpdate: () => {
          const k = stir.t * 0.035;
          order.forEach((c) => c.obj.position.set(C.x + rnd(k), c.obj.position.y, C.z + rnd(k)));
          if (Math.random() < 0.5) fx.spark(spot.set(C.x + rnd(CARD_W), REST_Y + 0.05, C.z + rnd(CARD_H)), pal(Math.random() < 0.5 ? 0 : 1)[0], 0.18, 0.6);
        },
      }),
      ...heads.map((h) => tw(h.scale, { x: 1.3, y: 1.3, z: 1.3, duration: 0.75, ease: 'power2.in' })),
    ]);
    order.forEach((c) => c.obj.position.set(C.x, c.obj.position.y, C.z));

    // ---- the flight
    const P = new THREE.Vector3();
    const Q = new THREE.Vector3();
    const lag = (k: number) => k * 0.5 * GAP;
    const longest = Math.max(...bodies.map((b) => b.length));
    const H_END = END + (longest + m * 0.5) * GAP + 0.02;
    let hit = 0;
    let lastFan = 0;
    // each card's own sound: a snap as it leaves the deck, a slap as it lands back on it
    const where = bodies.map((b) => b.map(() => 0));
    let lastTick = 0;
    const tick = (name: 'slide' | 'place', vol: number) => {
      const now = performance.now();
      if (now - lastTick < 36) return;
      lastTick = now;
      sfx.play(name, { vol, rate: 1.1 + Math.random() * 0.35 });
    };
    const st = { h: 0 };
    const place = () => {
      const h = st.h;
      const time = h * 4;
      bodies.forEach((body, k) => {
        body.forEach((c, i) => {
          const s = h - i * GAP - lag(k);
          if (s <= 0) return;
          if (where[k][i] === 0) {
            where[k][i] = 1;
            tick('slide', 0.26);
          }
          if (s >= END) {
            if (where[k][i] !== 2) {
              where[k][i] = 2;
              tick('place', 0.34);
            }
            // home: into the new deck, the beasts' cards interleaved
            c.obj.position.set(C.x, REST_Y + (m * i + k) * STEP, C.z);
            c.obj.rotation.set(0, 0, Math.PI);
            c.bend.set(0, 0);
            if (i === 0) heads[k].visible = false;
            return;
          }
          fl.path(k, s, field, P);
          fl.path(k, Math.min(END, s + 0.004), field, Q);
          const env = smooth(0, 0.07, s) * smooth(END, END - 0.07, s);
          const wave = Math.sin(i * 0.55 - time * 2.2);
          const y = REST_Y + 0.04 + env * (P.y + ripple * wave + (i === 0 ? 0.16 : 0));
          c.obj.position.set(P.x, y, P.z);
          const yaw = Math.atan2(Q.x - P.x, Q.z - P.z);
          // the scales: a ripple of roll, and a wave now and then that turns them face up
          const flare = Math.pow(Math.max(0, Math.sin(i * 0.32 - time * 1.6)), 10);
          c.obj.rotation.set(0, yaw, Math.PI - env * (0.4 * Math.sin(i * 0.8 - time * 2.6) + Math.PI * flare));
          c.bend.set(env * 0.45 * wave, 0);
          if (i === 0) {
            heads[k].position.set(P.x, y + 0.06, P.z);
            heads[k].visible = true;
            const e = pal(k);
            for (let j = 0; j < 2; j++) fx.spark(spot.set(P.x + rnd(0.15), y, P.z + rnd(0.15)), e[(Math.random() * 3) | 0], 0.16 + Math.random() * 0.14, 0.7);
          }
        });
      });
      // a strike: a rush of air (a hiss from a serpent), the table jolts, a flash, sparks burst from the heads
      if (hit < fl.hits.length && h >= fl.hits[hit]) {
        hit++;
        sfx.whoosh(0.14);
        if (fl.hiss) sfx.hiss(0.05);
        jolt(hit % 2 ? 8 : -8);
        gsap.fromTo(flash, { opacity: 1 }, { opacity: 0, duration: 0.4, ease: 'power2.out' });
        heads.forEach((hd, k) => {
          if (hd.visible) burst(hd.position, pal(k), 14, 1.8, 0.8);
        });
      } else if (h - lastFan > 0.24 && h < END) {
        lastFan = h;
        sfx.play('fan', { vol: 0.45, rate: 1.2 + Math.random() * 0.2 });
      }
    };
    await tw(st, { h: H_END, duration: fl.seconds, ease: 'sine.inOut', onUpdate: place });
    place();

    // ---- they dive into the deck: a burst of embers out of it
    sfx.whoosh(0.16);
    sfx.play('shove', { vol: 0.7 });
    jolt(9);
    gsap.fromTo(flash, { opacity: 0.8 }, { opacity: 0, duration: 0.5, ease: 'power2.out' });
    spot.set(C.x, REST_Y + 0.1, C.z);
    const at = spot.clone();
    for (let k = 0; k < 2; k++) burst(at, pal(k), 35, 1.6, 1.1);
    const out: Card3D[] = [];
    bodies.forEach((body, k) => body.forEach((c, i) => (out[m * i + k] = c)));
    return out.filter(Boolean);
  } finally {
    pulse.kill();
    gsap.to(veil, { opacity: 0, duration: 0.6, onComplete: () => veil.remove() });
    gsap.to(flash, { opacity: 0, duration: 0.3, onComplete: () => flash.remove() });
    heads.forEach((h) => (h.visible = false));
    // the embers burn out on their own, then the lights go
    setTimeout(() => {
      off();
      fx.dispose();
    }, 1600);
  }
}
