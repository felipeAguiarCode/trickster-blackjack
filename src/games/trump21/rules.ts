import { cryptoRng, shuffle, type Rng } from '../../core/rng';

/**
 * Trump 21 — an original "duel" blackjack: one deck of eleven cards numbered 1–11, the player
 * against the dealer, and trump cards that bend the rules (target, draws, stakes…).
 *
 * Bonus trumps: the player's hit may turn up a trump card instead of the card (BONUS_ON_HIT, one
 * hit in five, while the trump hand has room). It joins the hand, the turn stays the player's and
 * the next hit is a sure card, so the bonus never costs the draw. The dealer's hits bring a trump
 * along with the card (TRUMP_ON_HIT).
 *
 * A Trick Card hand holds five (MAX_TRUMPS); a new one that comes with a full hand is discarded
 * at once, until one is played. Safe Exit (the player's, rare) ends the round at once and half of every
 * stake comes back (`exited`, `payout`). Target cards set the line to 17, 18, 19, 20, 21, 22, 23,
 * 24, 27 or 29.
 *
 * A run's boss may deal two or three decks: every number then comes two or three times, and a
 * card is its number plus 100 for each deck before its own (`cardValue`), so every card stays one
 * of a kind while the totals count only the numbers.
 *
 * The game calls the trumps "Trick Cards" (Trickster Blackjack); the code keeps the trump names.
 * Every card has a rarity and a category:
 * - Rarity sets how often it is dealt: of the cards dealt, 45% are Common, 30% Uncommon, 15% Rare,
 *   8% Epic and 2% Legendary (RARITY_SHARE), shared evenly by the cards of each tier. The tiers are
 *   sized so a card of a higher tier is always rarer than one of a lower tier. The dealer only
 *   gets the cards marked `dealer`, at the same per-card weights (dealWeight).
 * - Category tells the player what a card is for at a glance (CATEGORIES): Attack, Defense,
 *   Manipulation, Betting, Intelligence, Rule Breaker, Utility, Recovery.
 */

export type Side = 'player' | 'dealer';

export type TrumpId =
  // draw control
  | 'precision'
  | 'feather'
  | 'call1'
  | 'call2'
  | 'call3'
  | 'call4'
  | 'call5'
  | 'call6'
  | 'call7'
  | 'call8'
  | 'twin'
  | 'redraw'
  | 'recall'
  | 'lighten'
  // information
  | 'glimpse'
  | 'foresight'
  | 'reshuffle'
  // target
  | 'line17'
  | 'line18'
  | 'line19'
  | 'line20'
  | 'reset21'
  | 'line22'
  | 'line23'
  | 'line24'
  | 'line27'
  | 'line29'
  // attack
  | 'burn'
  | 'switch'
  | 'force'
  | 'freeze'
  | 'shatter'
  | 'pickpocket'
  | 'blindfold'
  | 'heist'
  | 'gift'
  | 'overload'
  | 'rewind'
  | 'swapLow'
  | 'swapHigh'
  | 'swapHands'
  | 'redeal'
  // defence
  | 'barrier'
  // stakes
  | 'guard'
  | 'fortress'
  | 'stakes'
  | 'bounty'
  | 'bullseye'
  | 'safeExit'
  // supply
  | 'reinforce'
  // the second wave of Trick Cards (one or more in every category)
  | 'restock'
  | 'count'
  | 'raise'
  | 'lower'
  | 'scout'
  | 'trade'
  | 'lock'
  | 'bustBounty'
  | 'undo'
  | 'mirror'
  | 'jinx'
  | 'copycat'
  | 'mulligan'
  | 'wildTarget'
  | 'purge'
  | 'windfall'
  | 'suddenDeath'
  | 'jackpot'
  | 'immunity'
  | 'slotMachine';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

/** What a card is for: */
export type Category =
  /** hurt the opponent directly */
  | 'attack'
  /** protect the hand and cancel attacks */
  | 'defense'
  /** change cards and hand values */
  | 'manipulation'
  /** change bets and rewards */
  | 'betting'
  /** reveal hidden information */
  | 'intelligence'
  /** change the table rules */
  | 'ruleBreaker'
  /** manage and replace Trick Cards */
  | 'utility'
  /** rescue a hand in trouble */
  | 'recovery';
export const CATEGORIES: Category[] = ['attack', 'defense', 'manipulation', 'betting', 'intelligence', 'ruleBreaker', 'utility', 'recovery'];

export interface TrumpInfo {
  id: TrumpId;
  rarity: Rarity;
  category: Category;
  /** Can the dealer receive it? */
  dealer?: boolean;
}

/** Every trump: its rarity (how often it is dealt) and its category (what it is for). */
export const TRUMPS: TrumpInfo[] = [
  { id: 'precision', rarity: 'common', category: 'manipulation', dealer: true },
  { id: 'feather', rarity: 'common', category: 'manipulation' },
  { id: 'call1', rarity: 'common', category: 'manipulation' },
  { id: 'call2', rarity: 'common', category: 'manipulation' },
  { id: 'call3', rarity: 'common', category: 'manipulation' },
  { id: 'call4', rarity: 'common', category: 'manipulation', dealer: true },
  { id: 'call5', rarity: 'common', category: 'manipulation', dealer: true },
  { id: 'call6', rarity: 'common', category: 'manipulation' },
  { id: 'call7', rarity: 'common', category: 'manipulation' },
  { id: 'call8', rarity: 'common', category: 'manipulation' },
  { id: 'twin', rarity: 'uncommon', category: 'manipulation' },
  { id: 'redraw', rarity: 'uncommon', category: 'recovery' },
  { id: 'recall', rarity: 'common', category: 'recovery', dealer: true },
  { id: 'lighten', rarity: 'uncommon', category: 'recovery', dealer: true },
  { id: 'glimpse', rarity: 'common', category: 'intelligence' },
  { id: 'foresight', rarity: 'common', category: 'intelligence' },
  { id: 'reshuffle', rarity: 'common', category: 'manipulation' },
  { id: 'line17', rarity: 'epic', category: 'ruleBreaker', dealer: true },
  { id: 'line18', rarity: 'rare', category: 'ruleBreaker', dealer: true },
  { id: 'line19', rarity: 'uncommon', category: 'ruleBreaker', dealer: true },
  { id: 'line20', rarity: 'common', category: 'ruleBreaker', dealer: true },
  { id: 'reset21', rarity: 'uncommon', category: 'ruleBreaker', dealer: true },
  { id: 'line22', rarity: 'common', category: 'ruleBreaker', dealer: true },
  { id: 'line23', rarity: 'uncommon', category: 'ruleBreaker', dealer: true },
  { id: 'line24', rarity: 'rare', category: 'ruleBreaker', dealer: true },
  { id: 'line27', rarity: 'rare', category: 'ruleBreaker', dealer: true },
  { id: 'line29', rarity: 'epic', category: 'ruleBreaker' },
  { id: 'burn', rarity: 'uncommon', category: 'attack', dealer: true },
  { id: 'switch', rarity: 'uncommon', category: 'manipulation' },
  { id: 'force', rarity: 'uncommon', category: 'attack', dealer: true },
  { id: 'freeze', rarity: 'rare', category: 'attack', dealer: true },
  { id: 'shatter', rarity: 'uncommon', category: 'attack', dealer: true },
  { id: 'pickpocket', rarity: 'rare', category: 'utility' },
  { id: 'blindfold', rarity: 'epic', category: 'defense' },
  { id: 'heist', rarity: 'rare', category: 'attack', dealer: true },
  { id: 'gift', rarity: 'rare', category: 'attack' },
  { id: 'overload', rarity: 'legendary', category: 'attack' },
  { id: 'rewind', rarity: 'uncommon', category: 'manipulation' },
  { id: 'swapLow', rarity: 'uncommon', category: 'manipulation' },
  { id: 'swapHigh', rarity: 'uncommon', category: 'manipulation' },
  { id: 'swapHands', rarity: 'legendary', category: 'manipulation' },
  { id: 'redeal', rarity: 'epic', category: 'manipulation' },
  { id: 'barrier', rarity: 'uncommon', category: 'defense', dealer: true },
  { id: 'guard', rarity: 'common', category: 'betting' },
  { id: 'fortress', rarity: 'legendary', category: 'betting' },
  { id: 'stakes', rarity: 'rare', category: 'betting' },
  { id: 'bounty', rarity: 'epic', category: 'betting' },
  { id: 'bullseye', rarity: 'epic', category: 'betting' },
  { id: 'safeExit', rarity: 'rare', category: 'recovery' },
  { id: 'reinforce', rarity: 'uncommon', category: 'utility' },
  { id: 'restock', rarity: 'common', category: 'utility' },
  { id: 'count', rarity: 'common', category: 'intelligence' },
  { id: 'raise', rarity: 'common', category: 'ruleBreaker' },
  { id: 'lower', rarity: 'common', category: 'ruleBreaker' },
  { id: 'scout', rarity: 'uncommon', category: 'intelligence' },
  { id: 'trade', rarity: 'uncommon', category: 'utility' },
  { id: 'lock', rarity: 'uncommon', category: 'defense' },
  { id: 'bustBounty', rarity: 'uncommon', category: 'betting' },
  { id: 'undo', rarity: 'uncommon', category: 'recovery' },
  { id: 'mirror', rarity: 'rare', category: 'defense' },
  { id: 'jinx', rarity: 'rare', category: 'attack' },
  { id: 'copycat', rarity: 'rare', category: 'utility' },
  { id: 'mulligan', rarity: 'rare', category: 'recovery' },
  { id: 'wildTarget', rarity: 'rare', category: 'ruleBreaker' },
  { id: 'purge', rarity: 'epic', category: 'attack' },
  { id: 'windfall', rarity: 'epic', category: 'utility' },
  { id: 'suddenDeath', rarity: 'epic', category: 'ruleBreaker' },
  { id: 'jackpot', rarity: 'legendary', category: 'betting' },
  { id: 'immunity', rarity: 'legendary', category: 'defense' },
  { id: 'slotMachine', rarity: 'epic', category: 'manipulation' },
];

/** Of the cards dealt to the player, the share of each rarity. */
export const RARITY_SHARE: Record<Rarity, number> = { common: 0.45, uncommon: 0.3, rare: 0.15, epic: 0.08, legendary: 0.02 };
export const rarityOf = (id: TrumpId) => TRUMPS.find((t) => t.id === id)!.rarity;
export const categoryOf = (id: TrumpId) => TRUMPS.find((t) => t.id === id)!.category;
const TIER_SIZE = Object.fromEntries(RARITIES.map((r) => [r, TRUMPS.filter((t) => t.rarity === r).length])) as Record<Rarity, number>;
/** Chance of one card in a full deal: its rarity's share, split evenly in the tier. */
export const dealWeight = (id: TrumpId): number => RARITY_SHARE[rarityOf(id)] / TIER_SIZE[rarityOf(id)];
export const PLAYER_TRUMPS: TrumpId[] = TRUMPS.map((t) => t.id);
export const DEALER_TRUMPS: TrumpId[] = TRUMPS.filter((t) => t.dealer).map((t) => t.id);
/** A Trick Card hand holds five at most (a new one that comes with the hand full is discarded at once, until one is played). */
export const MAX_TRUMPS = 5;
/** Chance that a card the dealer hits brings a trump along with it. */
export const TRUMP_ON_HIT = 0.3;
/** Chance that the player's hit turns up a bonus trump instead of the card (the next hit is then a sure card). */
export const BONUS_ON_HIT = 0.2;
/** Bullseye: a win exactly on the target pays this much more (3 to 1; 4 to 1 with Bounty). */
export const BULLSEYE_EXTRA = 2;

const CALLS: Partial<Record<TrumpId, number>> = { call1: 1, call2: 2, call3: 3, call4: 4, call5: 5, call6: 6, call7: 7, call8: 8 };

/** A card's number: a card is its number plus 100 for every deck before its own (7, 107 and 207 are three sevens). */
export const cardValue = (c: number) => c % 100;
const lowest = (cs: number[]) => cs.reduce((a, b) => (cardValue(b) < cardValue(a) ? b : a));
const highest = (cs: number[]) => cs.reduce((a, b) => (cardValue(b) > cardValue(a) ? b : a));

/**
 * Lucky Roulette (a run's boss condition): the Trick Card effects the table's slot machine can land
 * on. Each works the same for either side, so the roulette may hand it to you or to the rival.
 */
export const ROULETTE_TRICKS: TrumpId[] = [
  'call2',
  'call3',
  'call4',
  'call5',
  'call6',
  'call7',
  'precision',
  'feather',
  'twin',
  'redraw',
  'recall',
  'lighten',
  'burn',
  'switch',
  'force',
  'freeze',
  'shatter',
  'pickpocket',
  'heist',
  'gift',
  'overload',
  'rewind',
  'swapLow',
  'swapHigh',
  'swapHands',
  'redeal',
  'barrier',
  'mulligan',
  'restock',
  'reinforce',
];

/** Trumps aimed at the opponent. A Barrier blocks the first one played against its owner in the round. */
export const ATTACK_TRUMPS: TrumpId[] = [
  'burn',
  'switch',
  'force',
  'freeze',
  'shatter',
  'pickpocket',
  'blindfold',
  'heist',
  'gift',
  'overload',
  'rewind',
  'swapLow',
  'swapHigh',
  'swapHands',
  'redeal',
  'trade',
  'jinx',
  'purge',
  'slotMachine',
];
/** Trick Cards that take the opponent's Trick Cards: a Lock stops them. */
const TRICK_THEFT: TrumpId[] = ['shatter', 'pickpocket', 'trade', 'purge'];
export const isAttackTrump = (id: TrumpId) => ATTACK_TRUMPS.includes(id);
const LINES: Partial<Record<TrumpId, number>> = {
  line17: 17,
  line18: 18,
  line19: 19,
  line20: 20,
  reset21: 21,
  line22: 22,
  line23: 23,
  line24: 24,
  line27: 27,
  line29: 29,
};
/** The target a line sets (Line 17…29, Reset 21); undefined for any other trump. */
export const lineValue = (id: TrumpId): number | undefined => LINES[id];
export const isTargetTrump = (id: TrumpId) => LINES[id] !== undefined;

export type DuelEvent =
  | { t: 'draw'; side: Side; value: number }
  | { t: 'back'; side: Side; value: number }
  | { t: 'switch'; a: number; b: number }
  | { t: 'target'; n: number }
  | { t: 'trump'; side: Side; id: TrumpId; ok: boolean }
  /** A new trump; `bonus`: it came out of the deck with a hit (the player's draw is still to come). */
  | { t: 'gain'; side: Side; id: TrumpId; bonus?: boolean }
  /** Heist / Gift: a card goes from one hand to the other. */
  | { t: 'move'; from: Side; to: Side; value: number }
  /** `side`'s Barrier stopped the opponent's attack trump `id`. */
  | { t: 'blocked'; side: Side; id: TrumpId; by?: 'barrier' | 'immunity' | 'lock' }
  /** Count: how many of the cards the player can't see would keep the hand at or under the target. */
  | { t: 'count'; safe: number; of: number }
  /** Scout: the next three cards of the deck, top first. */
  | { t: 'scout'; values: number[] }
  /** Trade: one Trick Card of each side changed hands. */
  | { t: 'trade'; side: Side; gave: TrumpId; got: TrumpId }
  /** Mirror: the dealer's attack `id` was turned back on the dealer. */
  | { t: 'reflect'; id: TrumpId }
  /** Purge: the dealer lost all its `n` Trick Cards. */
  | { t: 'purge'; n: number }
  /** Sudden Death: the round ends now. */
  | { t: 'sudden' }
  /**
   * Slot Machine: every card of both hands goes back into the deck and the reels spin new hands of
   * the same size; `player` / `dealer` are the cards they land on (the draws that follow deal them).
   */
  | { t: 'slots'; side: Side; player: number[]; dealer: number[] }
  /**
   * Low Swap / High Swap (`a`: the card `side` gave, `b`: the one it took, each to the other's
   * place in the hand) or Hand Swap (the two hands change places).
   */
  | { t: 'swap'; side: Side; kind: 'low' | 'high' | 'hands'; a?: number; b?: number }
  /** Redeal: every card of both hands goes back into the deck (the draws that follow deal them again). */
  | { t: 'redeal'; side: Side }
  /** A new trump came with the player's hand full (MAX_TRUMPS): it is discarded at once. */
  | { t: 'overflow'; side: Side; id: TrumpId }
  | { t: 'lose'; side: Side; id: TrumpId; by: 'shatter' | 'pickpocket' }
  | { t: 'foresee'; value: number }
  | { t: 'shuffle' }
  | { t: 'freeze'; side: Side }
  | { t: 'reveal' }
  /** Safe Exit: the player leaves the round; half of every stake comes back. */
  | { t: 'exit'; side: Side }
  | { t: 'stand'; side: Side };

export class Duel {
  deck: number[] = [];
  player: number[] = [];
  dealer: number[] = [];
  target = 21;
  guard = false;
  fortress = false;
  stakes = 1;
  /** Extra winnings multiplier (Bounty: a win pays 2:1). */
  winMult = 1;
  glimpsed = false;
  /** The player knows the top card of the deck (Foresight). */
  knownTop = false;
  /** Frozen side must stand on its next turn. */
  frozen: Record<Side, boolean> = { player: false, dealer: false };
  /** The dealer can't play trumps this round (Blindfold). */
  blinded = false;
  /** Chance (0..1) that the dealer plays a trump when he has a good one. */
  aggression = 0.6;
  /** Barrier: the opponent's next attack trump this round is blocked. */
  barrier: Record<Side, boolean> = { player: false, dealer: false };
  /** Bullseye: a win exactly on the target pays BULLSEYE_EXTRA more. */
  bullseye = false;
  /** Safe Exit: the player left the round (it is over; half of every stake comes back). */
  exited = false;
  /** Lock: the player's Trick Cards can't be discarded or stolen this round. */
  locked = false;
  /** Mirror: the dealer's next attack Trick Card is turned back on the dealer. */
  mirror = false;
  /** Immunity: no attack Trick Card of the dealer's works on the player this round. */
  immune = false;
  /** Jinx: the dealer's next card is the highest one left in the deck. */
  jinx = false;
  /** Bust Bounty: a win while the dealer is over the target pays one more. */
  bustBounty = false;
  /** The most Trick Cards a hand holds (a run's boss may lower it). */
  maxTricks = MAX_TRUMPS;
  /** No new Trick Cards are dealt (a run's boss condition). */
  sealed = false;
  /** The target every round starts at (a run's boss may lower it). */
  baseTarget = 21;
  /** Ties go to the dealer instead of the player (a run's boss condition). */
  tiesToDealer = false;
  /** How many decks every round is dealt from (a run's boss may deal two or three). */
  decks = 1;
  /** The player's last hit drew a bonus trump instead of a card: still the player's turn. */
  lastHitBonus = false;
  private sure = false;
  stood: Record<Side, boolean> = { player: false, dealer: false };
  trumps: Record<Side, TrumpId[]>;
  private evs: DuelEvent[] = [];

  constructor(
    private rng: Rng = cryptoRng,
    trumps?: Record<Side, TrumpId[]>,
  ) {
    this.trumps = trumps ?? { player: [], dealer: [] };
  }

  private emit(e: DuelEvent) {
    this.evs.push(e);
  }

  private flush() {
    const out = this.evs;
    this.evs = [];
    return out;
  }

  total(side: Side) {
    return this[side].reduce((a, b) => a + cardValue(b), 0);
  }

  /** Total the dealer can see of the player's hand (the first card is hidden from him). */
  visiblePlayerTotal() {
    return this.player.slice(1).reduce((a, b) => a + cardValue(b), 0);
  }

  get over() {
    return this.stood.player && this.stood.dealer;
  }

  /** Value of the top card when the player has seen it with Foresight. */
  get nextCard(): number | null {
    return this.knownTop && this.deck.length ? cardValue(this.deck[0]) : null;
  }

  /** Deals `card` (or the top card) of the deck to `side`. */
  private give(side: Side, card?: number): number | null {
    if (card === undefined && side === 'dealer' && this.jinx && this.deck.length) {
      // Jinx: the dealer's next card is the highest one left
      this.jinx = false;
      card = highest(this.deck);
    }
    let v: number | undefined;
    if (card !== undefined) {
      const i = this.deck.indexOf(card);
      if (i < 0) return null;
      v = this.deck.splice(i, 1)[0];
      if (i === 0) this.knownTop = false;
    } else {
      v = this.deck.shift();
      this.knownTop = false;
    }
    if (v === undefined) return null;
    this[side].push(v);
    this.emit({ t: 'draw', side, value: v });
    return v;
  }

  /** Puts a card back into the deck and reshuffles it. */
  private giveBack(side: Side) {
    const v = this[side].pop()!;
    this.deck.push(v);
    this.deck = shuffle(this.deck, this.rng);
    this.knownTop = false;
    this.emit({ t: 'back', side, value: v });
  }

  private pickTrump(side: Side): TrumpId {
    const pool = TRUMPS.filter((t) => side === 'player' || t.dealer);
    const total = pool.reduce((a, t) => a + dealWeight(t.id), 0);
    let r = (this.rng(1_000_000) / 1_000_000) * total;
    for (const t of pool) {
      r -= dealWeight(t.id);
      if (r < 0) return t.id;
    }
    return pool[0].id;
  }

  /**
   * A new trump, up to five in a hand. One that comes with the player's hand full is discarded at
   * once (a full hand turns up no bonus trump on a hit); the dealer's full hand just gets none.
   */
  private grant(side: Side, chance: number, bonus = false): boolean {
    if (this.sealed) return false;
    const full = this.trumps[side].length >= this.maxTricks;
    if (full && (side === 'dealer' || bonus)) return false;
    if (this.rng(1000) >= chance * 1000) return false;
    const id = this.pickTrump(side);
    if (full) {
      this.emit({ t: 'overflow', side, id });
      return false;
    }
    this.trumps[side].push(id);
    this.emit(bonus ? { t: 'gain', side, id, bonus } : { t: 'gain', side, id });
    return true;
  }

  /** New round: a fresh deck (1–11, once for every deck), two cards each (dealer's first face down), one trump each. */
  start(): DuelEvent[] {
    this.deck = shuffle(
      Array.from({ length: 11 * this.decks }, (_, i) => (i % 11) + 1 + 100 * Math.floor(i / 11)),
      this.rng,
    );
    this.player = [];
    this.dealer = [];
    this.target = this.baseTarget;
    this.guard = false;
    this.fortress = false;
    this.stakes = 1;
    this.winMult = 1;
    this.glimpsed = false;
    this.knownTop = false;
    this.frozen = { player: false, dealer: false };
    this.blinded = false;
    this.barrier = { player: false, dealer: false };
    this.bullseye = false;
    this.exited = false;
    this.locked = false;
    this.mirror = false;
    this.immune = false;
    this.jinx = false;
    this.bustBounty = false;
    this.lastHitBonus = false;
    this.sure = false;
    this.stood = { player: false, dealer: false };
    this.give('player');
    this.give('dealer');
    this.give('player');
    this.give('dealer');
    this.grant('player', 1);
    this.grant('dealer', 1);
    return this.flush();
  }

  /**
   * A hit. The player's hit may turn up a bonus trump instead of the card (BONUS_ON_HIT): the turn
   * stays the player's and the next hit is a sure card. The dealer's hit always draws its card and
   * may bring a trump along with it.
   */
  hit(side: Side): DuelEvent[] {
    if (side === 'player') this.lastHitBonus = false;
    if (this.frozen[side]) return this.stand(side);
    if (side === 'player' && this.deck.length) {
      if (this.sure) this.sure = false;
      else if (this.grant('player', BONUS_ON_HIT, true)) {
        this.lastHitBonus = true;
        this.sure = true;
        return this.flush();
      }
    }
    if (this.give(side) !== null) {
      this.stood = { player: false, dealer: false };
      if (side === 'dealer') this.grant('dealer', TRUMP_ON_HIT, true);
    } else this.stood[side] = true;
    return this.flush();
  }

  /** The player's next hit is a sure card (a bonus trump just came out). */
  get sureCard() {
    return this.sure;
  }

  stand(side: Side): DuelEvent[] {
    this.stood[side] = true;
    this.frozen[side] = false;
    this.emit({ t: 'stand', side });
    return this.flush();
  }

  /** Whether a trump would do anything right now. */
  canUse(side: Side, id: TrumpId): boolean {
    const other: Side = side === 'player' ? 'dealer' : 'player';
    const me = this[side];
    const opp = this[other];
    if (CALLS[id] !== undefined) return this.deck.some((c) => cardValue(c) === CALLS[id]);
    if (LINES[id] !== undefined) return this.target !== LINES[id];
    switch (id) {
      case 'lighten':
      case 'gift':
        return me.length >= 2;
      case 'heist':
        return opp.length >= 2;
      case 'overload':
        return this.deck.length >= 2;
      case 'rewind':
        return me.length >= 2 && opp.length >= 2;
      case 'swapLow':
      case 'swapHigh':
      case 'swapHands':
        return me.length > 0 && opp.length > 0;
      case 'redeal':
        return me.length + opp.length > 0;
      case 'barrier':
        return !this.barrier[side];
      case 'bullseye':
        return side === 'player' && !this.bullseye;
      case 'reinforce':
        return side === 'player';
      case 'safeExit':
        return side === 'player' && !this.over;
      case 'restock':
      case 'windfall':
        return side === 'player';
      case 'count':
      case 'scout':
        return side === 'player' && this.deck.length > 0;
      case 'raise':
        return this.target < 30;
      case 'lower':
        return this.target > 15;
      case 'trade':
        // this card leaves the hand first: another one must stay to give
        return side === 'player' && this.trumps[side].length >= 2 && this.trumps[other].length > 0;
      case 'lock':
        return side === 'player' && !this.locked;
      case 'bustBounty':
        return side === 'player' && !this.bustBounty;
      case 'undo':
        return me.length >= 3;
      case 'mirror':
        return side === 'player' && !this.mirror;
      case 'jinx':
        return side === 'player' && !this.jinx && this.deck.length > 0;
      case 'copycat':
      case 'purge':
        return side === 'player' && this.trumps[other].length > 0;
      case 'mulligan':
        return me.length > 0 && this.deck.length + me.length >= 2;
      case 'wildTarget':
        return true;
      case 'suddenDeath':
        return side === 'player' && !this.over;
      case 'jackpot':
        return side === 'player' && this.winMult < 5;
      case 'immunity':
        return side === 'player' && !this.immune;
      case 'slotMachine':
        return side === 'player' && me.length + opp.length > 0;
      case 'precision':
      case 'feather':
        return this.deck.length > 0;
      case 'twin':
        return this.deck.length >= 2;
      case 'redraw':
        return me.length >= 2 && this.deck.length > 0;
      case 'recall':
        return me.length >= 2;
      case 'glimpse':
        return side === 'player' && !this.glimpsed;
      case 'foresight':
        return side === 'player' && !this.knownTop && this.deck.length > 0;
      case 'reshuffle':
        return this.deck.length > 1;
      case 'burn':
        return opp.length >= 2;
      case 'switch':
        return me.length >= 2 && opp.length >= 2;
      case 'force':
        return this.deck.length > 0;
      case 'freeze':
        return !this.frozen[other];
      case 'shatter':
      case 'pickpocket':
        return this.trumps[other].length > 0;
      case 'blindfold':
        return side === 'player' && !this.blinded;
      case 'guard':
        return side === 'player' && !this.guard && !this.fortress;
      case 'fortress':
        return side === 'player' && !this.fortress;
      case 'stakes':
        return side === 'player' && this.stakes === 1;
      case 'bounty':
        return side === 'player' && this.winMult === 1;
      default:
        return false;
    }
  }

  useTrump(side: Side, id: TrumpId): DuelEvent[] {
    const hand = this.trumps[side];
    const i = hand.indexOf(id);
    if (i < 0 || !this.canUse(side, id)) return [];
    hand.splice(i, 1);
    this.emit({ t: 'trump', side, id, ok: true });
    const other: Side = side === 'player' ? 'dealer' : 'player';
    const attack = isAttackTrump(id);
    if (side === 'dealer' && this.immune && attack) {
      // Immunity: the dealer's attacks do nothing this round
      this.emit({ t: 'blocked', side: 'player', id, by: 'immunity' });
      return this.flush();
    }
    if (this.barrier[other] && attack) {
      // the opponent's Barrier takes the hit: the trump is spent for nothing
      this.barrier[other] = false;
      this.emit({ t: 'blocked', side: other, id, by: 'barrier' });
      return this.flush();
    }
    if (side === 'dealer' && this.mirror && attack) {
      // Mirror: the attack turns back, played as the player's on the dealer
      this.mirror = false;
      this.emit({ t: 'reflect', id });
      if (this.canUse('player', id)) this.effect('player', id);
      return this.flush();
    }
    if (side === 'dealer' && this.locked && TRICK_THEFT.includes(id)) {
      this.emit({ t: 'blocked', side: 'player', id, by: 'lock' });
      return this.flush();
    }
    this.effect(side, id);
    return this.flush();
  }

  /** Lucky Roulette: whether Trick Card `id` would work right now, whichever side it falls to. */
  rouletteCan(id: TrumpId): boolean {
    if (!ROULETTE_TRICKS.includes(id)) return false;
    if (id === 'restock' || id === 'reinforce') return !this.sealed;
    return this.canUse('player', id) && this.canUse('dealer', id);
  }

  /** Lucky Roulette: the table plays Trick Card `id` for `side`. No card is spent and nothing blocks it. */
  tableTrick(side: Side, id: TrumpId): DuelEvent[] {
    this.effect(side, id);
    return this.flush();
  }

  /** What a Trick Card does, played by `side`. */
  private effect(side: Side, id: TrumpId) {
    const other: Side = side === 'player' ? 'dealer' : 'player';
    const drew = () => (this.stood = { player: false, dealer: false });
    if (CALLS[id] !== undefined) {
      const c = this.deck.find((x) => cardValue(x) === CALLS[id]);
      if (c !== undefined) this.give(side, c);
      drew();
      return;
    }
    if (LINES[id] !== undefined) {
      this.target = LINES[id]!;
      this.emit({ t: 'target', n: this.target });
      return;
    }
    switch (id) {
      case 'precision': {
        const room = this.target - this.total(side);
        const fit = this.deck.filter((c) => cardValue(c) <= room);
        this.give(side, fit.length ? highest(fit) : lowest(this.deck));
        drew();
        break;
      }
      case 'feather':
        this.give(side, lowest(this.deck));
        drew();
        break;
      case 'twin':
        this.give(side);
        this.give(side);
        drew();
        break;
      case 'redraw': {
        // draw first, then return the old card, so the new one is always different
        const old = this[side].length - 1;
        this.give(side);
        const [v] = this[side].splice(old, 1);
        this.deck.push(v);
        this.deck = shuffle(this.deck, this.rng);
        this.knownTop = false;
        this.emit({ t: 'back', side, value: v });
        drew();
        break;
      }
      case 'recall':
        this.giveBack(side);
        drew();
        break;
      case 'glimpse':
        this.glimpsed = true;
        this.emit({ t: 'reveal' });
        break;
      case 'foresight':
        this.knownTop = true;
        this.emit({ t: 'foresee', value: cardValue(this.deck[0]) });
        break;
      case 'reshuffle':
        this.deck = shuffle(this.deck, this.rng);
        this.knownTop = false;
        this.emit({ t: 'shuffle' });
        break;
      case 'burn':
        this.giveBack(other);
        drew();
        break;
      case 'switch': {
        const a = this[side].pop()!;
        const b = this[other].pop()!;
        this[side].push(b);
        this[other].push(a);
        this.emit({ t: 'switch', a, b });
        drew();
        break;
      }
      case 'force':
        this.give(other);
        drew();
        break;
      case 'freeze':
        this.frozen[other] = true;
        this.emit({ t: 'freeze', side: other });
        break;
      case 'shatter': {
        const list = this.trumps[other];
        const [lost] = list.splice(this.rng(list.length), 1);
        this.emit({ t: 'lose', side: other, id: lost, by: 'shatter' });
        break;
      }
      case 'pickpocket': {
        const list = this.trumps[other];
        const [got] = list.splice(this.rng(list.length), 1);
        this.emit({ t: 'lose', side: other, id: got, by: 'pickpocket' });
        if (this.trumps[side].length < this.maxTricks) {
          this.trumps[side].push(got);
          this.emit({ t: 'gain', side, id: got });
        } else this.emit({ t: 'overflow', side, id: got });
        break;
      }
      case 'blindfold':
        this.blinded = true;
        break;
      case 'guard':
        this.guard = true;
        break;
      case 'fortress':
        this.fortress = true;
        break;
      case 'stakes':
        this.stakes = 2;
        break;
      case 'bounty':
        this.winMult = 2;
        break;
      case 'lighten': {
        // the highest card goes back to the deck
        const h = this[side];
        const [v] = h.splice(h.indexOf(highest(h)), 1);
        this.deck.push(v);
        this.deck = shuffle(this.deck, this.rng);
        this.knownTop = false;
        this.emit({ t: 'back', side, value: v });
        drew();
        break;
      }
      case 'heist': {
        const v = this[other].pop()!;
        this[side].push(v);
        this.emit({ t: 'move', from: other, to: side, value: v });
        drew();
        break;
      }
      case 'gift': {
        const v = this[side].pop()!;
        this[other].push(v);
        this.emit({ t: 'move', from: side, to: other, value: v });
        drew();
        break;
      }
      case 'overload':
        this.give(other);
        this.give(other);
        drew();
        break;
      case 'rewind':
        this.giveBack(side);
        this.giveBack(other);
        drew();
        break;
      case 'swapLow':
      case 'swapHigh': {
        // the lowest (highest) card of each hand takes the other's place
        const high = id === 'swapHigh';
        const mine = this[side];
        const theirs = this[other];
        const i = mine.indexOf(high ? highest(mine) : lowest(mine));
        const j = theirs.indexOf(high ? highest(theirs) : lowest(theirs));
        const a = mine[i];
        const b = theirs[j];
        mine[i] = b;
        theirs[j] = a;
        // the dealer's face-down card changed hands: the player knows the card in its place now
        if ((side === 'dealer' ? i : j) === 0) this.glimpsed = true;
        this.emit({ t: 'swap', side, kind: high ? 'high' : 'low', a, b });
        drew();
        break;
      }
      case 'swapHands': {
        const p = this.player;
        this.player = this.dealer;
        this.dealer = p;
        // the player has seen every card of both hands now
        this.glimpsed = true;
        this.emit({ t: 'swap', side, kind: 'hands' });
        drew();
        break;
      }
      case 'redeal': {
        // every card back, then the same number each again, one at a time, the trump's owner first
        const left: Record<Side, number> = { player: this.player.length, dealer: this.dealer.length };
        this.deck = shuffle([...this.deck, ...this.player, ...this.dealer], this.rng);
        this.player = [];
        this.dealer = [];
        this.knownTop = false;
        this.glimpsed = false;
        this.emit({ t: 'redeal', side });
        let turn: Side = side;
        while (left.player + left.dealer > 0) {
          if (left[turn] > 0) {
            this.give(turn);
            left[turn]--;
          }
          turn = turn === 'player' ? 'dealer' : 'player';
        }
        drew();
        break;
      }
      case 'barrier':
        this.barrier[side] = true;
        break;
      case 'bullseye':
        this.bullseye = true;
        break;
      case 'reinforce':
        this.grant(side, 1);
        this.grant(side, 1);
        break;
      case 'safeExit':
        // the round ends here: no more turns for either side
        this.exited = true;
        this.stood = { player: true, dealer: true };
        this.emit({ t: 'exit', side });
        break;
      case 'restock':
        this.grant(side, 1);
        break;
      case 'windfall':
        this.grant(side, 1);
        this.grant(side, 1);
        this.grant(side, 1);
        break;
      case 'count': {
        // the cards the player can't see: the deck, and the dealer's face-down card unless glimpsed
        const unseen = [...this.deck, ...(this.glimpsed || !this.dealer.length ? [] : [this.dealer[0]])];
        const room = this.target - this.total(side);
        this.emit({ t: 'count', safe: unseen.filter((c) => cardValue(c) <= room).length, of: unseen.length });
        break;
      }
      case 'scout':
        this.knownTop = true;
        this.emit({ t: 'scout', values: this.deck.slice(0, 3).map(cardValue) });
        break;
      case 'raise':
      case 'lower':
        this.target += id === 'raise' ? 1 : -1;
        this.emit({ t: 'target', n: this.target });
        break;
      case 'wildTarget': {
        let n = this.target;
        while (n === this.target) n = 17 + this.rng(9);
        this.target = n;
        this.emit({ t: 'target', n });
        break;
      }
      case 'trade': {
        const mine = this.trumps[side];
        const theirs = this.trumps[other];
        const i = this.rng(mine.length);
        const j = this.rng(theirs.length);
        const gave = mine[i];
        const got = theirs[j];
        mine[i] = got;
        theirs[j] = gave;
        this.emit({ t: 'trade', side, gave, got });
        break;
      }
      case 'copycat': {
        const list = this.trumps[other];
        const copy = list[this.rng(list.length)];
        if (this.trumps[side].length < this.maxTricks) {
          this.trumps[side].push(copy);
          this.emit({ t: 'gain', side, id: copy });
        } else this.emit({ t: 'overflow', side, id: copy });
        break;
      }
      case 'purge': {
        const n = this.trumps[other].length;
        this.trumps[other] = [];
        this.emit({ t: 'purge', n });
        break;
      }
      case 'lock':
        this.locked = true;
        break;
      case 'mirror':
        this.mirror = true;
        break;
      case 'immunity':
        this.immune = true;
        break;
      case 'jinx':
        this.jinx = true;
        break;
      case 'bustBounty':
        this.bustBounty = true;
        break;
      case 'jackpot':
        this.winMult = 5;
        break;
      case 'undo':
        this.giveBack(side);
        this.giveBack(side);
        drew();
        break;
      case 'mulligan':
        // the whole hand back into the deck, then two new cards
        while (this[side].length) this.giveBack(side);
        this.give(side);
        this.give(side);
        drew();
        break;
      case 'suddenDeath':
        this.stood = { player: true, dealer: true };
        this.emit({ t: 'sudden' });
        break;
      case 'slotMachine': {
        // every card back into the deck; the reels deal new hands of the same size
        const n: Record<Side, number> = { player: this.player.length, dealer: this.dealer.length };
        this.deck = shuffle([...this.deck, ...this.player, ...this.dealer], this.rng);
        this.player = [];
        this.dealer = [];
        this.knownTop = false;
        this.glimpsed = false;
        const mark = this.evs.length;
        for (let i = 0; i < n.player; i++) this.give('player');
        for (let i = 0; i < n.dealer; i++) this.give('dealer');
        // the reels show what the draws (Jinx included) are about to deal, so they come first
        this.evs.splice(mark, 0, { t: 'slots', side, player: [...this.player], dealer: [...this.dealer] });
        drew();
        break;
      }
    }
  }

  /** 1 player wins, -1 dealer wins. Closest to the target wins; over the target busts; ties go to the player. */
  outcome(): 1 | -1 {
    const p = this.total('player');
    const d = this.total('dealer');
    const pb = p > this.target;
    const db = d > this.target;
    const tie = this.tiesToDealer ? -1 : 1;
    if (pb && db) return p < d ? 1 : p > d ? -1 : tie;
    if (pb) return -1;
    if (db) return 1;
    return p > d ? 1 : p < d ? -1 : tie;
  }

  /** What a win pays (to 1): 1, 2 with Bounty, plus BULLSEYE_EXTRA when Bullseye lands exactly on the target. */
  get winPays() {
    return (
      this.winMult +
      (this.bullseye && this.total('player') === this.target ? BULLSEYE_EXTRA : 0) +
      (this.bustBounty && this.total('dealer') > this.target ? 1 : 0)
    );
  }

  /** Amount returned on a stake (stake already includes the Stakes Up raise). */
  payout(stake: number): number {
    if (this.exited) return stake / 2;
    const o = this.outcome();
    if (o > 0) return stake * (1 + this.winPays);
    if (this.fortress) return stake;
    return this.guard ? stake / 2 : 0;
  }

  // ---------------------------------------------------------------- dealer AI

  /** Probability that one more unknown card keeps `side` at or under the target (dealer's view). */
  private safeOdds(total: number): number {
    // cards unknown to the dealer: the deck plus the player's hidden first card
    const unknown = [...this.deck, ...(this.player.length ? [this.player[0]] : [])];
    if (!unknown.length) return 0;
    return unknown.filter((c) => total + cardValue(c) <= this.target).length / unknown.length;
  }

  /** Picks the dealer's trump for this turn (or null). */
  private dealerTrump(): TrumpId | null {
    if (this.blinded) return null;
    const d = this.total('dealer');
    const pv = this.visiblePlayerTotal();
    const est = pv + 6;
    const T = this.target;
    const has = (id: TrumpId) => this.trumps.dealer.includes(id) && this.canUse('dealer', id);
    if (d > T) {
      // Recall (the last card) or Lighten (the highest), the one that brings him back under
      const last = cardValue(this.dealer[this.dealer.length - 1]);
      if (has('recall') && d - last <= T) return 'recall';
      if (has('lighten') && d - cardValue(highest(this.dealer)) <= T) return 'lighten';
      if (has('recall')) return 'recall';
    }
    // the target cards he holds, lowest line first
    const lines = TRUMPS.map((x) => x.id)
      .filter((id) => LINES[id] !== undefined && LINES[id] !== T && has(id))
      .sort((a, b) => LINES[a]! - LINES[b]!);
    // over the target: the lowest line that covers his total
    const save = d > T ? lines.find((id) => LINES[id]! >= d) : undefined;
    if (save) return save;
    if (this.trumps.player.length >= 3 && has('shatter')) return 'shatter';
    // a made hand: pull the target down onto it (at most 3 above it) when the player looks higher
    const pull = lines.find((id) => LINES[id]! < T && d <= LINES[id]! && LINES[id]! - d <= 3 && est > LINES[id]!);
    if (pull) return pull;
    if (est >= T - 3 && est <= T && has('force')) return 'force';
    if (this.player.length >= 2 && cardValue(this.player[this.player.length - 1]) >= 6 && est >= T - 2 && has('burn')) return 'burn';
    if (est <= T - 7 && has('freeze')) return 'freeze';
    // Heist: the player's last card when it fits his own hand nicely
    const pl = cardValue(this.player[this.player.length - 1] ?? 0);
    if (this.player.length >= 2 && d + pl <= T && d + pl >= T - 3 && has('heist')) return 'heist';
    if (d <= T - 4 && has('precision')) return 'precision';
    for (const c of ['call5', 'call4'] as const) {
      const n = CALLS[c]!;
      if (d + n <= T && d + n >= T - 3 && has(c)) return c;
    }
    // a Barrier against the player's attacks when the player holds a few trumps
    if (this.trumps.player.length >= 2 && has('barrier')) return 'barrier';
    return null;
  }

  /** The dealer's turn: maybe one trump, then hit or stand. */
  dealerTurn(): DuelEvent[] {
    const out: DuelEvent[] = [];
    if (this.frozen.dealer) {
      out.push(...this.stand('dealer'));
      return out;
    }
    const trump = this.dealerTrump();
    if (trump && this.rng(1000) < this.aggression * 1000) out.push(...this.useTrump('dealer', trump));
    const now = this.total('dealer');
    const estPlayer = this.visiblePlayerTotal() + 6;
    const odds = this.safeOdds(now);
    const behind = now < Math.min(this.target, estPlayer);
    const hit = this.deck.length > 0 && now < this.target && (now <= this.target - 6 || (behind && odds >= 0.45) || odds >= 0.75);
    out.push(...(hit ? this.hit('dealer') : this.stand('dealer')));
    return out;
  }

  /** Hint for the player: hit when the odds of staying safe are good (exact when the next card is known). */
  advice(): 'hit' | 'stand' {
    const p = this.total('player');
    if (p >= this.target || !this.deck.length || this.frozen.player) return 'stand';
    const next = this.nextCard;
    if (next !== null) return p + next <= this.target ? 'hit' : 'stand';
    const unknown = [...this.deck, ...(this.glimpsed ? [] : [this.dealer[0]])];
    const safe = unknown.filter((c) => p + cardValue(c) <= this.target).length / unknown.length;
    return safe >= 0.5 ? 'hit' : 'stand';
  }
}
