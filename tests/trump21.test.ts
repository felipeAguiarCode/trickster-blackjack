import { describe, expect, it } from 'vitest';
import { seededRng } from '../src/core/rng';
import { Duel } from '../src/games/trump21/rules';

describe('Trump 21', () => {
  it('deals an 11-card deck and finds the closest to the target', () => {
    const d = new Duel(seededRng(1));
    d.start();
    expect(d.player.length).toBe(2);
    expect(d.dealer.length).toBe(2);
    expect(d.deck.length).toBe(7);
    expect(new Set([...d.player, ...d.dealer, ...d.deck]).size).toBe(11);
    d.player = [10, 11];
    d.dealer = [9, 8];
    expect(d.outcome()).toBe(1);
    d.player = [10, 11, 5];
    expect(d.outcome()).toBe(-1);
    d.dealer = [9, 8, 7, 2];
    expect(d.outcome()).toBe(0); // both bust on 26: a push
    expect(d.payout(20)).toBe(20); // the bet comes back, no more, no less
    d.player = [10, 9];
    d.dealer = [11, 8];
    expect(d.outcome()).toBe(0); // 19 to 19: a push
    expect(d.payout(20)).toBe(20);
  });
  it('trumps change the rules', () => {
    const d = new Duel(seededRng(3));
    d.start();
    d.trumps.player = ['line24', 'recall', 'burn', 'precision', 'guard'];
    d.useTrump('player', 'line24');
    expect(d.target).toBe(24);
    const before = d.player.length;
    d.useTrump('player', 'precision');
    expect(d.player.length).toBe(before + 1);
    d.useTrump('player', 'recall');
    expect(d.player.length).toBe(before);
    const dl = d.dealer.length;
    d.useTrump('player', 'burn');
    expect(d.dealer.length).toBe(dl - 1);
    d.useTrump('player', 'guard');
    expect(d.guard).toBe(true);
    d.player = [10, 11, 5];
    d.dealer = [9, 3];
    expect(d.outcome()).toBe(-1);
    expect(d.payout(20)).toBe(10);
  });
  it('is balanced: following the hint without trumps loses a little (0% to -15%)', () => {
    let ev = 0;
    const N = 4000;
    for (let s = 0; s < N; s++) {
      const d = new Duel(seededRng(s));
      d.start();
      let g = 0;
      while (!d.over && g++ < 40) {
        if (d.advice() === 'hit') d.hit('player');
        else d.stand('player');
        if (!d.over) d.dealerTurn();
      }
      ev += d.outcome();
    }
    expect(ev / N).toBeLessThan(0);
    expect(ev / N).toBeGreaterThan(-0.15);
  });
  it('dealer AI always finishes the round', () => {
    for (let s = 0; s < 300; s++) {
      const d = new Duel(seededRng(s));
      d.start();
      let guard = 0;
      while (!d.over && guard++ < 40) {
        if (d.advice() === 'hit') d.hit('player');
        else d.stand('player');
        if (!d.over) d.dealerTurn();
      }
      expect(d.over || d.deck.length === 0).toBe(true);
    }
  });
});

import { ATTACK_TRUMPS, BONUS_ON_HIT, BULLSEYE_EXTRA, CATEGORIES, DEALER_TRUMPS, dealWeight, isTargetTrump, lineValue, MAX_TRUMPS, RARITIES, RARITY_SHARE, TRUMPS, type DuelEvent, type TrumpId } from '../src/games/trump21/rules';

describe('Trump 21 — trump variations', () => {
  const fresh = (seed: number, trumps: TrumpId[]) => {
    const d = new Duel(seededRng(seed));
    d.start();
    d.trumps.player = trumps.slice();
    d.trumps.dealer = [];
    return d;
  };
  it('has 150 trumps with unique ids', () => {
    expect(TRUMPS.length).toBe(150);
    expect(new Set(TRUMPS.map((t) => t.id)).size).toBe(150);
  });
  it('draw control: feather, calls, twin, redraw', () => {
    const d = fresh(5, ['feather', 'twin', 'redraw']);
    const low = Math.min(...d.deck);
    d.useTrump('player', 'feather');
    expect(d.player[d.player.length - 1]).toBe(low);
    const n = d.player.length;
    d.useTrump('player', 'twin');
    expect(d.player.length).toBe(n + 2);
    const last = d.player[d.player.length - 1];
    d.useTrump('player', 'redraw');
    expect(d.player.length).toBe(n + 2);
    expect(d.player[d.player.length - 1]).not.toBe(last);
    expect(d.deck).toContain(last);
    const c = fresh(6, ['call2', 'call4', 'call6']);
    for (const id of ['call2', 'call4', 'call6'] as const) {
      const v = Number(id.slice(4));
      if (c.deck.includes(v)) {
        c.useTrump('player', id);
        expect(c.player).toContain(v);
      } else expect(c.canUse('player', id)).toBe(false);
    }
  });
  it('information: foresight shows the top card, reshuffle hides it again', () => {
    const d = fresh(7, ['foresight', 'reshuffle']);
    const ev = d.useTrump('player', 'foresight');
    expect(ev.some((e) => e.t === 'foresee' && e.value === d.deck[0])).toBe(true);
    expect(d.nextCard).toBe(d.deck[0]);
    const p = d.total('player');
    expect(d.advice()).toBe(p + d.deck[0] <= d.target ? 'hit' : 'stand');
    d.useTrump('player', 'reshuffle');
    expect(d.nextCard).toBe(null);
  });
  it('targets: line 27 and reset 21', () => {
    const d = fresh(8, ['line27', 'reset21']);
    d.useTrump('player', 'line27');
    expect(d.target).toBe(27);
    d.useTrump('player', 'reset21');
    expect(d.target).toBe(21);
  });
  it('attacks: force, freeze, shatter, pickpocket, blindfold', () => {
    const d = fresh(9, ['force', 'freeze', 'shatter', 'pickpocket', 'blindfold']);
    d.trumps.dealer = ['line17', 'burn', 'precision'];
    const dn = d.dealer.length;
    d.useTrump('player', 'force');
    expect(d.dealer.length).toBe(dn + 1);
    d.useTrump('player', 'freeze');
    const ev = d.dealerTurn();
    expect(ev.some((e) => e.t === 'stand' && e.side === 'dealer')).toBe(true);
    expect(d.dealer.length).toBe(dn + 1);
    d.useTrump('player', 'shatter');
    expect(d.trumps.dealer.length).toBe(2);
    d.useTrump('player', 'pickpocket');
    expect(d.trumps.dealer.length).toBe(1);
    expect(d.trumps.player.length).toBe(2); // blindfold + the stolen trump
    d.useTrump('player', 'blindfold');
    d.trumps.dealer = ['recall'];
    d.dealer.push(11, 11);
    d.dealerTurn();
    expect(d.trumps.dealer).toEqual(['recall']); // blindfolded: can't play it
  });
  it('stakes: fortress refunds a loss, bounty pays 2:1', () => {
    const d = fresh(10, ['fortress', 'bounty']);
    d.useTrump('player', 'fortress');
    d.player = [10, 11, 5];
    d.dealer = [9, 8];
    expect(d.payout(20)).toBe(20);
    d.useTrump('player', 'bounty');
    d.player = [10, 11];
    expect(d.payout(20)).toBe(60);
  });
  it('a frozen player can only stand', () => {
    const d = fresh(11, []);
    d.frozen.player = true;
    const n = d.player.length;
    d.hit('player');
    expect(d.player.length).toBe(n);
    expect(d.frozen.player).toBe(false);
  });
  it('rare trumps are dealt less often than common ones', () => {
    const counts: Record<string, number> = {};
    for (let s = 0; s < 3000; s++) {
      const d = new Duel(seededRng(s));
      d.start();
      for (const id of d.trumps.player) counts[id] = (counts[id] ?? 0) + 1;
    }
    expect((counts.call5 ?? 0)).toBeGreaterThan((counts.bounty ?? 0) * 1.5); // Common vs Epic
    expect((counts.call5 ?? 0)).toBeGreaterThan((counts.fortress ?? 0) * 2.5); // Common vs Legendary
  });
});

describe('Trump 21 — bonus trumps and the newer trumps', () => {
  /** A duel set to an exact spot: the deck holds every card not in a hand; the dealer always plays his trump. */
  const spot = (player: number[], dealer: number[], trumps: { player?: TrumpId[]; dealer?: TrumpId[] } = {}, seed = 1) => {
    const d = new Duel(seededRng(seed));
    d.start();
    d.player = player.slice();
    d.dealer = dealer.slice();
    d.deck = Array.from({ length: 11 }, (_, i) => i + 1).filter((v) => !player.includes(v) && !dealer.includes(v));
    d.trumps = { player: (trumps.player ?? []).slice(), dealer: (trumps.dealer ?? []).slice() };
    d.aggression = 1;
    return d;
  };
  const dealerPlays = (d: Duel) => d.dealerTurn().find((e): e is Extract<DuelEvent, { t: 'trump' }> => e.t === 'trump')?.id ?? null;

  it('about a fifth of the hits that can bring one turn up a bonus trump instead of the card', () => {
    expect(BONUS_ON_HIT).toBe(0.2);
    let hits = 0;
    let bonus = 0;
    for (let s = 0; s < 3000; s++) {
      const d = new Duel(seededRng(s));
      d.start();
      d.trumps.player = [];
      for (let k = 0; k < 3 && d.deck.length; k++) {
        const sure = d.sureCard;
        const n = d.player.length;
        const ev = d.hit('player');
        if (d.lastHitBonus) {
          // the trump instead of the card: no card, still the player's turn, the next hit is sure
          expect(d.player.length).toBe(n);
          expect(ev[0]).toMatchObject({ t: 'gain', side: 'player', bonus: true });
          expect(d.sureCard).toBe(true);
          expect(d.stood.player).toBe(false);
        } else expect(d.player.length).toBe(n + 1);
        if (sure) {
          expect(d.lastHitBonus).toBe(false);
          continue;
        }
        hits++;
        if (d.lastHitBonus) bonus++;
      }
    }
    expect(bonus / hits).toBeGreaterThan(0.17);
    expect(bonus / hits).toBeLessThan(0.23);
  });

  it('no bonus with a full trump hand', () => {
    for (let s = 0; s < 200; s++) {
      const d = spot([3, 9], [5, 8], { player: Array(MAX_TRUMPS).fill('call2') }, s);
      expect(d.hit('player').some((e) => e.t === 'draw')).toBe(true);
    }
  });

  it('Call 1 / Call 8, Lighten, Heist, Gift, Overload and Rewind', () => {
    const d = spot([3, 9], [5, 2], { player: ['call1', 'call8'] });
    d.useTrump('player', 'call1');
    d.useTrump('player', 'call8');
    expect(d.player).toEqual([3, 9, 1, 8]);
    const e = spot([11, 4, 9], [5, 8], { player: ['lighten'] });
    e.useTrump('player', 'lighten');
    expect(e.player).toEqual([4, 9]);
    const f = spot([3, 9], [5, 8, 2], { player: ['heist', 'gift', 'overload', 'rewind'] });
    expect(f.useTrump('player', 'heist')).toContainEqual({ t: 'move', from: 'dealer', to: 'player', value: 2 });
    expect(f.player).toEqual([3, 9, 2]);
    expect(f.useTrump('player', 'gift')).toContainEqual({ t: 'move', from: 'player', to: 'dealer', value: 2 });
    expect(f.dealer).toEqual([5, 8, 2]);
    const top = f.deck.slice(0, 2);
    f.useTrump('player', 'overload');
    expect(f.dealer).toEqual([5, 8, 2, ...top]);
    f.useTrump('player', 'rewind');
    expect(f.player).toEqual([3]);
    expect(f.dealer).toEqual([5, 8, 2, top[0]]);
  });

  it("a Barrier blocks the opponent's next attack only", () => {
    const d = spot([3, 9, 7], [5, 8], { player: ['barrier'], dealer: ['burn', 'burn'] });
    d.useTrump('player', 'barrier');
    expect(d.useTrump('dealer', 'burn')).toContainEqual({ t: 'blocked', side: 'player', id: 'burn', by: 'barrier' });
    expect(d.player).toEqual([3, 9, 7]);
    d.useTrump('dealer', 'burn');
    expect(d.player).toEqual([3, 9]);
  });

  it('Bullseye pays 3 to 1 right on the target; Reinforce brings two trumps', () => {
    const d = spot([10, 11], [9, 8], { player: ['bullseye', 'reinforce'] });
    d.useTrump('player', 'bullseye');
    expect(d.payout(10)).toBe(10 * (2 + BULLSEYE_EXTRA));
    d.useTrump('player', 'reinforce');
    expect(d.trumps.player.length).toBe(2);
    const e = spot([10, 9], [7, 8], { player: ['bullseye'] });
    e.useTrump('player', 'bullseye');
    expect(e.payout(10)).toBe(20);
  });

  it('the dealer lightens a bust and heists a card that fits him', () => {
    expect(dealerPlays(spot([2, 7], [6, 11, 5, 3, 1], { dealer: ['recall', 'lighten'] }))).toBe('lighten');
    expect(dealerPlays(spot([2, 7], [11, 3, 9], { dealer: ['recall', 'lighten'] }))).toBe('recall');
    expect(dealerPlays(spot([2, 4], [9, 6], { dealer: ['heist'] }))).toBe('heist');
  });
});

describe('Trump 21 — the swaps, Redeal, the new lines and the seven-trump hand', () => {
  /** A duel set to an exact spot: the deck holds every card not in a hand; the dealer always plays his trump. */
  const spot = (player: number[], dealer: number[], trumps: { player?: TrumpId[]; dealer?: TrumpId[] } = {}, seed = 1) => {
    const d = new Duel(seededRng(seed));
    d.start();
    d.player = player.slice();
    d.dealer = dealer.slice();
    d.deck = Array.from({ length: 11 }, (_, i) => i + 1).filter((v) => !player.includes(v) && !dealer.includes(v));
    d.trumps = { player: (trumps.player ?? []).slice(), dealer: (trumps.dealer ?? []).slice() };
    d.aggression = 1;
    return d;
  };
  const dealerPlays = (d: Duel) => d.dealerTurn().find((e): e is Extract<DuelEvent, { t: 'trump' }> => e.t === 'trump')?.id ?? null;

  it('target cards for 17, 18, 19, 20, 21, 22, 23, 24, 25, 27 and 29', () => {
    const lines = TRUMPS.map((t) => t.id).filter(isTargetTrump);
    expect(lines.map((id) => lineValue(id)).sort((a, b) => a! - b!)).toEqual([17, 18, 19, 20, 21, 22, 23, 24, 25, 27, 29]);
    for (const id of lines) {
      const d = spot([3, 9], [5, 8], { player: [id] });
      d.useTrump('player', id);
      expect(d.target).toBe(lineValue(id));
    }
  });

  it('the new trumps are the player\'s; the swaps and Redeal are attacks', () => {
    for (const id of ['swapLow', 'swapHigh', 'swapHands', 'redeal', 'line29'] as TrumpId[]) expect(DEALER_TRUMPS).not.toContain(id);
    for (const id of ['swapLow', 'swapHigh', 'swapHands', 'redeal'] as TrumpId[]) expect(ATTACK_TRUMPS).toContain(id);
  });

  it('Low Swap and High Swap trade the lowest / highest card of each hand, each to the other\'s place', () => {
    const d = spot([3, 9, 6], [10, 5, 2], { player: ['swapLow', 'swapHigh'] });
    expect(d.useTrump('player', 'swapLow')).toContainEqual({ t: 'swap', side: 'player', kind: 'low', a: 3, b: 2 });
    expect(d.player).toEqual([2, 9, 6]);
    expect(d.dealer).toEqual([10, 5, 3]);
    expect(d.glimpsed).toBe(false);
    d.useTrump('player', 'swapHigh');
    expect(d.player).toEqual([2, 10, 6]);
    expect(d.dealer).toEqual([9, 5, 3]);
    expect(d.glimpsed).toBe(true); // the face-down card came over
  });

  it('Hand Swap trades the hands; Redeal deals as many cards again, one each in turn', () => {
    const d = spot([3, 9, 6], [10, 5], { player: ['swapHands', 'redeal'] });
    d.useTrump('player', 'swapHands');
    expect(d.player).toEqual([10, 5]);
    expect(d.dealer).toEqual([3, 9, 6]);
    const ev = d.useTrump('player', 'redeal');
    expect(ev).toContainEqual({ t: 'redeal', side: 'player' });
    expect(ev.filter((e): e is Extract<DuelEvent, { t: 'draw' }> => e.t === 'draw').map((e) => e.side)).toEqual(['player', 'dealer', 'player', 'dealer', 'dealer']);
    expect(new Set([...d.player, ...d.dealer, ...d.deck]).size).toBe(11);
    expect(d.glimpsed).toBe(false);
  });

  it('a Barrier stops a swap', () => {
    const d = spot([3, 9], [10, 5], { player: ['swapHands'] });
    d.barrier.dealer = true;
    expect(d.useTrump('player', 'swapHands')).toContainEqual({ t: 'blocked', side: 'dealer', id: 'swapHands', by: 'barrier' });
    expect(d.player).toEqual([3, 9]);
  });

  it('a hand holds five Trick Cards; a new one that comes with it full is discarded', () => {
    expect(MAX_TRUMPS).toBe(5);
    const d = spot([3, 9], [5, 8], { player: ['reinforce', ...Array<TrumpId>(MAX_TRUMPS - 1).fill('call2')] });
    const ev = d.useTrump('player', 'reinforce');
    expect(d.trumps.player.length).toBe(MAX_TRUMPS);
    expect(ev.filter((e) => e.t === 'overflow' && e.side === 'player').length).toBe(1);
    const e = new Duel(seededRng(4));
    e.trumps.player = Array(MAX_TRUMPS).fill('call2');
    expect(e.start().some((x) => x.t === 'overflow')).toBe(true);
    expect(e.trumps.player.length).toBe(MAX_TRUMPS);
  });

  it('the dealer rescues a bust with the lowest line that covers it, and pulls the target onto a made hand', () => {
    expect(dealerPlays(spot([2, 7], [11, 10, 1], { dealer: ['line27', 'line22', 'line24'] }))).toBe('line22');
    expect(dealerPlays(spot([2, 11, 9], [10, 8], { dealer: ['line19', 'line20'] }))).toBe('line19');
  });
});

describe('Trickster Blackjack — Disarm, Forced Hit, Pickpocket and Safe Exit', () => {
  const spot = (player: number[], dealer: number[], trumps: { player?: TrumpId[]; dealer?: TrumpId[] } = {}, seed = 1) => {
    const d = new Duel(seededRng(seed));
    d.start();
    d.player = player.slice();
    d.dealer = dealer.slice();
    d.deck = Array.from({ length: 11 }, (_, i) => i + 1).filter((v) => !player.includes(v) && !dealer.includes(v));
    d.trumps = { player: (trumps.player ?? []).slice(), dealer: (trumps.dealer ?? []).slice() };
    return d;
  };
  const rarity = (id: TrumpId) => TRUMPS.find((t) => t.id === id)?.rarity;

  it('keep the rarities asked for: Disarm and Forced Hit uncommon, Pickpocket and Safe Exit rare', () => {
    // Disarm is the trump id 'shatter', Forced Hit is 'force'
    expect(rarity('shatter')).toBe('uncommon');
    expect(rarity('force')).toBe('uncommon');
    expect(rarity('pickpocket')).toBe('rare');
    expect(rarity('safeExit')).toBe('rare');
    expect(DEALER_TRUMPS).not.toContain('safeExit');
    expect(ATTACK_TRUMPS).not.toContain('safeExit');
  });

  it('Disarm discards a random Trick Card of the opponent; Pickpocket steals one', () => {
    const d = spot([3, 9], [5, 8], { player: ['shatter', 'pickpocket'], dealer: ['barrier', 'line20', 'call4'] });
    const ev = d.useTrump('player', 'shatter');
    const lost = ev.find((e): e is Extract<DuelEvent, { t: 'lose' }> => e.t === 'lose')!;
    expect(lost.side).toBe('dealer');
    expect(d.trumps.dealer).toHaveLength(2);
    expect(d.trumps.dealer).not.toContain(lost.id);
    const ev2 = d.useTrump('player', 'pickpocket');
    const got = ev2.find((e): e is Extract<DuelEvent, { t: 'gain' }> => e.t === 'gain')!;
    expect(d.trumps.dealer).toHaveLength(1);
    expect(d.trumps.player).toEqual([got.id]);
    // nothing to take: neither can be played
    const e = spot([3, 9], [5, 8], { player: ['shatter', 'pickpocket'] });
    expect(e.canUse('player', 'shatter')).toBe(false);
    expect(e.canUse('player', 'pickpocket')).toBe(false);
  });

  it('Forced Hit makes the opponent draw a card', () => {
    const d = spot([3, 9], [5, 8], { player: ['force'] });
    const top = d.deck[0];
    d.useTrump('player', 'force');
    expect(d.dealer).toEqual([5, 8, top]);
  });

  it('Safe Exit ends the round at once and returns half of every stake, whatever the hands', () => {
    // a bust that would lose everything
    const d = spot([10, 9, 8], [11, 9], { player: ['safeExit'] });
    expect(d.canUse('player', 'safeExit')).toBe(true);
    expect(d.useTrump('player', 'safeExit')).toContainEqual({ t: 'exit', side: 'player' });
    expect(d.exited).toBe(true);
    expect(d.over).toBe(true);
    expect(d.payout(20)).toBe(10);
    expect(d.payout(40)).toBe(20); // the Stakes Up stake too
    // a winning hand still gets only half: you gave the round up
    const w = spot([10, 11], [9, 8], { player: ['safeExit'] });
    w.useTrump('player', 'safeExit');
    expect(w.payout(20)).toBe(10);
    // the dealer can't play it, and a new round clears it
    expect(w.canUse('dealer', 'safeExit')).toBe(false);
    w.start();
    expect(w.exited).toBe(false);
    expect(w.over).toBe(false);
  });
});

describe('Trickster Blackjack — rarities and categories', () => {
  it('every Trick Card has one of the five rarities and one of the eight categories', () => {
    expect(RARITIES).toEqual(['common', 'uncommon', 'rare', 'epic', 'legendary']);
    expect(CATEGORIES).toEqual(['attack', 'defense', 'manipulation', 'betting', 'intelligence', 'ruleBreaker', 'utility', 'recovery']);
    for (const tr of TRUMPS) {
      expect(RARITIES).toContain(tr.rarity);
      expect(CATEGORIES).toContain(tr.category);
    }
    // every rarity and every category is used
    for (const r of RARITIES) expect(TRUMPS.some((tr) => tr.rarity === r)).toBe(true);
    for (const c of CATEGORIES) expect(TRUMPS.some((tr) => tr.category === c)).toBe(true);
  });

  it('deals 45% Common, 30% Uncommon, 15% Rare, 8% Epic and 2% Legendary', () => {
    expect(RARITY_SHARE).toEqual({ common: 0.45, uncommon: 0.3, rare: 0.15, epic: 0.08, legendary: 0.02 });
    const total = TRUMPS.reduce((a, tr) => a + dealWeight(tr.id), 0);
    expect(total).toBeCloseTo(1, 9);
    for (const r of RARITIES) {
      const share = TRUMPS.filter((tr) => tr.rarity === r).reduce((a, tr) => a + dealWeight(tr.id), 0);
      expect(share).toBeCloseTo(RARITY_SHARE[r], 9);
    }
    // one card of a higher tier is always rarer than one of a lower tier
    const perCard = RARITIES.map((r) => dealWeight(TRUMPS.find((tr) => tr.rarity === r)!.id));
    for (let i = 1; i < perCard.length; i++) expect(perCard[i]).toBeLessThan(perCard[i - 1]);
  });

  it('the cards dealt in play follow those shares', () => {
    const n = 20000;
    const got: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const d = new Duel(seededRng(1000 + i));
      d.start();
      const r = TRUMPS.find((tr) => tr.id === d.trumps.player[0])!.rarity;
      got[r] = (got[r] ?? 0) + 1;
    }
    for (const r of RARITIES) expect(Math.abs(got[r] / n - RARITY_SHARE[r])).toBeLessThan(0.012);
  });

  it('the dealer only gets its own cards, rarer ones still rarer', () => {
    const pool = TRUMPS.filter((tr) => tr.dealer);
    expect(pool.every((tr) => DEALER_TRUMPS.includes(tr.id))).toBe(true);
    expect(pool.some((tr) => tr.id === 'safeExit' || tr.id === 'fortress')).toBe(false);
  });

  it('keeps the categories of the cards named so far', () => {
    const cat = (id: TrumpId) => TRUMPS.find((tr) => tr.id === id)!.category;
    expect(cat('shatter')).toBe('attack'); // Disarm
    expect(cat('force')).toBe('attack'); // Forced Hit
    expect(cat('pickpocket')).toBe('utility');
    expect(cat('safeExit')).toBe('recovery');
    expect(cat('barrier')).toBe('defense');
    expect(cat('glimpse')).toBe('intelligence');
    expect(cat('line17')).toBe('ruleBreaker');
    expect(cat('stakes')).toBe('betting');
  });
});

describe('Trickster Blackjack — the second wave of Trick Cards', () => {
  const spot = (player: number[], dealer: number[], trumps: { player?: TrumpId[]; dealer?: TrumpId[] } = {}, seed = 1) => {
    const d = new Duel(seededRng(seed));
    d.start();
    d.player = player.slice();
    d.dealer = dealer.slice();
    d.deck = Array.from({ length: 11 }, (_, i) => i + 1).filter((v) => !player.includes(v) && !dealer.includes(v));
    d.trumps = { player: (trumps.player ?? []).slice(), dealer: (trumps.dealer ?? []).slice() };
    d.aggression = 1;
    return d;
  };
  const of = <K extends DuelEvent['t']>(ev: DuelEvent[], t: K) => ev.filter((e): e is Extract<DuelEvent, { t: K }> => e.t === t);

  it('Restock and Windfall draw one and three new Trick Cards', () => {
    const d = spot([3, 9], [5, 8], { player: ['restock', 'windfall'] });
    d.useTrump('player', 'restock');
    expect(d.trumps.player).toHaveLength(2);
    d.useTrump('player', 'windfall');
    expect(d.trumps.player).toHaveLength(4);
  });

  it('Count tells how many unseen cards keep you in; Scout shows the next three', () => {
    const d = spot([10, 8], [5, 4], { player: ['count', 'scout'] });
    // room 3: of the unseen cards (deck + the dealer's face-down 5) the 1, 2 and 3 fit
    expect(of(d.useTrump('player', 'count'), 'count')[0]).toEqual({ t: 'count', safe: 3, of: 8 });
    const top3 = d.deck.slice(0, 3);
    expect(of(d.useTrump('player', 'scout'), 'scout')[0].values).toEqual(top3);
    expect(d.nextCard).toBe(top3[0]);
  });

  it('Raise / Lower the Bar move the target by one; Wild Target draws one from 17 to 25', () => {
    const d = spot([3, 9], [5, 8], { player: ['raise', 'lower', 'lower', 'wildTarget'] });
    d.useTrump('player', 'raise');
    expect(d.target).toBe(22);
    d.useTrump('player', 'lower');
    d.useTrump('player', 'lower');
    expect(d.target).toBe(20);
    d.useTrump('player', 'wildTarget');
    expect(d.target).toBeGreaterThanOrEqual(17);
    expect(d.target).toBeLessThanOrEqual(25);
    expect(d.target).not.toBe(20);
  });

  it('Trade swaps one Trick Card each way; Copycat copies one; Purge empties the dealer\'s hand', () => {
    const d = spot([3, 9], [5, 8], { player: ['trade', 'call2'], dealer: ['burn'] });
    expect(of(d.useTrump('player', 'trade'), 'trade')[0]).toEqual({ t: 'trade', side: 'player', gave: 'call2', got: 'burn' });
    expect(d.trumps).toEqual({ player: ['burn'], dealer: ['call2'] });
    const c = spot([3, 9], [5, 8], { player: ['copycat', 'purge'], dealer: ['line20', 'line20'] });
    c.useTrump('player', 'copycat');
    expect(c.trumps.player).toEqual(['purge', 'line20']);
    expect(of(c.useTrump('player', 'purge'), 'purge')[0].n).toBe(2);
    expect(c.trumps.dealer).toEqual([]);
    // nothing to trade with: it can't be played
    expect(spot([3, 9], [5, 8], { player: ['trade'] , dealer: ['burn'] }).canUse('player', 'trade')).toBe(false);
  });

  it('Lock keeps your Trick Cards from a Disarm; Immunity stops every attack this round', () => {
    const d = spot([3, 9], [5, 8], { player: ['lock', 'call2'], dealer: ['shatter'] });
    d.useTrump('player', 'lock');
    expect(d.useTrump('dealer', 'shatter')).toContainEqual({ t: 'blocked', side: 'player', id: 'shatter', by: 'lock' });
    expect(d.trumps.player).toEqual(['call2']);
    const i = spot([3, 9], [5, 8], { player: ['immunity'], dealer: ['force', 'burn'] });
    i.useTrump('player', 'immunity');
    expect(i.useTrump('dealer', 'force')).toContainEqual({ t: 'blocked', side: 'player', id: 'force', by: 'immunity' });
    expect(i.useTrump('dealer', 'burn')).toContainEqual({ t: 'blocked', side: 'player', id: 'burn', by: 'immunity' });
    expect(i.player).toEqual([3, 9]);
  });

  it('Mirror turns the dealer\'s next attack back on the dealer', () => {
    const d = spot([3, 9], [5, 8], { player: ['mirror'], dealer: ['force'] });
    d.useTrump('player', 'mirror');
    const top = d.deck[0];
    expect(d.useTrump('dealer', 'force')).toContainEqual({ t: 'reflect', id: 'force' });
    expect(d.player).toEqual([3, 9]);
    expect(d.dealer).toEqual([5, 8, top]);
    expect(d.mirror).toBe(false);
  });

  it('Jinx gives the dealer the highest card left next', () => {
    const d = spot([3, 9], [5, 4], { player: ['jinx'] });
    d.useTrump('player', 'jinx');
    d.hit('dealer');
    expect(d.dealer).toEqual([5, 4, 11]);
    expect(d.jinx).toBe(false);
  });

  it('Undo returns your last two cards; Mulligan deals you a new hand of two', () => {
    const d = spot([3, 9, 6], [5, 8], { player: ['undo'] });
    d.useTrump('player', 'undo');
    expect(d.player).toEqual([3]);
    const m = spot([10, 9, 7], [5, 8], { player: ['mulligan'] });
    m.useTrump('player', 'mulligan');
    expect(m.player).toHaveLength(2);
    expect(new Set([...m.player, ...m.dealer, ...m.deck]).size).toBe(11);
  });

  it('Bust Bounty and Jackpot raise what a win pays', () => {
    const b = spot([10, 9], [11, 8, 6], { player: ['bustBounty'] });
    b.useTrump('player', 'bustBounty');
    expect(b.payout(10)).toBe(30); // dealer over: 2 to 1
    const j = spot([10, 9], [5, 8], { player: ['jackpot'] });
    j.useTrump('player', 'jackpot');
    expect(j.payout(10)).toBe(60); // 5 to 1
  });

  it('Sudden Death ends the round at once', () => {
    const d = spot([10, 9], [5, 8], { player: ['suddenDeath'] });
    expect(d.useTrump('player', 'suddenDeath')).toContainEqual({ t: 'sudden' });
    expect(d.over).toBe(true);
    expect(d.outcome()).toBe(1);
  });

  it('they are dealt, and every round with them still ends', () => {
    const fresh = TRUMPS.filter((tr) => ['restock', 'jackpot', 'immunity', 'purge', 'mirror'].includes(tr.id));
    expect(fresh.every((tr) => !tr.dealer)).toBe(true);
    const seen = new Set<TrumpId>();
    for (let s = 0; s < 4000; s++) {
      const d = new Duel(seededRng(5000 + s));
      d.start();
      seen.add(d.trumps.player[0]);
      let guard = 0;
      while (!d.over && guard++ < 40) {
        for (const id of [...d.trumps.player]) if (d.canUse('player', id)) d.useTrump('player', id);
        if (d.over) break;
        d.stand('player');
        if (!d.over) d.dealerTurn();
      }
      expect(d.over).toBe(true);
    }
    expect(seen.has('restock')).toBe(true);
    expect(seen.has('jackpot')).toBe(true);
  });
});
