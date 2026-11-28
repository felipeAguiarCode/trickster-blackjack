import { describe, expect, it } from 'vitest';
import { seededRng } from '../src/core/rng';
import { StackBank } from '../src/core/wallet';
import { ACHIEVEMENTS, discovered, progress } from '../src/games/trump21/progress';
import { cardValue, Duel, MAX_TRUMPS, OPEN_TRUMPS, rarityOf, ROULETTE_TRICKS, TRUMPS, type DuelEvent, type TrumpId } from '../src/games/trump21/rules';
import {
  advance,
  baseBet,
  boosterCategories,
  boosterPack,
  categoryPack,
  BOSS,
  BOSS_RULES,
  bossRule,
  decided,
  forfeit,
  freeDuel,
  loadBest,
  loadRun,
  loadStakes,
  minBetOf,
  newRun,
  runMaxRarity,
  pickBossRule,
  PURE_FILTERS,
  purePool,
  rivalAI,
  rivalMaxRarity,
  rivalOf,
  handCap,
  playerPool,
  rivalPool,
  RUN_LENGTH,
  tableMaxRarity,
  stageIndex,
  STAGES_PER_WORLD,
  tableBankroll,
  tableName,
  winStake,
} from '../src/games/trump21/run';
import { DECK_STD, deckChanges, DECKS, STAKES, stakeMods, WORLDS, type DeckDef, type DeckId } from '../src/games/trump21/progression';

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
    expect(tie.outcome()).toBe(0);
    expect(tie.payout(100)).toBe(100);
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

  it('every new run draws a condition for every boss: no two alike, none the one it had last run', () => {
    // the last run's lineup lives in localStorage: a little one here
    const store = new Map<string, string>();
    const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    const mock = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    Object.defineProperty(globalThis, 'localStorage', { value: mock, configurable: true, writable: true });
    try {
      let prev = newRun().bosses;
      const lineups = new Set<string>();
      for (let i = 0; i < 40; i++) {
        const r = newRun(1, DECKS[i % DECKS.length].id);
        const rules = WORLDS.map((w) => r.bosses[w.n]);
        expect(new Set(rules).size).toBe(WORLDS.length);
        for (const w of WORLDS) expect(r.bosses[w.n]).not.toBe(prev[w.n]);
        for (const w of WORLDS) if (r.bosses[w.n] === 'pureDeck') expect(r.pure?.[w.n]).toBeTruthy();
        lineups.add(rules.join('|'));
        prev = r.bosses;
      }
      expect(lineups.size).toBe(40);
    } finally {
      if (had) Object.defineProperty(globalThis, 'localStorage', had);
      else delete (globalThis as { localStorage?: unknown }).localStorage;
    }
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

describe('the decks', () => {
  it('the Normal Deck is the vanilla game; every other deck changes all four aspects, no two alike', () => {
    expect(DECKS.map((d) => d.id)).toEqual(['normal', 'vault', 'roulette', 'tight', 'rival']);
    expect(DECKS.map((d) => d.difficulty)).toEqual([2, 1, 3, 4, 5]);
    expect(DECKS[0]).toMatchObject(DECK_STD);
    expect(deckChanges(DECKS[0])).toEqual({ bank: false, tricks: false, rival: false, table: false });
    for (const d of DECKS.slice(1)) expect(deckChanges(d)).toEqual({ bank: true, tricks: true, rival: true, table: true });
    const rulesOf = (d: DeckDef) => JSON.stringify(Object.keys(DECK_STD).map((k) => d[k as keyof typeof DECK_STD]));
    expect(new Set(DECKS.map(rulesOf)).size).toBe(DECKS.length);
  });

  it('bankroll: the Vault carries 5,000 over; the others start every table against the rival, scaled', () => {
    const v = newRun(1, 'vault');
    expect([v.player, v.rival]).toEqual([5000, 250]);
    v.player = 5600;
    advance(v);
    expect([v.player, v.rival]).toEqual([5600, 350]);
    const cases: [DeckId, number, number][] = [
      ['normal', 250, 350],
      ['roulette', 315, 440],
      ['tight', 375, 525],
      ['rival', 200, 280],
    ];
    for (const [id, a, b] of cases) {
      const r = newRun(1, id);
      expect([r.player, r.rival]).toEqual([a, 250]);
      r.player = 900;
      advance(r);
      expect([r.player, r.rival]).toEqual([b, 350]);
    }
  });

  it('Trick Cards, rival and table: hand limits, the minimum bet, the rarest card', () => {
    expect(DECKS.map((d) => handCap(newRun(1, d.id)))).toEqual([5, 4, 5, 3, 7]);
    expect(DECKS.map((d) => d.rivalMax)).toEqual([5, 6, 5, 5, 10]);
    expect(minBetOf(newRun(1, 'normal'))).toBe(50);
    expect(minBetOf(newRun(1, 'vault'))).toBe(100);
    // the Tight Deck deals one rarity higher, to both sides; the rarest stays Legendary
    const tight = newRun(1, 'tight');
    expect([runMaxRarity(newRun(1, 'normal')), runMaxRarity(tight)]).toEqual(['common', 'uncommon']);
    expect(tableMaxRarity(10, 1)).toBe('legendary');
    expect(playerPool(1, 1).every((id) => ['common', 'uncommon'].includes(rarityOf(id)))).toBe(true);
    expect(rivalPool(1, 1, 1).some((id) => rarityOf(id) === 'uncommon')).toBe(true);
  });

  it('each side keeps to its own hand limit', () => {
    const d = new Duel(seededRng(3));
    d.maxTricks = 3;
    d.rivalMaxTricks = 10;
    for (let k = 0; k < 12; k++) d.start();
    expect(d.trumps.player).toHaveLength(3);
    expect(d.trumps.dealer).toHaveLength(10);
  });
});

describe('Trick Cards: one a round, kept, five at most', () => {
  it('each side starts with one and gains one a round, keeping the ones not played up to five', () => {
    const d = new Duel(seededRng(4));
    d.start();
    expect([d.trumps.player.length, d.trumps.dealer.length]).toEqual([1, 1]);
    for (let round = 2; round <= 7; round++) {
      d.start();
      expect(d.trumps.player.length).toBe(Math.min(round, MAX_TRUMPS));
    }
    // a carried hand gets the round's card on top
    const c = new Duel(seededRng(4));
    c.trumps.player = ['jackpot', 'mirror'];
    c.start();
    expect(c.trumps.player.slice(0, 2)).toEqual(['jackpot', 'mirror']);
    expect(c.trumps.player).toHaveLength(3);
  });
});

describe('the booster pack after a Royal Table', () => {
  it('three different Trick Cards, Rare or better; the odds climb with the world', () => {
    const order = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
    const top = (w: number) => {
      let n = 0;
      for (let i = 0; i < 400; i++) {
        const pack = boosterPack(w);
        expect(pack).toHaveLength(3);
        expect(new Set(pack).size).toBe(3);
        for (const id of pack) expect(order.indexOf(rarityOf(id))).toBeGreaterThanOrEqual(2);
        n += pack.filter((id) => rarityOf(id) !== 'rare').length;
      }
      return n;
    };
    expect(top(10)).toBeGreaterThan(top(2));
    // a deck's extra choice: four cards
    expect(boosterPack(3, 4)).toHaveLength(4);
  });

  it('after an ordinary table: three packs of different categories, each of its own cards, Common to Rare', () => {
    const order = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
    for (let i = 0; i < 200; i++) {
      const cats = boosterCategories(3);
      expect(cats).toHaveLength(3);
      expect(new Set(cats).size).toBe(3);
      for (const cat of cats) {
        const pack = categoryPack(cat, 4);
        expect(pack).toHaveLength(4);
        expect(new Set(pack).size).toBe(4);
        for (const id of pack) {
          const tr = TRUMPS.find((x) => x.id === id)!;
          expect(tr.category).toBe(cat);
          expect(order.indexOf(tr.rarity)).toBeLessThanOrEqual(2);
        }
      }
    }
  });
});

describe('the table\'s rarest Trick Card holds for both sides', () => {
  it('you are dealt nothing rarer than the rival may be, and rewards keep to the next table', () => {
    const order = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
    for (const w of WORLDS) {
      expect(tableMaxRarity(w.n)).toBe(w.maxRarity);
      for (let seed = 1; seed <= 8; seed++) {
        const d = new Duel(seededRng(seed + w.n * 10));
        d.playerPool = playerPool(w.n);
        d.dealerPool = rivalPool(w.n);
        d.openHand = true;
        const ev: DuelEvent[] = [...d.start()];
        for (let k = 0; k < 5; k++) ev.push(...d.hit('player'), ...d.dealerTurn(), ...d.start());
        for (const e of ev)
          if (e.t === 'gain' || e.t === 'overflow') expect(order.indexOf(TRUMPS.find((x) => x.id === e.id)!.rarity)).toBeLessThanOrEqual(order.indexOf(w.maxRarity));
      }
    }
  });
});

describe('Trickster Run', () => {
  it('ten halls of three tables: Table 01–20 and a Royal Table each, 30 confrontations, then the run is won', () => {
    expect([STAGES_PER_WORLD, BOSS, WORLDS.length, RUN_LENGTH]).toEqual([3, 2, 10, 30]);
    expect([tableName(1, 0), tableName(1, 1), tableName(1, 2), tableName(10, 1)]).toEqual(['Table 01', 'Table 02', 'Royal Table', 'Table 20']);
    expect(WORLDS.map((w) => w.hall)).toEqual([
      'The Lounge',
      'The Silver Room',
      'The Crimson Room',
      'The Emerald Club',
      'The Golden Hall',
      'The Obsidian Club',
      'The Sapphire Suite',
      'The Platinum Club',
      'The Diamond Palace',
      "The Joker's Court",
    ]);
    expect(WORLDS[9].boss).toBe('The Joker');
    const r = newRun(1, 'vault');
    expect([r.world, r.stage, r.stake]).toEqual([1, 0, 1]);
    expect([r.player, r.rival]).toEqual([5000, 250]);
    expect(BOSS_RULES).toContain(r.bosses[1]);
    let n = 1;
    while (!r.done) {
      // your bankroll carries over; the rival brings his table's
      r.player += 100;
      const before = r.player;
      advance(r);
      if (r.done) break;
      n++;
      expect(r.player).toBe(before);
      expect(r.rival).toBe(tableBankroll(r.world, r.stage, 1));
      if (r.stage === BOSS) expect(bossRule(r)).toBe(r.bosses[r.world]);
    }
    expect(n).toBe(30);
    expect([r.world, r.stage]).toEqual([10, BOSS]);
    expect(stageIndex(2, 0)).toBe(3);
  });

  it('the chips: base bets 50 to 1,000; rivals bring 5, 7 and 10 base bets', () => {
    expect(WORLDS.map((w) => w.baseBet)).toEqual([50, 75, 100, 150, 200, 300, 400, 500, 750, 1000]);
    const table = WORLDS.map((w) => [0, 1, 2].map((st) => tableBankroll(w.n, st)));
    expect(table[0]).toEqual([250, 350, 500]);
    expect(table[3]).toEqual([750, 1050, 1500]);
    expect(table[8]).toEqual([3750, 5250, 7500]);
    expect(table[9]).toEqual([5000, 7000, 10000]);
    // Gold Stakes and up raise them
    expect(baseBet(1, 3)).toBe(75);
    expect(tableBankroll(10, BOSS, 8)).toBe(40000);
  });

  it('the rivals: no card above their world’s rarest, sharper world by world, and a boss sharper still', () => {
    const order = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
    for (const w of WORLDS) {
      expect(rivalMaxRarity(w.n)).toBe(w.maxRarity);
      for (const id of rivalPool(w.n)) expect(order.indexOf(TRUMPS.find((x) => x.id === id)!.rarity)).toBeLessThanOrEqual(order.indexOf(w.maxRarity));
      expect(rivalPool(w.n).length).toBeGreaterThan(5);
    }
    expect(rivalMaxRarity(1, 5)).toBe('uncommon');
    const ag = WORLDS.map((w) => rivalAI(w.n, 0).aggression);
    expect([...ag].sort((a, b) => a - b)).toEqual(ag);
    expect(rivalAI(4, BOSS).aggression).toBeGreaterThan(rivalAI(4, 0).aggression);
    expect(rivalAI(10, 0).combo).toBeGreaterThan(rivalAI(1, 0).combo);
  });

  it('a rival’s bets: Guard halves your win, Stakes doubles the round, Bounty makes a loss cost more', () => {
    const d = spot([10, 9], [8, 7], { dealer: ['guard', 'stakes', 'bounty'] });
    d.openHand = true;
    expect(d.canUse('dealer', 'guard')).toBe(true);
    d.useTrump('dealer', 'guard');
    expect(d.payout(100)).toBe(150);
    d.useTrump('dealer', 'stakes');
    d.useTrump('dealer', 'bounty');
    expect([d.roundStakes, d.rivalBounty]).toEqual([2, true]);
    const closed = spot([10, 9], [8, 7], { dealer: ['guard'] });
    expect(closed.canUse('dealer', 'guard')).toBe(false);
  });

  it('the Stakes open one by one, each won opening the next', () => {
    expect(STAKES.map((x) => x.name)).toEqual(['Bronze Stakes', 'Silver Stakes', 'Gold Stakes', 'Platinum Stakes', 'Diamond Stakes', 'Obsidian Stakes', 'Royal Stakes', "Joker's Stakes"]);
    // each keeps the changes of those below it
    expect(stakeMods(4)).toMatchObject({ betScale: 1.5, rewardChoices: 2, aggression: 0.1 });
    expect(stakeMods(8)).toMatchObject({ betScale: 2, rarityUp: 1, startScale: 0.6, bossBankroll: 2 });
    const store = new Map<string, string>();
    const g = globalThis as { localStorage?: unknown };
    const before = g.localStorage;
    g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    try {
      expect(loadStakes().unlocked).toBe(1);
      expect(winStake(1)).toBe(true);
      expect(loadStakes()).toEqual({ unlocked: 2, won: [1] });
      expect(winStake(1)).toBe(false);
      winStake(2);
      expect(loadStakes().unlocked).toBe(3);
      expect(newRun(7, 'vault').player).toBe(3000);
    } finally {
      g.localStorage = before;
    }
  });

  it('a run saved with three stages and a boss carries on: two stages cleared means the boss now', () => {
    const store = new Map<string, string>();
    const ls = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    const g = globalThis as { localStorage?: unknown };
    const before = g.localStorage;
    g.localStorage = ls;
    try {
      // on old 1-3 with a stage stack, saved before the ten halls: the Royal Table now, your chips kept (at least 5,000)
      const old = { ...newRun(), stage: 2, player: 4200, rival: 3100, start: 4500, layout: undefined, stake: undefined };
      store.set('tbj.run.v1', JSON.stringify(old));
      store.set('tbj.runbest.v1', JSON.stringify({ world: 1, stage: 3 }));
      const r = loadRun()!;
      expect(r.stage).toBe(BOSS);
      expect([r.player, r.rival]).toEqual([5000, 500]);
      expect(r.layout).toBe(3);
      expect(loadBest()).toMatchObject({ world: 1, stage: BOSS });
      // on old 1-2: still 1-2, the stacks kept
      store.set('tbj.run.v1', JSON.stringify({ ...old, stage: 1, player: 7200 }));
      expect(loadRun()).toMatchObject({ stage: 1, player: 7200, rival: 350, stake: 1 });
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
    expect(Object.keys(next.bosses)).toHaveLength(WORLDS.length);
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
