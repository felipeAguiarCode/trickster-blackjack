import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getLang, setLang } from '../src/core/i18n';
import { WORLDS } from '../src/games/trump21/progression';
import { bossEpithet } from '../src/games/trump21/run';
import { BOSS_FLIGHTS, BOSS_LOOK, fieldFor, FLIGHTS } from '../src/table/bossFlight';

describe("a boss's entrance", () => {
  it('every boss has its own colours and its own laugh', () => {
    for (const w of WORLDS) expect(BOSS_LOOK[w.n]).toBeTruthy();
    const voices = new Set(WORLDS.map((w) => JSON.stringify(BOSS_LOOK[w.n].voice)));
    const looks = new Set(WORLDS.map((w) => JSON.stringify(BOSS_LOOK[w.n].palette)));
    expect(voices.size).toBe(WORLDS.length);
    expect(looks.size).toBe(WORLDS.length);
  });

  it('every boss has its own subtitle on its title card, in English and in Portuguese', () => {
    const was = getLang();
    // setLang marks the page's language: a little page for it here
    const page = Object.getOwnPropertyDescriptor(globalThis, 'document');
    if (!page) Object.defineProperty(globalThis, 'document', { value: { documentElement: {} }, configurable: true });
    try {
      for (const lang of ['en', 'pt'] as const) {
        setLang(lang);
        const all = WORLDS.map((w) => bossEpithet(w.n));
        for (const e of all) expect(e).not.toMatch(/^boss\./);
        expect(new Set(all).size).toBe(WORLDS.length);
      }
      setLang('en');
      const en = bossEpithet(1);
      setLang('pt');
      expect(bossEpithet(1)).not.toBe(en);
    } finally {
      setLang(was);
      if (!page) delete (globalThis as { document?: unknown }).document;
    }
  });

  it('there are several flights, and every one leaves the deck, stays over the table and comes back to it', () => {
    expect(BOSS_FLIGHTS.length).toBeGreaterThanOrEqual(6);
    const C = new THREE.Vector3(0.3, 0, -0.2);
    const Ax = 2;
    const Az = 1.6;
    const p = new THREE.Vector3();
    for (const name of BOSS_FLIGHTS) {
      const fl = FLIGHTS[name];
      const f = fieldFor(fl, C, Ax, Az);
      expect(fl.hits.every((h, i) => h > 0 && h < fl.end && (i === 0 || h > fl.hits[i - 1]))).toBe(true);
      for (let k = 0; k < fl.bodies; k++) {
        for (const s of [0, fl.end]) {
          fl.path(k, s, f, p);
          expect(Math.hypot(p.x - C.x, p.z - C.z), `${name} ${k} at ${s}`).toBeLessThan(0.05);
        }
        for (let s = 0; s <= fl.end; s += 0.005) {
          fl.path(k, s, f, p);
          expect(Math.abs(p.x - C.x), `${name} x`).toBeLessThanOrEqual(Ax * 1.12);
          expect(Math.abs(p.z - C.z), `${name} z`).toBeLessThanOrEqual(Az * 1.12);
          expect(p.y, `${name} y`).toBeGreaterThanOrEqual(0);
          expect(p.y, `${name} y`).toBeLessThan(2);
        }
      }
    }
  });
});
