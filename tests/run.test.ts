import { describe, expect, it } from 'vitest';
import { seededRng } from '../src/core/rng';
import { StackBank } from '../src/core/wallet';
import { ACHIEVEMENTS, discovered, progress } from '../src/games/trump21/progress';
import { cardValue, Duel, MAX_TRUMPS, OPEN_TRUMPS, rarityOf, ROULETTE_TRICKS, TRUMPS, type DuelEvent, type TrumpId } from '../src/games/trump21/rules';
import { advance, BOSS, BOSS_RULES, bossRule, decided, forfeit, freeDuel, loadBest, loadRun, newRun, pickBossRule, PURE_FILTERS, purePool, rewardChoices, rivalOf, stageIndex, stageStack, STAGES_PER_WORLD } from '../src/games/trump21/run';

const spot = (player: number[], dealer: number[], trumps: { player?: TrumpId[]; dealer?: TrumpId[] } = {}, seed = 1) => {
  const d = new Duel(seededRng(seed));
  d.start();
  d.player = player.slice();
  d.dealer = dealer.slice();
  d.deck = Array.from({ length: 11 }, (_, i) => i + 1).filter((v) => !player.includes(v) && !dealer.includes(v));
  d.trumps = { player: (trumps.player ?? []).slice(), dealer: (trumps.dealer ?? []).slice() };
  return d;
};

describe('Slot Machine', () => {
  it('spins new hands of the same size for both sides; the reels show what is dealt', () => {
    const d = spot([3, 9, 2], [5, 8], { player: ['slotMachine'] });
    const ev = d.useTrump('player', 'slotMachine');
    const slots = ev.find((e): e is Extract<DuelEvent, { t: 'slots' }> => e.t === 'slots')!;
    expect(d.player).toHaveLength(3);
    expect(d.dealer).toHaveLength(2);
    expect(slots.player).toEqual(d.player);
    expect(slots.dealer).toEqual(d.dealer);
    // the reels come before the draws that deal them
    const at = ev.indexOf(slots);
    expect(ev.slice(at + 1).filter((e) => e.t === 'draw')).toHaveLength(5);
    expect(new Set([...d.player, ...d.dealer, ...d.deck]).size).toBe(11);
    expect(TRUMPS.find((t) => t.id === 'slotMachine')).toMatchObject({ rarity: 'epic', category: 'manipulation' });
  });
});

describe("a fight's settings (the run's bosses)", () => {
  it('Short Hands, Sealed Deck, Low Line and Rival\'s Favor', () => {
    const d = new Duel(seededRng(3));
    d.maxTricks = 3;
    d.trumps.player = ['call2', 'call3', 'call4'];
    d.start();
    expect(d.trumps.player.length).toBe(3);
    const s = new Duel(seededRng(3));
    s.sealed = true;
    s.start();
    expect(s.trumps.player.length).toBe(0);
    const l = new Duel(seededRng(3));
    l.baseTarget = 17;
    l.start();
    expect(l.target).toBe(17);
    const tie = spot([10, 9], [11, 8]);
    expect(tie.outcome()).toBe(1);
    tie.tiesToDealer = true;
    expect(tie.outcome()).toBe(-1);
    expect(MAX_TRUMPS).toBe(5);
  });
});

describe('the new boss conditions', () => {
  it('Two and Three Decks: every number two or three times, every card one of a kind', () => {
    for (const decks of [2, 3]) {
      const d = new Duel(seededRng(5 + decks));
      d.decks = decks;
      d.start();
      const all = [...d.deck, ...d.player, ...d.dealer];
      expect(all).toHaveLength(11 * decks);
      expect(new Set(all).size).toBe(11 * decks);
      for (let v = 1; v <= 11; v++) expect(all.filter((c) => cardValue(c) === v)).toHaveLength(decks);
      expect(d.total('player')).toBe(d.player.reduce((a, c) => a + cardValue(c), 0));
    }
    // a called number comes from whichever deck still has it
    const d = new Duel(seededRng(2));
    d.decks = 2;
    d.start();
    d.player = [7, 3];
    d.dealer = [107, 5];
    d.deck = [9, 2, 104, 10];
    d.trumps.player = ['call4', 'feather'];
    d.useTrump('player', 'call4');
    expect(d.player).toEqual([7, 3, 104]);
    expect(d.total('player')).toBe(14);
    d.useTrump('player', 'feather');
    expect(cardValue(d.player[3])).toBe(2);
    expect(d.outcome()).toBe(1);
  });

  it('Lucky Roulette: the table plays an effect for either side, no card spent', () => {
    const d = spot([3, 9], [5, 8], {}, 3);
    expect(d.rouletteCan('force')).toBe(true);
    expect(d.rouletteCan('jackpot')).toBe(false);
    d.tableTrick('dealer', 'force');
    expect(d.player).toHaveLength(3);
    // every effect of the roulette works for both sides on a fresh deal
    for (const id of ROULETTE_TRICKS)
      for (const side of ['player', 'dealer'] as const) {
        const x = spot([3, 9], [5, 8], { player: ['lock', 'mirror'], dealer: ['burn'] }, 7);
        if (!x.rouletteCan(id)) continue;
        expect(() => x.tableTrick(side, id)).not.toThrow();
        expect(x.player.length + x.dealer.length + x.deck.length).toBe(11);
      }
  });

  it('Pure Deck: only its rarity or category is dealt, to both sides, and the rival plays them', () => {
    expect(BOSS_RULES).toContain('pureDeck');
    for (const f of PURE_FILTERS) {
      const pool = purePool(f);
      // every filter leaves the rival something he can play
      expect(pool.some((id) => OPEN_TRUMPS.includes(id))).toBe(true);
      for (let seed = 1; seed <= 12; seed++) {
        const d = new Duel(seededRng(seed));
        d.pool = pool;
        d.openHand = true;
        const ev: DuelEvent[] = [...d.start()];
        for (let k = 0; k < 6; k++) ev.push(...d.hit('player'), ...d.dealerTurn());
        // every card dealt, to either side, is of the pool
        const dealt = ev.filter((e): e is Extract<DuelEvent, { t: 'gain' }> => e.t === 'gain');
        expect(dealt.length).toBeGreaterThan(0);
        for (const e of dealt) expect(pool).toContain(e.id);
        for (const id of [...d.trumps.player, ...d.trumps.dealer]) expect(pool).toContain(id);
      }
    }
    // only Legendary: the rival gets Legendaries he can play, and plays them when they help
    let played = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const d = new Duel(seededRng(seed));
      d.pool = purePool('legendary');
      d.openHand = true;
      d.start();
      d.trumps.dealer = ['rewrite', 'overload', 'checkmate'];
      d.trumps.player = ['jackpot', 'fortress'];
      const ev = d.dealerTurn();
      played += ev.filter((e) => e.t === 'trump' && e.side === 'dealer').length;
      for (const e of ev) if (e.t === 'gain') expect(rarityOf(e.id)).toBe('legendary');
    }
    expect(played).toBeGreaterThan(20);
  });

  it('every run draws its own stage rivals', () => {
    const lineups = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const r = newRun();
      const three = r.rivals![1];
      expect(new Set(three).size).toBe(STAGES_PER_WORLD - 1);
      expect(rivalOf(r, 1, 0)).toBe(three[0]);
      lineups.add(three.join('|'));
    }
    expect(lineups.size).toBeGreaterThan(10);
  });

  it('a boss never gets the condition it had last run, nor one already met in this run', () => {
    expect(BOSS_RULES).toEqual(expect.arrayContaining(['twoDecks', 'threeDecks', 'darkDraw', 'luckyRoulette']));
    for (let i = 0; i < 300; i++) expect(['blind', 'sealed', 'lowLine']).not.toContain(pickBossRule(['blind', 'sealed'], 'lowLine'));
    for (let i = 0; i < 100; i++) expect(pickBossRule([...BOSS_RULES], 'blind')).not.toBe('blind');
    // over many runs every condition turns up
    const seen = new Set(Array.from({ length: 400 }, () => pickBossRule([], 'blind')));
    expect(seen.size).toBe(BOSS_RULES.length - 1);
  });
});

describe('Trickster Run', () => {
  it('two stages and a boss on the third battle of every world, 3,000–5,000 chips a stage and 10,000 for a boss', () => {
    expect([STAGES_PER_WORLD, BOSS]).toEqual([3, 2]);
    for (let i = 0; i < 50; i++) {
      const n = stageStack(i % 2);
      expect(n).toBeGreaterThanOrEqual(3000);
      expect(n).toBeLessThanOrEqual(5000);
      expect(n % 500).toBe(0);
    }
    expect(stageStack(BOSS)).toBe(10000);
    const r = newRun();
    expect([r.world, r.stage]).toEqual([1, 0]);
    expect(r.player).toBe(r.rival);
    expect(BOSS_RULES).toContain(r.bosses[1]);
    for (let i = 0; i < STAGES_PER_WORLD - 1; i++) advance(r);
    expect(r.stage).toBe(BOSS);
    expect(r.player).toBe(10000);
    expect(bossRule(r)).toBe(r.bosses[1]);
    advance(r);
    expect([r.world, r.stage]).toEqual([2, 0]);
    expect(r.bosses[2]).toBeDefined();
    expect(stageIndex(2, 0)).toBe(3);
  });

  it('a run saved with three stages and a boss carries on: two stages cleared means the boss now', () => {
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    const g = globalThis as { localStorage?: unknown };
    const before = g.localStorage;
    g.localStorage = ls;
    try {
      // on old 1-3 with a stage stack: the boss now, with the boss's 10,000
      const old = { ...newRun(), stage: 2, player: 4200, rival: 3100, start: 4500, layout: undefined };
      store.set('tbj.run.v1', JSON.stringify(old));
      store.set('tbj.runbest.v1', JSON.stringify({ world: 1, stage: 3 }));
      const r = loadRun()!;
      expect(r.stage).toBe(BOSS);
      expect([r.player, r.rival]).toEqual([10000, 10000]);
      expect(r.layout).toBe(3);
      expect(loadBest()).toMatchObject({ world: 1, stage: BOSS });
      // on old 1-2: still 1-2, the stacks kept
      store.set('tbj.run.v1', JSON.stringify({ ...old, stage: 1, player: 4200 }));
      expect(loadRun()).toMatchObject({ stage: 1, player: 4200 });
    } finally {
      g.localStorage = before;
    }
  });

  it('a lost run starts over from scratch: 1-1, every stage locked, no Trick Cards', () => {
    const r = newRun();
    for (let i = 0; i < 6; i++) advance(r);
    r.tricks = ['jackpot', 'mirror', 'scout'];
    r.stash = ['lock'];
    expect([r.world, r.stage]).toEqual([3, 0]);
    // the run is lost: the next one is brand new
    const next = newRun();
    expect([next.world, next.stage]).toEqual([1, 0]);
    expect(next.tricks).toEqual([]);
    expect(next.stash).toEqual([]);
    expect(next.rivalTricks).toEqual([]);
    expect(Object.keys(next.bosses)).toEqual(['1']);
  });

  it('mid-round the saved run counts the wager as lost, so leaving the page undoes nothing', () => {
    const r = newRun();
    r.player = r.rival = 4000;
    r.tricks = ['jackpot', 'mirror'];
    // 200 bet: the stack shows 3,800; one of the two Trick Cards already played
    const snap = forfeit(r, 3800, 200, ['mirror'], []);
    expect([snap.player, snap.rival]).toEqual([3800, 4200]);
    expect(snap.tricks).toEqual(['mirror']);
    expect(r.rival).toBe(4000);
    expect(decided(snap)).toBe(null);
    expect(decided(forfeit(r, 0, 4000, [], []))).toBe('lost');
    expect(decided({ ...r, rival: 3 })).toBe('won');
  });

  it('a Free Battle is one duel with stacks of its own and a rival drawn at random', () => {
    const f = freeDuel();
    expect(f.player).toBe(f.rival);
    expect(f.player).toBeGreaterThanOrEqual(3000);
    expect(f.player).toBeLessThanOrEqual(5000);
    expect(f.tricks).toEqual([]);
    expect(typeof f.foe).toBe('string');
    expect(bossRule(f)).toBe(null);
  });

  it('a stage stack is its own bank', () => {
    const b = new StackBank();
    b.stack = 100;
    b.debit(40);
    b.credit(15.5);
    expect(b.balance).toBe(75.5);
    expect(b.canAfford(80)).toBe(false);
  });

  it('a reward is three different Trick Cards; after a boss, Rare or better', () => {
    for (let i = 0; i < 40; i++) {
      const a = rewardChoices(false);
      expect(new Set(a).size).toBe(3);
      const b = rewardChoices(true);
      expect(b.every((id) => ['rare', 'epic', 'legendary'].includes(TRUMPS.find((t) => t.id === id)!.rarity))).toBe(true);
    }
  });
});

describe('the Museum and the achievements', () => {
  it('a Trick Card played goes to the Museum and unlocks what it earns', () => {
    const got: string[] = [];
    const found: TrumpId[] = [];
    progress.listenUnlock((l) => got.push(...l.map((a) => a.id)));
    progress.listenDiscover((id) => found.push(id));
    const before = discovered(progress.s);
    progress.trick('jackpot');
    progress.trick('jackpot');
    expect(found).toEqual(['jackpot']);
    expect(discovered(progress.s)).toBe(before + 1);
    expect(got).toContain('legend');
    progress.round({ won: true, net: 1200, exact: true, bothBust: false, jackpot: true });
    expect(got).toEqual(expect.arrayContaining(['firstWin', 'bullseye', 'jackpot', 'highRoller']));
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });
});
