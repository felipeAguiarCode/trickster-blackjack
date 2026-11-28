import { describe, expect, it } from 'vitest';
import { setLang, t } from '../src/core/i18n';
import { seededRng } from '../src/core/rng';
import { TRUMP_ICON } from '../src/games/trump21/cardArt';
import { cardValue, CATEGORIES, Duel, RARITIES, rarityOf, TRUMPS, type TrumpId } from '../src/games/trump21/rules';
import '../src/games/trump21/trickText3';

// setLang marks the page's language: a bare stand-in for the test's missing page
(globalThis as { document?: unknown }).document ??= { documentElement: {} };

/** The third wave of Trick Cards: ten more in every category. */
const THIRD: TrumpId[] = TRUMPS.slice(70).map((x) => x.id);

/** A duel just dealt, with hands and Trick Cards set for the test. */
const spot = (player: number[], dealer: number[], trumps: { player?: TrumpId[]; dealer?: TrumpId[] } = {}, seed = 1) => {
  const d = new Duel(seededRng(seed));
  d.start();
  d.player = player.slice();
  d.dealer = dealer.slice();
  d.deck = Array.from({ length: 11 }, (_, i) => i + 1).filter((v) => !player.includes(v) && !dealer.includes(v));
  d.trumps = { player: (trumps.player ?? []).slice(), dealer: (trumps.dealer ?? []).slice() };
  return d;
};

describe('the third wave of Trick Cards', () => {
  it('ten more in every category, every one with a rarity, art, and a name and effect in both languages', () => {
    expect(TRUMPS).toHaveLength(150);
    expect(new Set(TRUMPS.map((x) => x.id)).size).toBe(150);
    expect(THIRD).toHaveLength(80);
    for (const c of CATEGORIES) expect(TRUMPS.slice(70).filter((x) => x.category === c)).toHaveLength(10);
    // every category's ten climb the rarities: commons first, exactly one Legendary
    for (const c of CATEGORIES) {
      const r = TRUMPS.slice(70).filter((x) => x.category === c).map((x) => RARITIES.indexOf(x.rarity));
      expect([...r].sort()).toEqual(r);
      expect(r.filter((x) => x === 4)).toHaveLength(1);
    }
    for (const id of THIRD) {
      const ic = TRUMP_ICON[id];
      expect(ic && (ic.svg || ic.icon || ic.text)).toBeTruthy();
      for (const lang of ['en', 'pt'] as const) {
        setLang(lang);
        expect(t(`tr.${id}`)).not.toBe(`tr.${id}`);
        expect(t(`tr.${id}.d`)).not.toBe(`tr.${id}.d`);
      }
    }
    setLang('en');
  });

  it('every new card plays safely: no card lost or made up, totals and payouts sound', () => {
    let played = 0;
    for (const id of THIRD)
      for (let seed = 1; seed <= 40; seed++) {
        const d = new Duel(seededRng(seed));
        d.start();
        d.trumps.player = [id, 'lock', 'mirror', 'call2'];
        d.trumps.dealer = ['burn', 'force'];
        // a few hits so hands of every size turn up
        for (let k = 0; k < seed % 4; k++) d.hit('player');
        if (seed % 5 === 0) d.target = 17;
        if (!d.canUse('player', id)) continue;
        expect(() => d.useTrump('player', id)).not.toThrow();
        played++;
        const all = [...d.deck, ...d.player, ...d.dealer];
        expect(new Set(all).size).toBe(all.length);
        expect(all.length).toBe(id === 'shortDeck' ? 10 : 11);
        for (const c of all) expect(cardValue(c)).toBeGreaterThanOrEqual(1);
        expect(d.trumps.player.length).toBeLessThanOrEqual(5);
        expect([1, 0, -1]).toContain(d.outcome());
        expect(d.payout(100)).toBeGreaterThanOrEqual(0);
        // the dealer can still play out his turn
        expect(() => d.dealerTurn()).not.toThrow();
      }
    expect(played).toBeGreaterThan(80 * 10);
  });
});

describe('attack', () => {
  it('Dead Weight and Anchor add to the dealer; Hex and Trip Wire load his draws', () => {
    const d = spot([10, 5], [9, 8], { player: ['weigh', 'anchor', 'hex', 'trip'] });
    d.useTrump('player', 'weigh');
    d.useTrump('player', 'anchor');
    expect(d.total('dealer')).toBe(20);
    d.useTrump('player', 'hex');
    d.hit('dealer');
    expect(cardValue(d.dealer[2])).toBe(11);
    d.useTrump('player', 'trip');
    d.hit('dealer');
    expect(d.dealer).toHaveLength(5);
  });

  it('Snipe and Swipe take the dealer’s lowest face-up card, never the hidden one', () => {
    const d = spot([10, 4], [2, 9, 3], { player: ['snipe'] });
    d.useTrump('player', 'snipe');
    expect(d.dealer).toEqual([2, 9]);
    const s = spot([10, 4], [2, 9, 3], { player: ['swipe'] });
    s.useTrump('player', 'swipe');
    expect(s.player).toEqual([10, 4, 3]);
  });

  it('Checkmate empties his Trick Cards and freezes him; Stun stops him at 15+', () => {
    const d = spot([10, 4], [9, 7], { player: ['checkmate'], dealer: ['burn', 'force'] });
    d.useTrump('player', 'checkmate');
    expect(d.trumps.dealer).toEqual([]);
    expect(d.frozen.dealer).toBe(true);
    const s = spot([10, 4], [9, 7], { player: ['stun'] });
    s.useTrump('player', 'stun');
    s.dealerTurn();
    expect(s.stood.dealer).toBe(true);
    expect(s.dealer).toHaveLength(2);
  });
});

describe('defense', () => {
  it('Bastion stops every dealer card, Sentinel the next one, Brace a Freeze, Grip a Burn', () => {
    const b = spot([10, 4], [9, 7], { player: ['bastion'], dealer: ['line17', 'burn'] });
    b.useTrump('player', 'bastion');
    b.useTrump('dealer', 'line17');
    b.useTrump('dealer', 'burn');
    expect(b.target).toBe(21);
    expect(b.player).toEqual([10, 4]);
    const s = spot([10, 4], [9, 7], { player: ['sentinel'], dealer: ['line17', 'line18'] });
    s.useTrump('player', 'sentinel');
    s.useTrump('dealer', 'line17');
    expect(s.target).toBe(21);
    s.useTrump('dealer', 'line18');
    expect(s.target).toBe(18);
    const f = spot([10, 4], [9, 7], { player: ['brace', 'grip'], dealer: ['freeze', 'burn'] });
    f.useTrump('player', 'brace');
    f.useTrump('player', 'grip');
    f.useTrump('dealer', 'freeze');
    f.useTrump('dealer', 'burn');
    expect(f.frozen.player).toBe(false);
    expect(f.player).toEqual([10, 4]);
  });

  it('Ward blocks two attacks, Aegis three; Thorns blocks one and deals the dealer a card', () => {
    const w = spot([10, 4], [9, 2], { player: ['ward'], dealer: ['burn', 'force', 'burn'] });
    w.useTrump('player', 'ward');
    w.useTrump('dealer', 'burn');
    w.useTrump('dealer', 'force');
    expect(w.player).toEqual([10, 4]);
    w.useTrump('dealer', 'burn');
    expect(w.player).toEqual([10]);
    const th = spot([10, 4], [9, 2], { player: ['thorns'], dealer: ['burn'] });
    th.useTrump('player', 'thorns');
    th.useTrump('dealer', 'burn');
    expect(th.player).toEqual([10, 4]);
    expect(th.dealer).toHaveLength(3);
  });

  it('Padding makes a forced card the lowest left', () => {
    const d = spot([10, 4], [9, 7], { player: ['padding'], dealer: ['force'] });
    d.useTrump('player', 'padding');
    d.useTrump('dealer', 'force');
    expect(d.player[2]).toBe(1);
  });
});

describe('manipulation', () => {
  it('Plus One, Flip, Step Up and Step Down reshape the hand', () => {
    const d = spot([10, 3], [8, 7], { player: ['plusOne', 'flip'] });
    d.useTrump('player', 'plusOne');
    expect(d.total('player')).toBe(14);
    d.useTrump('player', 'flip');
    expect(d.player).toEqual([10, 9]);
    expect(d.deck).toContain(3);
    const u = spot([10, 5], [9, 7], { player: ['bump', 'dip'] });
    u.useTrump('player', 'bump');
    expect(u.player).toEqual([10, 6]);
    u.useTrump('player', 'dip');
    expect(u.player).toEqual([10, 5]);
  });

  it('Sculpt, Alchemy and Rewrite land as close to the target as the deck allows', () => {
    const s = spot([10, 2], [9, 7], { player: ['sculpt'] });
    s.useTrump('player', 'sculpt');
    expect(s.total('player')).toBe(21);
    const a = spot([5, 2, 3], [9, 7], { player: ['alchemy'] });
    a.useTrump('player', 'alchemy');
    expect(a.total('player')).toBe(21);
    const r = spot([1, 2], [9, 7], { player: ['rewrite'] });
    r.useTrump('player', 'rewrite');
    expect(r.total('player')).toBe(21);
    expect(r.player).toHaveLength(2);
  });
});

describe('betting', () => {
  it('Sweetener pays 1.5 to 1; Mother Lode 4 to 1 and half back on a loss', () => {
    const w = spot([10, 9], [8, 7], { player: ['sweetener'] });
    w.useTrump('player', 'sweetener');
    expect(w.payout(100)).toBe(250);
    const m = spot([10, 9], [8, 7], { player: ['motherlode'] });
    m.useTrump('player', 'motherlode');
    expect(m.payout(100)).toBe(500);
    const l = spot([10, 3], [9, 8], { player: ['motherlode'] });
    l.useTrump('player', 'motherlode');
    expect(l.payout(100)).toBe(50);
  });

  it('High Roller gives ties to the dealer; Safety Net and Insurance give a loss back', () => {
    const h = spot([10, 8], [9, 7, 2], { player: ['highRoller'] });
    expect(h.outcome()).toBe(0);
    h.useTrump('player', 'highRoller');
    expect(h.outcome()).toBe(-1);
    const n = spot([10, 8, 5], [9, 7], { player: ['safetyNet'] });
    n.useTrump('player', 'safetyNet');
    expect(n.payout(100)).toBe(50);
    const i = spot([10, 8], [9, 7, 5], { player: ['insurance'] });
    i.useTrump('player', 'insurance');
    expect(i.payout(100)).toBe(100);
  });

  it('Natural, Photo Finish, Underdog and Lucky Seven pay one or two more', () => {
    const d = spot([10, 9], [8, 7, 3], { player: ['natural', 'closeCall'] });
    d.useTrump('player', 'natural');
    d.useTrump('player', 'closeCall');
    expect(d.winPays).toBe(3);
    const s = spot([7, 2, 3, 6], [9, 8], { player: ['underdog', 'luckySeven'] });
    s.useTrump('player', 'underdog');
    s.useTrump('player', 'luckySeven');
    expect(s.winPays).toBe(4);
  });
});

describe('intelligence', () => {
  it('Insight keeps the next card known after every draw', () => {
    const d = spot([10, 2], [9, 7], { player: ['insight'] });
    d.useTrump('player', 'insight');
    const next = d.nextCard;
    expect(next).toBe(cardValue(d.deck[0]));
    d.hit('player');
    expect(d.nextCard).toBe(cardValue(d.deck[0]));
  });

  it('Tell, Read, Tally and Forecast report without changing a thing', () => {
    const d = spot([10, 2], [9, 7], { player: ['tell', 'intent', 'tally', 'forecast'] });
    const before = JSON.stringify([d.player, d.dealer, d.deck]);
    const ev = [...d.useTrump('player', 'tell'), ...d.useTrump('player', 'intent'), ...d.useTrump('player', 'tally'), ...d.useTrump('player', 'forecast')];
    expect(ev.find((e) => e.t === 'tell')).toMatchObject({ high: true });
    expect(ev.find((e) => e.t === 'tally')).toMatchObject({ of: 7 });
    expect(JSON.stringify([d.player, d.dealer, d.deck])).toBe(before);
  });
});

describe('rule breaker', () => {
  it('Low Wins, Soft Line, Ace High, Card Cap and Tailor-Made bend the rules', () => {
    const lw = spot([10, 5], [9, 8], { player: ['lowWins'] });
    expect(lw.outcome()).toBe(-1);
    lw.useTrump('player', 'lowWins');
    expect(lw.outcome()).toBe(1);
    const sl = spot([10, 9, 3], [8, 7], { player: ['softLine'] });
    expect(sl.outcome()).toBe(-1);
    sl.useTrump('player', 'softLine');
    expect(sl.outcome()).toBe(1);
    const ah = spot([1, 9], [10, 8], { player: ['aceHigh'] });
    ah.useTrump('player', 'aceHigh');
    expect(ah.total('player')).toBe(20);
    const cc = spot([2, 3, 4, 5], [9, 8], { player: ['cardCap'] });
    cc.useTrump('player', 'cardCap');
    expect(cc.canHit('player')).toBe(false);
    cc.hit('player');
    expect(cc.player).toHaveLength(4);
    const tm = spot([10, 8], [9, 7], { player: ['tailor'] });
    tm.useTrump('player', 'tailor');
    expect(tm.target).toBe(18);
  });

  it('Ceasefire stops every Trick Card after it', () => {
    const d = spot([10, 8], [9, 7], { player: ['ceasefire', 'call2'], dealer: ['burn'] });
    d.useTrump('player', 'ceasefire');
    expect(d.canUse('player', 'call2')).toBe(false);
    expect(d.canUse('dealer', 'burn')).toBe(false);
  });
});

describe('utility', () => {
  it('Forge melts two cards into one a rarity higher; Salvage brings back a common', () => {
    const f = spot([10, 8], [9, 7], { player: ['forge', 'call2', 'call3'] }, 4);
    f.useTrump('player', 'forge');
    expect(f.trumps.player).toHaveLength(1);
    expect(rarityOf(f.trumps.player[0])).toBe('uncommon');
    const s = spot([10, 2], [9, 7], { player: ['call3', 'salvage'] });
    s.useTrump('player', 'call3');
    s.useTrump('player', 'salvage');
    expect(s.trumps.player).toEqual(['call3']);
  });

  it('Mastermind fills the hand; Reroll swaps all the others; Treasure is Rare or better', () => {
    const m = spot([10, 2], [9, 7], { player: ['mastermind'] });
    m.useTrump('player', 'mastermind');
    expect(m.trumps.player).toHaveLength(5);
    const r = spot([10, 2], [9, 7], { player: ['reroll', 'call2', 'call3'] });
    r.useTrump('player', 'reroll');
    expect(r.trumps.player).toHaveLength(2);
    for (let seed = 1; seed < 20; seed++) {
      const tr = spot([10, 2], [9, 7], { player: ['treasure'] }, seed);
      tr.useTrump('player', 'treasure');
      expect(['rare', 'epic', 'legendary']).toContain(rarityOf(tr.trumps.player[0]));
    }
  });
});

describe('recovery', () => {
  it('Lifeline and Cushion turn a bust around; Saving Throw and Rollback send cards back', () => {
    const l = spot([10, 9, 5], [8, 7], { player: ['lifeline'] });
    expect(l.outcome()).toBe(-1);
    l.useTrump('player', 'lifeline');
    expect(l.final('player')).toBe(20);
    expect(l.outcome()).toBe(1);
    const c = spot([10, 9, 4], [8, 7], { player: ['cushion'] });
    c.useTrump('player', 'cushion');
    expect(c.final('player')).toBe(19);
    const s = spot([10, 6, 4, 5], [9, 8], { player: ['savingThrow'] });
    s.useTrump('player', 'savingThrow');
    expect(s.total('player')).toBeLessThanOrEqual(21);
    expect(s.player).toEqual([10, 6, 4]);
    const r = spot([2, 3, 4, 5], [9, 8], { player: ['rollback'] });
    r.useTrump('player', 'rollback');
    expect(r.player).toEqual([2, 3]);
  });

  it('Shave and Trim take points off; Thaw lifts a freeze', () => {
    const d = spot([10, 9, 3], [8, 7], { player: ['shave', 'trim', 'thaw'] });
    d.useTrump('player', 'shave');
    d.useTrump('player', 'trim');
    expect(d.total('player')).toBe(19);
    d.frozen.player = true;
    d.useTrump('player', 'thaw');
    expect(d.frozen.player).toBe(false);
  });
});
