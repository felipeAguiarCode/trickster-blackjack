import gsap from 'gsap';
import * as THREE from 'three';
import type { Sfx } from '../audio/sfx';
import { t } from '../core/i18n';
import type { Hud } from '../ui/hud';
import { CARD_H, CARD_W, REST_Y, type Card3D, type CardFactory } from './cardMesh';
import type { Stage } from './stage';
import type { Table } from './table';

export interface ShuffleCtx {
  stage: Stage;
  table: Table;
  cards: CardFactory;
  sfx: Sfx;
  hud: Hud;
}

export interface ShuffleOpts {
  /** Frame position (u, v) of the shuffle area. */
  at?: [number, number];
  /** Short version (mid-session reshuffle). */
  quick?: boolean;
  /** Where the deck ends up. 'shoe' loads the deck box; a point leaves the deck there (returned). */
  to?: 'shoe' | THREE.Vector3;
  /** Forces one routine by name (testing). */
  routine?: string;
  /**
   * A boss's entrance: the deck flies as two dragons instead of a routine, and `climax` plays (and is
   * awaited) once they have dived back into the deck, before it goes into the deck box.
   */
  boss?: { climax: () => Promise<void> };
}

const STEP = 0.0026;
/** New-deck order: A..K of spades, hearts, diamonds, clubs. */
const NEW_DECK = Array.from({ length: 52 }, (_, i) => {
  const s = Math.floor(i / 13);
  const j = i % 13;
  return s * 13 + (j === 0 ? 12 : j - 1);
});

type V3 = THREE.Vector3;
const V = (x: number, z: number) => new THREE.Vector3(x, 0, z);
const all = (ps: unknown[]) => Promise.all(ps).then(() => undefined);
const rnd = (a: number) => (Math.random() - 0.5) * a;

/**
 * Every tween of the show goes through here, so the show can run faster than the rest of the game
 * (and speed up on a tap) without touching the global timeline — changing the global time scale
 * mid-game left the next animation scheduled in the future.
 */
const show = { rate: 1, live: new Set<gsap.core.Tween>() };
const tw = (target: object, vars: gsap.TweenVars) => {
  const tween = gsap.to(target, vars);
  tween.timeScale(show.rate);
  show.live.add(tween);
  return tween.then(() => {
    show.live.delete(tween);
  });
};
const wait = (s: number) => tw({ t: 0 }, { t: 1, duration: s, ease: 'none' });

/** Moves a card to (x, z) along a little arc and lands it at height y. */
function hop(c: Card3D, to: V3, y: number, dur: number, delay = 0, h = 0.18, ease = 'power2.inOut') {
  return all([
    tw(c.obj.position, { x: to.x, z: to.z, duration: dur, delay, ease }),
    tw(c.obj.position, { y: y + h, duration: dur / 2, delay, ease: 'sine.out' }).then(() => tw(c.obj.position, { y, duration: dur / 2, ease: 'sine.in' })),
  ]);
}

/** Turns a card over in place (rolls up on its edge, curls a little). */
function turn(c: Card3D, z: number, dur: number, delay = 0, lift = 0.3) {
  return all([
    tw(c.obj.rotation, { z, duration: dur, delay, ease: 'power2.inOut' }),
    tw(c.obj.position, { y: `+=${lift}`, duration: dur / 2, delay, yoyo: true, repeat: 1, ease: 'sine.out' }),
    tw(c.bend, { x: 1.0, duration: dur / 2, delay, yoyo: true, repeat: 1, ease: 'sine.out' }),
  ]);
}

/** Squares a pile at C (bottom to top in `order`). */
function square(order: Card3D[], C: V3, dur = 0.16) {
  return all(order.map((c, i) => all([tw(c.obj.position, { x: C.x, z: C.z, y: REST_Y + i * STEP, duration: dur, ease: 'power2.out' }), tw(c.obj.rotation, { y: 0, duration: dur })])));
}

interface Ctx {
  C: V3;
  sfx: Sfx;
  stage: Stage;
  hud: Hud;
}

// ================================================================= moves (each returns the new order)

/** Ribbon spread along a smile, a wave turns every card face up, then they are swept back face down. */
async function ribbonWave(order: Card3D[], { C, sfx }: Ctx) {
  const R = 2.25;
  const A = 0.6;
  sfx.play('fan');
  await all(
    order.map((c, i) => {
      const th = -A + (2 * A * i) / (order.length - 1);
      return all([
        tw(c.obj.position, { x: C.x + R * Math.sin(th), z: C.z - R * Math.cos(th) + R - 0.05, y: REST_Y + i * 0.0016, duration: 0.34, delay: i * 0.011, ease: 'power2.out' }),
        tw(c.obj.rotation, { y: -th, duration: 0.34, delay: i * 0.011, ease: 'power2.out' }),
      ]);
    }),
  );
  for (let k = 0; k < 6; k++) sfx.play('slide', { vol: 0.25, delay: k * 0.1, rate: 1.2 });
  await all(order.map((c, i) => turn(c, 0, 0.3, i * 0.011, 0.22)));
  await wait(0.3);
  sfx.play('fan', { vol: 0.7 });
  await all(
    order.map((c, i) => {
      const d = (order.length - 1 - i) * 0.009;
      return all([
        tw(c.obj.rotation, { z: Math.PI, y: 0, duration: 0.34, delay: d, ease: 'power2.inOut' }),
        tw(c.obj.position, { x: C.x, z: C.z, duration: 0.42, delay: d + 0.08, ease: 'power2.inOut' }),
        tw(c.obj.position, { y: REST_Y + i * STEP + 0.16, duration: 0.2, delay: d, yoyo: true, repeat: 1, ease: 'sine.out' }),
        tw(c.bend, { x: -0.9, duration: 0.17, delay: d, yoyo: true, repeat: 1 }),
      ]);
    }),
  );
  order.forEach((c, i) => (c.obj.position.y = REST_Y + i * STEP));
  return order;
}

/** Table riffle: split, thumbs lift the inner corners, the halves interleave into the middle. */
async function riffle(stack: Card3D[], { C, sfx }: Ctx) {
  const half = Math.floor(stack.length / 2) + Math.round(rnd(4));
  const left = stack.slice(0, half);
  const right = stack.slice(half);
  const L = V(C.x - 0.5, C.z + 0.1);
  const Rp = V(C.x + 0.5, C.z + 0.1);
  const dur = 0.3;
  await all([
    ...left.map((c, i) => all([hop(c, L, REST_Y + i * STEP, dur, 0, 0.02), tw(c.obj.rotation, { y: 0.24, duration: dur, ease: 'power2.inOut' })])),
    ...right.map((c, i) => all([hop(c, Rp, REST_Y + i * STEP, dur, 0, 0.06), tw(c.obj.rotation, { y: -0.24, duration: dur, ease: 'power2.inOut' })])),
  ]);
  await all([...left.map((c) => tw(c.bend, { x: -0.7, duration: 0.14 })), ...right.map((c) => tw(c.bend, { x: 0.7, duration: 0.14 }))]);
  const order: Card3D[] = [];
  let li = 0;
  let ri = 0;
  let fromLeft = Math.random() < 0.5;
  while (li < left.length || ri < right.length) {
    const n = Math.random() < 0.25 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      if (fromLeft && li < left.length) order.push(left[li++]);
      else if (!fromLeft && ri < right.length) order.push(right[ri++]);
    }
    if (li >= left.length) fromLeft = false;
    else if (ri >= right.length) fromLeft = true;
    else fromLeft = !fromLeft;
  }
  sfx.play('shuffle');
  await all(
    order.map((c, k) => {
      const d = k * 0.019;
      return all([
        tw(c.obj.position, { x: C.x + rnd(0.02), z: C.z + rnd(0.02), y: REST_Y + k * STEP, duration: 0.17, delay: d, ease: 'power2.in' }),
        tw(c.obj.rotation, { y: rnd(0.06), duration: 0.17, delay: d, ease: 'power2.out' }),
        tw(c.bend, { x: 0, duration: 0.12, delay: d + 0.05 }),
      ]);
    }),
  );
  await all(order.map((c) => tw(c.obj.rotation, { y: 0, duration: 0.14 })));
  return order;
}

/** Bridge: arch the deck and let it cascade down. */
async function bridge(order: Card3D[], { sfx }: Ctx) {
  sfx.play('fan', { vol: 0.8 });
  await all(order.map((c, i) => tw(c.obj.position, { y: REST_Y + i * STEP + 0.12, duration: 0.22, ease: 'power2.out' })));
  await all(order.map((c) => tw(c.bend, { y: -1.25, duration: 0.22, ease: 'power2.out' })));
  await all(
    order.map((c, i) =>
      all([
        tw(c.bend, { y: 0, duration: 0.2, delay: i * 0.009, ease: 'power2.in' }),
        tw(c.obj.position, { y: REST_Y + i * STEP, duration: 0.2, delay: i * 0.009, ease: 'bounce.out' }),
      ]),
    ),
  );
  sfx.play('place', { vol: 0.6 });
  await wait(0.12);
  return order;
}

/** Pressure fan: the deck opens into a half wheel around a point near the player, face up, and closes. */
async function fan(order: Card3D[], { C, sfx }: Ctx) {
  const n = order.length;
  const P = V(C.x, C.z + 0.7);
  const R = 0.78;
  const A = 1.2;
  sfx.play('fan');
  await all(
    order.map((c, i) => {
      const th = -A + (2 * A * i) / (n - 1);
      const d = i * 0.007;
      return all([
        tw(c.obj.position, { x: P.x + R * Math.sin(th), z: P.z - R * Math.cos(th), duration: 0.38, delay: d, ease: 'power3.out' }),
        tw(c.obj.position, { y: REST_Y + 0.3 + i * 0.002, duration: 0.19, delay: d, ease: 'sine.out' }).then(() => tw(c.obj.position, { y: REST_Y + 0.02 + i * 0.002, duration: 0.19, ease: 'sine.in' })),
        tw(c.obj.rotation, { y: -th, z: 0, duration: 0.38, delay: d, ease: 'power2.inOut' }),
        tw(c.bend, { x: 0.8, duration: 0.19, delay: d, yoyo: true, repeat: 1 }),
      ]);
    }),
  );
  // a ripple runs through the open fan
  await all(order.map((c, i) => tw(c.obj.position, { y: `+=0.07`, duration: 0.1, delay: i * 0.005, yoyo: true, repeat: 1, ease: 'sine.inOut' })));
  await wait(0.12);
  sfx.play('fan', { vol: 0.7 });
  await all(
    order.map((c, i) => {
      const d = (n - 1 - i) * 0.006;
      return all([
        tw(c.obj.position, { x: C.x, z: C.z, duration: 0.34, delay: d, ease: 'power2.inOut' }),
        tw(c.obj.position, { y: REST_Y + i * STEP + 0.3, duration: 0.17, delay: d, ease: 'sine.out' }).then(() => tw(c.obj.position, { y: REST_Y + i * STEP, duration: 0.17, ease: 'sine.in' })),
        tw(c.obj.rotation, { y: 0, z: Math.PI, duration: 0.34, delay: d, ease: 'power2.inOut' }),
      ]);
    }),
  );
  return order;
}

/** Triple cut with a twirl: three packets fly apart, spin in place and restack in a new order. */
async function packets(order: Card3D[], { C, sfx }: Ctx) {
  const n = order.length;
  const a = Math.floor(n / 3) + Math.round(rnd(4));
  const b = Math.floor((2 * n) / 3) + Math.round(rnd(4));
  const P = [order.slice(0, a), order.slice(a, b), order.slice(b)];
  const spots = [V(C.x - 0.8, C.z + 0.12), V(C.x, C.z - 0.42), V(C.x + 0.8, C.z + 0.12)];
  const dest = [2, 0, 1].sort(() => Math.random() - 0.5);
  sfx.play('shove', { vol: 0.5 });
  await all(P.map((pk, k) => all(pk.map((c, i) => hop(c, spots[dest[k]], REST_Y + i * STEP, 0.3, (2 - k) * 0.08, 0.16 + k * 0.05)))));
  // each packet lifts and spins half a turn
  sfx.play('fan', { vol: 0.5, rate: 1.2 });
  await all(
    P.map((pk, k) => {
      const dir = k % 2 ? 1 : -1;
      return all(
        pk.map((c, i) =>
          all([
            tw(c.obj.rotation, { y: dir * Math.PI, duration: 0.36, delay: k * 0.06, ease: 'power2.inOut' }),
            tw(c.obj.position, { y: REST_Y + i * STEP + 0.14, duration: 0.18, delay: k * 0.06, yoyo: true, repeat: 1, ease: 'sine.out' }),
          ]),
        ),
      );
    }),
  );
  order.forEach((c) => (c.obj.rotation.y = 0));
  // restack: packets come back one on top of the other
  const seq = [1, 2, 0].sort(() => Math.random() - 0.5).map((k) => P[k]);
  const out: Card3D[] = [];
  for (const pk of seq) {
    const base = out.length;
    sfx.play('place', { vol: 0.5 });
    await all(pk.map((c, i) => hop(c, C, REST_Y + (base + i) * STEP, 0.22, 0, 0.12)));
    out.push(...pk);
  }
  return out;
}

/** Card spring: the deck squeezed and sprung in an arc from one side to the other and back. */
async function spring(order: Card3D[], { C, sfx }: Ctx) {
  const L = V(C.x - 0.85, C.z);
  const R = V(C.x + 0.85, C.z);
  await all(order.map((c, i) => hop(c, L, REST_Y + i * STEP + 0.25, 0.22, 0, 0.05)));
  let cur = order;
  for (const [from, to] of [
    [L, R],
    [R, L],
  ] as const) {
    sfx.play('fan', { vol: 0.9, rate: 1.15 });
    const next = [...cur].reverse();
    await all(
      next.map((c, i) => {
        const d = i * 0.0085;
        const y = REST_Y + i * STEP + 0.25;
        return all([
          tw(c.obj.position, { x: to.x, z: to.z + rnd(0.02), duration: 0.32, delay: d, ease: 'none' }),
          tw(c.obj.position, { y: y + 0.6, duration: 0.16, delay: d, ease: 'sine.out' }).then(() => tw(c.obj.position, { y, duration: 0.16, ease: 'sine.in' })),
          tw(c.bend, { y: 1.4, duration: 0.16, delay: d, yoyo: true, repeat: 1, ease: 'sine.inOut' }),
          tw(c.obj.rotation, { x: from.x < to.x ? -0.5 : 0.5, duration: 0.16, delay: d, yoyo: true, repeat: 1 }),
        ]);
      }),
    );
    cur = next;
  }
  sfx.play('place', { vol: 0.5 });
  await all(cur.map((c, i) => hop(c, C, REST_Y + i * STEP, 0.24, 0, 0.04)));
  return cur;
}

/** Waterfall: the deck is lifted and the cards rain down one by one onto the table. */
async function waterfall(order: Card3D[], { C, sfx }: Ctx) {
  const H = V(C.x + 0.18, C.z - 0.25);
  await all(
    order.map((c, i) =>
      all([
        tw(c.obj.position, { x: H.x, z: H.z, y: 0.7 + i * STEP, duration: 0.24, ease: 'power2.out' }),
        tw(c.obj.rotation, { x: -0.35, duration: 0.24 }),
        tw(c.bend, { y: 0.9, duration: 0.24 }),
      ]),
    ),
  );
  sfx.play('fan', { vol: 0.8, rate: 0.9 });
  const out = [...order];
  await all(
    out.map((c, i) => {
      const d = i * 0.011;
      return all([
        tw(c.obj.position, { x: C.x + rnd(0.03), z: C.z + rnd(0.03), y: REST_Y + i * STEP, duration: 0.26, delay: d, ease: 'power2.in' }),
        tw(c.obj.rotation, { x: 0, y: rnd(0.12), duration: 0.26, delay: d }),
        tw(c.bend, { y: 0, x: rnd(0.6), duration: 0.13, delay: d }).then(() => tw(c.bend, { x: 0, duration: 0.13 })),
      ]);
    }),
  );
  sfx.play('place', { vol: 0.5 });
  await square(out, C);
  return out;
}

/** Faro weave: two exact halves pushed corner to corner so they interlace perfectly. */
async function faro(order: Card3D[], { C, sfx }: Ctx) {
  const half = Math.floor(order.length / 2);
  const A = order.slice(0, half);
  const B = order.slice(half);
  const inA = new Set(A);
  await all([
    ...A.map((c, i) => all([hop(c, V(C.x - 0.42, C.z + 0.05), REST_Y + i * STEP, 0.26, 0, 0.04), tw(c.obj.rotation, { y: 0.1, duration: 0.26 })])),
    ...B.map((c, i) => all([hop(c, V(C.x + 0.42, C.z + 0.05), REST_Y + i * STEP, 0.26, 0, 0.1), tw(c.obj.rotation, { y: -0.1, duration: 0.26 })])),
  ]);
  const out: Card3D[] = [];
  for (let i = 0; i < half; i++) out.push(A[i], B[i]);
  for (let i = half; i < B.length; i++) out.push(B[i]);
  sfx.play('shuffle', { rate: 1.25, vol: 0.8 });
  // halves push in: cards weave half way, bowed like a pressed faro
  await all(
    out.map((c, k) =>
      all([
        tw(c.obj.position, { x: C.x + (inA.has(c) ? -0.2 : 0.2), y: REST_Y + k * STEP, duration: 0.3, delay: k * 0.004, ease: 'power2.out' }),
        tw(c.bend, { x: inA.has(c) ? -0.5 : 0.5, duration: 0.3, delay: k * 0.004 }),
      ]),
    ),
  );
  // the woven deck is bowed and springs together
  await all(out.map((c, k) => all([tw(c.bend, { x: 0, y: -0.8, duration: 0.15, delay: k * 0.004 }), tw(c.obj.position, { y: `+=0.06`, duration: 0.15, delay: k * 0.004 })])));
  sfx.play('place', { vol: 0.6 });
  await all(
    out.map((c, k) =>
      all([
        tw(c.bend, { y: 0, duration: 0.16, delay: k * 0.005, ease: 'power2.in' }),
        tw(c.obj.position, { x: C.x, z: C.z, y: REST_Y + k * STEP, duration: 0.18, delay: k * 0.005, ease: 'power2.in' }),
        tw(c.obj.rotation, { y: 0, duration: 0.18, delay: k * 0.005 }),
      ]),
    ),
  );
  return out;
}

/** Overhand shuffle: small packets slide off the top of the raised deck onto a new pile. */
async function overhand(order: Card3D[], { C, sfx }: Ctx) {
  const Hd = V(C.x + 0.5, C.z + 0.05);
  const P = V(C.x - 0.4, C.z);
  await all(
    order.map((c, i) =>
      all([tw(c.obj.position, { x: Hd.x, z: Hd.z, y: 0.32 + i * STEP, duration: 0.22, ease: 'power2.out' }), tw(c.obj.rotation, { z: Math.PI - 0.35, y: 0.08, duration: 0.22 })]),
    ),
  );
  const rest = [...order];
  const out: Card3D[] = [];
  const landing: Promise<void>[] = [];
  while (rest.length) {
    const take = Math.min(rest.length, 4 + Math.floor(Math.random() * 5));
    const pk = rest.splice(rest.length - take, take);
    const base = out.length;
    sfx.play('slide', { vol: 0.45, rate: 1.1 + Math.random() * 0.2 });
    // the packet keeps its order and lands on top of the pile
    landing.push(
      all(
        pk.map((c, i) =>
          all([hop(c, V(P.x + rnd(0.04), P.z + rnd(0.04)), REST_Y + (base + i) * STEP, 0.22, 0, 0.1, 'power2.out'), tw(c.obj.rotation, { z: Math.PI, y: rnd(0.1), duration: 0.22 })]),
        ),
      ),
    );
    out.push(...pk);
    if (rest.length) await wait(0.085);
  }
  await all(landing);
  await wait(0.12);
  await all(out.map((c, i) => all([tw(c.obj.position, { x: C.x, z: C.z, y: REST_Y + i * STEP, duration: 0.22, ease: 'power2.inOut' }), tw(c.obj.rotation, { y: 0, duration: 0.22 })])));
  return out;
}

/** Circle spread: the deck becomes a wheel, a wave turns it face up and it swirls back to the centre. */
async function wheel(order: Card3D[], { C, sfx }: Ctx) {
  const n = order.length;
  const R = 1.05;
  sfx.play('slide', { vol: 0.6 });
  await all(
    order.map((c, i) => {
      const a = (i / n) * Math.PI * 2;
      return all([
        tw(c.obj.position, { x: C.x + R * Math.sin(a), z: C.z - R * Math.cos(a) * 0.92, y: REST_Y + i * 0.0012, duration: 0.34, delay: i * 0.008, ease: 'power2.out' }),
        tw(c.obj.rotation, { y: -a, duration: 0.34, delay: i * 0.008, ease: 'power2.out' }),
      ]);
    }),
  );
  for (let k = 0; k < 5; k++) sfx.play('slide', { vol: 0.25, delay: k * 0.1, rate: 1.25 });
  await all(order.map((c, i) => turn(c, 0, 0.28, i * 0.009, 0.25)));
  await wait(0.18);
  sfx.play('fan', { vol: 0.8 });
  await all(
    order.map((c, i) => {
      const d = (n - 1 - i) * 0.006;
      return all([
        tw(c.obj.position, { x: C.x, z: C.z, duration: 0.42, delay: d, ease: 'power2.in' }),
        tw(c.obj.position, { y: REST_Y + i * STEP + 0.2, duration: 0.21, delay: d, ease: 'sine.out' }).then(() => tw(c.obj.position, { y: REST_Y + i * STEP, duration: 0.21, ease: 'sine.in' })),
        tw(c.obj.rotation, { y: '-=1.4', z: Math.PI, duration: 0.42, delay: d, ease: 'power2.inOut' }),
      ]);
    }),
  );
  await all(order.map((c) => tw(c.obj.rotation, { y: 0, duration: 0.12 })));
  return order;
}

/** Wash (chemmy): the cards are spread face down and swirled around the table, then gathered. */
async function wash(order: Card3D[], { C, sfx }: Ctx) {
  const n = order.length;
  const pol = order.map(() => ({ a: Math.random() * Math.PI * 2, r: 0.25 + Math.random() * 0.95 }));
  const place = (c: Card3D, p: { a: number; r: number }, i: number) => {
    c.obj.position.set(C.x + Math.cos(p.a) * p.r * 1.25, REST_Y + i * 0.0012, C.z + Math.sin(p.a) * p.r * 0.85);
  };
  sfx.play('shove', { vol: 0.7 });
  await all(
    order.map((c, i) => {
      const p = pol[i];
      return all([
        tw(c.obj.position, { x: C.x + Math.cos(p.a) * p.r * 1.25, z: C.z + Math.sin(p.a) * p.r * 0.85, y: REST_Y + i * 0.0012, duration: 0.3, delay: i * 0.004, ease: 'power2.out' }),
        tw(c.obj.rotation, { y: rnd(6), duration: 0.3, delay: i * 0.004 }),
      ]);
    }),
  );
  // two swirls, the second one the other way
  for (const dir of [1, -1]) {
    sfx.play('slide', { vol: 0.5, rate: 0.9 });
    sfx.play('slide', { vol: 0.4, rate: 1.1, delay: 0.2 });
    await all(
      order.map((c, i) => {
        const p = pol[i];
        const a = p.a + dir * (0.9 + Math.random() * 0.5);
        const r = Math.max(0.2, Math.min(1.2, p.r + rnd(0.4)));
        return all([tw(p, { a, r, duration: 0.5, ease: 'sine.inOut', onUpdate: () => place(c, p, i) }), tw(c.obj.rotation, { y: `+=${dir * (0.8 + Math.random())}`, duration: 0.5, ease: 'sine.inOut' })]);
      }),
    );
  }
  // gather into one pile
  const out = [...order].sort(() => Math.random() - 0.5);
  sfx.play('shove', { vol: 0.6 });
  await all(
    out.map((c, i) =>
      all([
        tw(c.obj.position, { x: C.x, z: C.z, y: REST_Y + i * STEP, duration: 0.36, delay: (i / n) * 0.18, ease: 'power2.inOut' }),
        tw(c.obj.rotation, { y: 0, duration: 0.36, delay: (i / n) * 0.18 }),
      ]),
    ),
  );
  return out;
}

// ================================================================= a boss's entrance: the dragons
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

/** Light in the scene: the dragons' glowing heads and the embers they shed (additive sprites, pooled). */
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

  /** A light that stays until disposed (a dragon's head). */
  light(color: THREE.ColorRepresentation, size: number) {
    const s = this.sprite(color);
    s.scale.setScalar(size);
    this.lights.push(s);
    return s;
  }

  /** An ember that drifts and fades. */
  spark(p: V3, color: THREE.ColorRepresentation, size = 0.2, life = 0.7, v = new THREE.Vector3(rnd(0.6), 0.25 + Math.random() * 0.4, rnd(0.6))) {
    if (this.live.length > 260) return;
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

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** 0 → 1 between e0 and e1 (either way round), smoothly. */
const smooth = (e0: number, e1: number, x: number) => {
  const k = clamp((x - e0) / (e1 - e0), 0, 1);
  return k * k * (3 - 2 * k);
};

/**
 * A boss's entrance: the deck stirs (it trembles, a red glow wells up under it, a roar), then rises
 * as two dragons, a crimson one and a golden one, each a chain of cards following its glowing head.
 * They fly over the whole table in a great figure of eight, mirror images of each other: their
 * bodies ripple, a wave turns their scales face up as it runs down them, embers stream from their
 * heads, and whenever the heads cross in the middle the table jolts. Each loop is tighter than the
 * last until they coil into the centre and dive back into one deck, their cards interleaved.
 */
async function dragons(order: Card3D[], { C, sfx, stage, hud }: Ctx) {
  const n = order.length;
  const half = Math.floor(n / 2);
  // the top half is the crimson dragon (its head the top card), the bottom half the golden one
  const chains = [order.slice(half).reverse(), order.slice(0, half).reverse()];
  const colors = [0xff3b2f, 0xffc84a];
  const embers = [
    [0xff3b2f, 0xff7a2a, 0xffb347],
    [0xffc84a, 0xfff1c4, 0xff9d2a],
  ];
  const left = stage.screenToTable(0.1, 0.46);
  const right = stage.screenToTable(0.9, 0.46);
  const top = stage.screenToTable(0.5, 0.2);
  const bottom = stage.screenToTable(0.5, 0.7);
  const Ax = Math.max(0.8, (right.x - left.x) / 2 - CARD_W * 0.6);
  const Az = Math.max(0.6, (bottom.z - top.z) / 2 - CARD_H * 0.45);
  const END = 2;
  // the cards of a body overlap like scales
  const GAP = 0.011;
  // out of the deck the loops open wide at once, and at the end they close in on it
  const amp = (s: number) => smooth(0, 0.3, s) * smooth(END, END - 0.45, s);
  // a figure of eight standing up the table (its tall side), the golden dragon a quarter loop behind
  // the crimson one and mirrored, so they chase each other round it
  const at = (k: number, s: number, out: V3) => {
    const a = amp(s);
    const q = s + k * 0.25;
    return out.set(C.x + (k ? -1 : 1) * Ax * a * Math.sin(4 * Math.PI * q), 0, C.z + Az * a * Math.sin(2 * Math.PI * q));
  };
  const canvas = stage.renderer.domElement;
  const jolt = (x: number) => gsap.fromTo(canvas, { x }, { x: 0, duration: 0.5, ease: 'elastic.out(2.4, 0.3)', clearProps: 'transform' });
  const fx = new Embers(stage.scene);
  const off = stage.onFrame((dt) => fx.update(dt));
  // the screen's edges redden while they fly
  const veil = document.createElement('div');
  veil.style.cssText =
    'position:absolute;inset:0;pointer-events:none;z-index:4;opacity:0;background:radial-gradient(ellipse at 50% 46%, transparent 40%, rgba(120,0,14,.62) 100%)';
  hud.root.appendChild(veil);
  gsap.to(veil, { opacity: 1, duration: 0.6 });
  const pulse = gsap.to(veil, { opacity: 0.55, duration: 0.45, repeat: -1, yoyo: true, delay: 0.6, ease: 'sine.inOut' });
  const heads = colors.map((c) => fx.light(c, 0.01));
  heads.forEach((h) => h.position.set(C.x, REST_Y + 0.2, C.z));
  try {
    // ---- the deck stirs: the boss laughs, the cards riffle
    sfx.bossLaugh();
    sfx.play('shuffle', { vol: 0.8 });
    const stir = { t: 0 };
    await all([
      tw(stir, {
        t: 1,
        duration: 0.75,
        ease: 'none',
        onUpdate: () => {
          const k = stir.t * 0.035;
          order.forEach((c) => c.obj.position.set(C.x + rnd(k), c.obj.position.y, C.z + rnd(k)));
          if (Math.random() < 0.5) fx.spark(new THREE.Vector3(C.x + rnd(CARD_W), REST_Y + 0.05, C.z + rnd(CARD_H)), embers[Math.random() < 0.5 ? 0 : 1][0], 0.18, 0.6);
        },
      }),
      ...heads.map((h) => tw(h.scale, { x: 1.3, y: 1.3, z: 1.3, duration: 0.75, ease: 'power2.in' })),
    ]);
    order.forEach((c) => c.obj.position.set(C.x, c.obj.position.y, C.z));

    // ---- the flight
    const P = new THREE.Vector3();
    const Q = new THREE.Vector3();
    const spot = new THREE.Vector3();
    const H_END = END + (half + 1) * GAP + 0.02;
    const crossings = [0.5, 1, 1.5];
    let crossed = 0;
    let lastWhoosh = 0;
    // each card's own sound: a snap as it leaves the deck, a slap as it lands back on it
    const where = chains.map((c) => c.map(() => 0));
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
      chains.forEach((chain, k) => {
        chain.forEach((c, i) => {
          const s = h - (i + k * 0.5) * GAP;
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
            // home: into the new deck, the two dragons' cards interleaved
            c.obj.position.set(C.x, REST_Y + (2 * i + k) * STEP, C.z);
            c.obj.rotation.set(0, 0, Math.PI);
            c.bend.set(0, 0);
            if (i === 0) heads[k].visible = false;
            return;
          }
          at(k, s, P);
          at(k, Math.min(END, s + 0.004), Q);
          const env = smooth(0, 0.07, s) * smooth(END, END - 0.07, s);
          const wave = Math.sin(i * 0.55 - time * 2.2);
          const y = REST_Y + 0.04 + env * (0.5 + 0.18 * wave + k * 0.28 + (i === 0 ? 0.16 : 0));
          c.obj.position.set(P.x, y, P.z);
          const yaw = Math.atan2(Q.x - P.x, Q.z - P.z);
          // the scales: a ripple of roll, and a wave now and then that turns them face up
          const flash = Math.pow(Math.max(0, Math.sin(i * 0.32 - time * 1.6)), 10);
          c.obj.rotation.set(0, yaw, Math.PI - env * (0.4 * Math.sin(i * 0.8 - time * 2.6) + Math.PI * flash));
          c.bend.set(env * 0.45 * wave, 0);
          if (i === 0) {
            heads[k].position.set(P.x, y + 0.06, P.z);
            heads[k].visible = true;
            const e = embers[k];
            for (let j = 0; j < 2; j++) fx.spark(spot.set(P.x + rnd(0.15), y, P.z + rnd(0.15)), e[(Math.random() * e.length) | 0], 0.16 + Math.random() * 0.14, 0.7);
          }
        });
      });
      // the heads cross in the middle: a rush of air, the table jolts
      if (crossed < crossings.length && h >= crossings[crossed]) {
        crossed++;
        sfx.whoosh(0.12);
        jolt(crossed % 2 ? 7 : -7);
      } else if (h - lastWhoosh > 0.24 && h < END) {
        lastWhoosh = h;
        sfx.play('fan', { vol: 0.45, rate: 1.2 + Math.random() * 0.2 });
      }
    };
    await tw(st, { h: H_END, duration: 5.2, ease: 'sine.inOut', onUpdate: place });
    place();

    // ---- they dive into the deck: a burst of embers out of it
    sfx.whoosh(0.16);
    sfx.play('shove', { vol: 0.7 });
    jolt(9);
    for (let j = 0; j < 70; j++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.6 + Math.random() * 1.6;
      fx.spark(spot.set(C.x, REST_Y + 0.1, C.z), embers[j % 2][(Math.random() * 3) | 0], 0.18 + Math.random() * 0.18, 1.1, new THREE.Vector3(Math.cos(a) * sp, 0.6 + Math.random() * 1.4, Math.sin(a) * sp));
    }
    const out = Array.from({ length: n }, (_, j) => chains[j % 2][Math.floor(j / 2)]);
    return out.filter(Boolean);
  } finally {
    pulse.kill();
    gsap.to(veil, { opacity: 0, duration: 0.6, onComplete: () => veil.remove() });
    heads.forEach((h) => (h.visible = false));
    // the embers burn out on their own, then the lights go
    setTimeout(() => {
      off();
      fx.dispose();
    }, 1600);
  }
}

// ================================================================= routines

type Move = (order: Card3D[], ctx: Ctx) => Promise<Card3D[]>;

/** Opening shows, about the same length each (≈ five seconds at the show's 1.4× rate). */
const FULL: Record<string, Move[]> = {
  classic: [ribbonWave, riffle, bridge],
  fan: [fan, packets, riffle, bridge],
  spring: [spring, faro, waterfall, bridge],
  wheel: [wheel, riffle, bridge],
  overhand: [overhand, riffle, packets, bridge],
  wash: [wash, faro, riffle, bridge],
  cascade: [riffle, waterfall, fan, bridge],
};

/** Mid-session reshuffles (shorter). */
const QUICK: Record<string, Move[]> = {
  riffle: [riffle, bridge],
  faro: [faro, waterfall],
  spring: [spring, bridge],
  overhand: [overhand, riffle],
  cascade: [riffle, waterfall],
};

const last = { full: '', quick: '' };

function pick(set: Record<string, Move[]>, kind: 'full' | 'quick', forced?: string): Move[] {
  if (forced && set[forced]) return set[forced];
  const names = Object.keys(set).filter((k) => k !== last[kind]);
  const name = names[Math.floor(Math.random() * names.length)];
  last[kind] = name;
  return set[name];
}

/** Names of the routines (testing). */
export const SHUFFLE_ROUTINES = { full: Object.keys(FULL), quick: Object.keys(QUICK) };

/**
 * The opening flourish of every table: the deck arrives, a randomly chosen cardistry routine
 * plays (never the same one twice in a row) and the deck goes into the deck box.
 * Tapping the screen speeds it up.
 */
export async function shuffleShow(ctx: ShuffleCtx, o: ShuffleOpts = {}): Promise<Card3D[] | void> {
  const { stage, table, cards, sfx, hud } = ctx;
  const [u, v] = o.at ?? [0.5, 0.47];
  const C = stage.screenToTable(u, v);
  const deck: Card3D[] = NEW_DECK.map((c) => cards.createLite(c));
  show.rate = o.quick ? 1.15 : 1.4;
  let fast = false;
  const speedUp = () => {
    if (fast) return;
    fast = true;
    show.rate *= 3.5;
    for (const tween of show.live) tween.timeScale(show.rate);
  };
  window.addEventListener('pointerdown', speedUp);
  hud.toast(`${t('toast.shuffling')} · ${t('toast.skip')}`, o.quick ? 1400 : 2600);

  const stackAt = (list: Card3D[], p: V3, yaw = 0) =>
    list.forEach((c, i) => {
      c.obj.position.set(p.x, REST_Y + i * STEP, p.z);
      c.obj.rotation.set(0, yaw, Math.PI);
      c.bend.set(0, 0);
    });

  try {
    const mctx: Ctx = { C, sfx, stage, hud };
    let order = deck;
    if (!o.quick) {
      // the deck slides in from the dealer
      const top = stage.screenToTable(u, -0.05);
      stackAt(deck, V(C.x, top.z));
      sfx.play('shove', { vol: 0.7 });
      await all(deck.map((c) => tw(c.obj.position, { z: C.z, duration: 0.42, ease: 'power3.out' })));
    } else stackAt(deck, C);

    // a boss's table: the dragons, then the boss's entrance; any other: a routine
    const moves = o.boss ? [dragons] : pick(o.quick ? QUICK : FULL, o.quick ? 'quick' : 'full', o.routine);
    for (const move of moves) order = await move(order, mctx);
    if (o.boss) await o.boss.climax();

    // the deck is left at a point, or goes into the deck box
    if (o.to instanceof THREE.Vector3) {
      const dest = o.to;
      await all(order.map((c, i) => tw(c.obj.position, { x: dest.x, z: dest.z, y: REST_Y + i * STEP, duration: 0.45, ease: 'power2.inOut' })));
      return order;
    }
    const mouth = table.shoeMouth();
    const yaw = table.shoeYaw;
    sfx.play('shove');
    const clumps = 4;
    const per = Math.ceil(order.length / clumps);
    await all(
      order.map((c, i) => {
        const k = Math.floor(i / per);
        const d = k * 0.1;
        return all([
          tw(c.obj.position, { x: mouth.x, z: mouth.z, y: mouth.y + (i % per) * STEP, duration: 0.42, delay: d, ease: 'power2.inOut' }),
          tw(c.obj.rotation, { y: yaw, duration: 0.42, delay: d, ease: 'power2.inOut' }),
          tw(c.obj.scale, {
            x: 0.35,
            y: 0.35,
            z: 0.35,
            duration: 0.42,
            delay: d,
            ease: 'power2.in',
            onComplete: () => {
              c.obj.visible = false;
              if (i % per === per - 1 || i === order.length - 1) table.setShoeFill((k + 1) / clumps);
            },
          }),
        ]);
      }),
    );
    table.setShoeFill(1);
  } finally {
    window.removeEventListener('pointerdown', speedUp);
    show.rate = 1;
    if (!(o.to instanceof THREE.Vector3)) for (const c of deck) cards.destroy(c);
  }
}
