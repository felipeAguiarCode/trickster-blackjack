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
 * 24, 25, 27 or 29.
 *
 * There are 150 Trick Cards: the first 70, and a third wave of ten per category (player only), each
 * at a rarity that fits its strength (commons nudge, legendaries turn a round).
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
  | 'slotMachine'
  // the third wave: ten more in every category, each at a rarity that fits its strength
  | 'chill'
  | 'weigh'
  | 'snipe'
  | 'trip'
  | 'anchor'
  | 'stun'
  | 'swipe'
  | 'sap'
  | 'hex'
  | 'checkmate'
  | 'brace'
  | 'grip'
  | 'padding'
  | 'veil'
  | 'sentinel'
  | 'thorns'
  | 'ward'
  | 'sanctum'
  | 'aegis'
  | 'bastion'
  | 'plusOne'
  | 'flip'
  | 'bump'
  | 'dip'
  | 'midCard'
  | 'exchange'
  | 'bestOfTwo'
  | 'sculpt'
  | 'alchemy'
  | 'rewrite'
  | 'sweetener'
  | 'safetyNet'
  | 'insurance'
  | 'natural'
  | 'closeCall'
  | 'underdog'
  | 'highRoller'
  | 'luckySeven'
  | 'goldRush'
  | 'motherlode'
  | 'tell'
  | 'intent'
  | 'tally'
  | 'sniff'
  | 'xray'
  | 'forecast'
  | 'deepScout'
  | 'insight'
  | 'clairvoyance'
  | 'omniscience'
  | 'cardCap'
  | 'shortDeck'
  | 'raiseTwo'
  | 'dropTwo'
  | 'aceHigh'
  | 'softLine'
  | 'ceasefire'
  | 'line25'
  | 'lowWins'
  | 'tailor'
  | 'recycle'
  | 'barter'
  | 'cache'
  | 'reroll'
  | 'salvage'
  | 'forge'
  | 'duplicate'
  | 'treasure'
  | 'vault'
  | 'mastermind'
  | 'shave'
  | 'shed'
  | 'thaw'
  | 'trim'
  | 'softLanding'
  | 'cushion'
  | 'rescue'
  | 'savingThrow'
  | 'rollback'
  | 'lifeline';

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
  // the third wave (player only), ten per category
  // attack
  { id: 'chill', rarity: 'common', category: 'attack' },
  { id: 'weigh', rarity: 'common', category: 'attack' },
  { id: 'snipe', rarity: 'common', category: 'attack' },
  { id: 'trip', rarity: 'uncommon', category: 'attack' },
  { id: 'anchor', rarity: 'uncommon', category: 'attack' },
  { id: 'stun', rarity: 'uncommon', category: 'attack' },
  { id: 'swipe', rarity: 'uncommon', category: 'attack' },
  { id: 'sap', rarity: 'rare', category: 'attack' },
  { id: 'hex', rarity: 'epic', category: 'attack' },
  { id: 'checkmate', rarity: 'legendary', category: 'attack' },
  // defense
  { id: 'brace', rarity: 'common', category: 'defense' },
  { id: 'grip', rarity: 'common', category: 'defense' },
  { id: 'padding', rarity: 'common', category: 'defense' },
  { id: 'veil', rarity: 'common', category: 'defense' },
  { id: 'sentinel', rarity: 'uncommon', category: 'defense' },
  { id: 'thorns', rarity: 'uncommon', category: 'defense' },
  { id: 'ward', rarity: 'rare', category: 'defense' },
  { id: 'sanctum', rarity: 'rare', category: 'defense' },
  { id: 'aegis', rarity: 'epic', category: 'defense' },
  { id: 'bastion', rarity: 'legendary', category: 'defense' },
  // manipulation
  { id: 'plusOne', rarity: 'common', category: 'manipulation' },
  { id: 'flip', rarity: 'common', category: 'manipulation' },
  { id: 'bump', rarity: 'common', category: 'manipulation' },
  { id: 'dip', rarity: 'common', category: 'manipulation' },
  { id: 'midCard', rarity: 'common', category: 'manipulation' },
  { id: 'exchange', rarity: 'uncommon', category: 'manipulation' },
  { id: 'bestOfTwo', rarity: 'uncommon', category: 'manipulation' },
  { id: 'sculpt', rarity: 'rare', category: 'manipulation' },
  { id: 'alchemy', rarity: 'epic', category: 'manipulation' },
  { id: 'rewrite', rarity: 'legendary', category: 'manipulation' },
  // betting
  { id: 'sweetener', rarity: 'common', category: 'betting' },
  { id: 'safetyNet', rarity: 'common', category: 'betting' },
  { id: 'insurance', rarity: 'common', category: 'betting' },
  { id: 'natural', rarity: 'uncommon', category: 'betting' },
  { id: 'closeCall', rarity: 'uncommon', category: 'betting' },
  { id: 'underdog', rarity: 'uncommon', category: 'betting' },
  { id: 'highRoller', rarity: 'rare', category: 'betting' },
  { id: 'luckySeven', rarity: 'rare', category: 'betting' },
  { id: 'goldRush', rarity: 'epic', category: 'betting' },
  { id: 'motherlode', rarity: 'legendary', category: 'betting' },
  // intelligence
  { id: 'tell', rarity: 'common', category: 'intelligence' },
  { id: 'intent', rarity: 'common', category: 'intelligence' },
  { id: 'tally', rarity: 'common', category: 'intelligence' },
  { id: 'sniff', rarity: 'uncommon', category: 'intelligence' },
  { id: 'xray', rarity: 'uncommon', category: 'intelligence' },
  { id: 'forecast', rarity: 'uncommon', category: 'intelligence' },
  { id: 'deepScout', rarity: 'rare', category: 'intelligence' },
  { id: 'insight', rarity: 'rare', category: 'intelligence' },
  { id: 'clairvoyance', rarity: 'epic', category: 'intelligence' },
  { id: 'omniscience', rarity: 'legendary', category: 'intelligence' },
  // ruleBreaker
  { id: 'cardCap', rarity: 'common', category: 'ruleBreaker' },
  { id: 'shortDeck', rarity: 'common', category: 'ruleBreaker' },
  { id: 'raiseTwo', rarity: 'uncommon', category: 'ruleBreaker' },
  { id: 'dropTwo', rarity: 'uncommon', category: 'ruleBreaker' },
  { id: 'aceHigh', rarity: 'uncommon', category: 'ruleBreaker' },
  { id: 'softLine', rarity: 'rare', category: 'ruleBreaker' },
  { id: 'ceasefire', rarity: 'rare', category: 'ruleBreaker' },
  { id: 'line25', rarity: 'rare', category: 'ruleBreaker' },
  { id: 'lowWins', rarity: 'epic', category: 'ruleBreaker' },
  { id: 'tailor', rarity: 'legendary', category: 'ruleBreaker' },
  // utility
  { id: 'recycle', rarity: 'common', category: 'utility' },
  { id: 'barter', rarity: 'common', category: 'utility' },
  { id: 'cache', rarity: 'uncommon', category: 'utility' },
  { id: 'reroll', rarity: 'uncommon', category: 'utility' },
  { id: 'salvage', rarity: 'uncommon', category: 'utility' },
  { id: 'forge', rarity: 'uncommon', category: 'utility' },
  { id: 'duplicate', rarity: 'rare', category: 'utility' },
  { id: 'treasure', rarity: 'rare', category: 'utility' },
  { id: 'vault', rarity: 'epic', category: 'utility' },
  { id: 'mastermind', rarity: 'legendary', category: 'utility' },
  // recovery
  { id: 'shave', rarity: 'common', category: 'recovery' },
  { id: 'shed', rarity: 'common', category: 'recovery' },
  { id: 'thaw', rarity: 'common', category: 'recovery' },
  { id: 'trim', rarity: 'uncommon', category: 'recovery' },
  { id: 'softLanding', rarity: 'uncommon', category: 'recovery' },
  { id: 'cushion', rarity: 'uncommon', category: 'recovery' },
  { id: 'rescue', rarity: 'rare', category: 'recovery' },
  { id: 'savingThrow', rarity: 'rare', category: 'recovery' },
  { id: 'rollback', rarity: 'epic', category: 'recovery' },
  { id: 'lifeline', rarity: 'legendary', category: 'recovery' },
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
  'chill',
  'weigh',
  'snipe',
  'trip',
  'anchor',
  'stun',
  'swipe',
  'sap',
  'hex',
  'checkmate',
];
/** Trick Cards that take the opponent's Trick Cards: a Lock stops them. */
const TRICK_THEFT: TrumpId[] = ['shatter', 'pickpocket', 'trade', 'purge', 'sap', 'checkmate'];
/**
 * The Trick Cards that work the same whichever side plays them. With an open hand (a boss's Pure
 * Deck) the dealer is dealt these too and may play them, judged by trying each on a copy of the table.
 */
export const OPEN_TRUMPS: TrumpId[] = [
  ...(['call1', 'call2', 'call3', 'call4', 'call5', 'call6', 'call7', 'call8', 'precision', 'feather', 'twin', 'redraw', 'recall', 'reshuffle'] as TrumpId[]),
  ...(['line17', 'line18', 'line19', 'line20', 'reset21', 'line22', 'line23', 'line24', 'line25', 'line27', 'line29', 'raise', 'lower', 'wildTarget'] as TrumpId[]),
  ...(['burn', 'switch', 'force', 'freeze', 'shatter', 'pickpocket', 'lighten', 'heist', 'gift', 'overload', 'rewind', 'swapLow', 'swapHigh', 'swapHands', 'redeal'] as TrumpId[]),
  ...(['barrier', 'reinforce', 'restock', 'windfall', 'copycat', 'purge', 'undo', 'mulligan', 'suddenDeath', 'slotMachine'] as TrumpId[]),
  ...(['weigh', 'anchor', 'snipe', 'swipe', 'sap', 'checkmate', 'plusOne', 'flip', 'bump', 'dip', 'midCard', 'exchange', 'bestOfTwo', 'sculpt', 'alchemy', 'rewrite'] as TrumpId[]),
  ...(['cardCap', 'shortDeck', 'raiseTwo', 'dropTwo', 'softLine', 'ceasefire', 'lowWins', 'tailor'] as TrumpId[]),
  ...(['recycle', 'barter', 'cache', 'reroll', 'salvage', 'forge', 'duplicate', 'treasure', 'vault', 'mastermind'] as TrumpId[]),
  ...(['shave', 'shed', 'trim', 'softLanding', 'rescue', 'savingThrow', 'rollback'] as TrumpId[]),
];
/**
 * A rival's bets (a run's rival, whose hand is open): Guard halves what your win pays, Stakes plays
 * the round for double (both ways), Bounty makes your loss cost the bet once more.
 */
export const RIVAL_BETS: TrumpId[] = ['guard', 'stakes', 'bounty'];
/** Every Trick Card a rival can play: his own, the open ones and his bets. */
export const RIVAL_CARDS: TrumpId[] = TRUMPS.filter((t) => t.dealer || OPEN_TRUMPS.includes(t.id) || RIVAL_BETS.includes(t.id)).map((t) => t.id);
/** Grip: the dealer's Trick Cards that send back or take the player's cards. */
const GRIP_BLOCKS: TrumpId[] = ['burn', 'heist', 'switch', 'rewind', 'swapLow', 'swapHigh', 'swapHands'];
/** Every Trick Card of the given rarities. */
const ofRarity = (...rs: Rarity[]) => TRUMPS.filter((t) => rs.includes(t.rarity)).map((t) => t.id);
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
  line25: 25,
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
  | { t: 'blocked'; side: Side; id: TrumpId; by?: 'barrier' | 'immunity' | 'lock'; with?: TrumpId }
  /** Count: how many of the cards the player can't see would keep the hand at or under the target. */
  | { t: 'count'; safe: number; of: number }
  /** Scout: the next three cards of the deck, top first. */
  | { t: 'scout'; values: number[] }
  /** Trade: one Trick Card of each side changed hands. */
  | { t: 'trade'; side: Side; gave: TrumpId; got: TrumpId }
  /** Mirror: the dealer's attack `id` was turned back on the dealer. */
  | { t: 'reflect'; id: TrumpId }
  /** Purge: the dealer lost all its `n` Trick Cards. */
  | { t: 'purge'; n: number; side?: Side }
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
  /** A Trick Card leaves a hand: discarded or stolen by the opponent, or spent by its owner (`self`). */
  | { t: 'lose'; side: Side; id: TrumpId; by: 'shatter' | 'pickpocket' | 'self' }
  | { t: 'foresee'; value: number }
  | { t: 'shuffle' }
  | { t: 'freeze'; side: Side }
  | { t: 'reveal' }
  /** Safe Exit: the player leaves the round; half of every stake comes back. */
  | { t: 'exit'; side: Side }
  | { t: 'stand'; side: Side }
  /** Plus One, Shave, Dead Weight…: what now counts on top of a side's cards (`n`). */
  | { t: 'mod'; side: Side; n: number }
  /** Tell: the dealer's face-down card is high (7+) or low. */
  | { t: 'tell'; high: boolean }
  /** Read: the dealer is about to hit, or to stand. */
  | { t: 'intent'; hit: boolean }
  /** Tally: `n` of the `of` cards left are 6 or more. */
  | { t: 'tally'; n: number; of: number }
  /** Sniff, Clairvoyance, Omniscience: the dealer's Trick Cards. */
  | { t: 'sniff'; ids: TrumpId[] }
  /** Forecast: the next two cards add up to `sum`. */
  | { t: 'forecast'; sum: number }
  /** Thaw: the player's freeze is lifted. */
  | { t: 'thaw' }
  /** Short Deck: a card of this number is out of the deck for the round. */
  | { t: 'cut'; value: number };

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
  /** The player knows the top card of the deck (Foresight); always, while `seer` (Insight, Omniscience). */
  private known = false;
  get knownTop() {
    return this.known || this.seer;
  }
  set knownTop(v: boolean) {
    this.known = v;
  }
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
  /** Pure Deck (a run's boss): the only Trick Cards dealt, to both sides (null: any). */
  pool: TrumpId[] | null = null;
  /** The dealer may be dealt and play the open cards (OPEN_TRUMPS), not only his own. */
  openHand = false;

  // ---- a run's rival (progression.ts): what he is dealt and how sharply he plays
  /** The only Trick Cards the dealer is dealt (null: his usual ones). */
  dealerPool: TrumpId[] | null = null;
  /** The only Trick Cards the player is dealt (a run's table: up to its rarest; null: any). */
  playerPool: TrumpId[] | null = null;
  /** The cards his specialty leans to, dealt `focusWeight` times as often. */
  dealerFocus: TrumpId[] = [];
  focusWeight = 1;
  /** Chance (0–1) that he reads the next card of the deck before deciding to hit. */
  peek = 0;
  /** The most Trick Cards he plays in one turn. */
  combo = 1;
  /** How much better a card must make his table before he plays an open one. */
  judgement = 0.6;
  /** Extra Trick Cards he is dealt at the start of every round (a boss, by the Stake). */
  startTricks = 0;
  /** The chance a player's hit turns up a bonus Trick Card. */
  bonusChance = BONUS_ON_HIT;
  /** This round's deal skips the player's Trick Card: he starts the table with the one he picked (once). */
  skipPlayerGrant = false;
  /**
   * Fresh hands: every round starts with one new Trick Card each; the ones not played are discarded
   * when the round is over (a Sealed Deck keeps them, since no new ones come).
   */
  freshHands = false;
  /** A rival's bets this round: Guard, Stakes (the round's multiplier), Bounty. */
  rivalGuard = false;
  roundStakes = 1;
  rivalBounty = false;

  // ---- what the third wave of Trick Cards sets, for the round
  /** Plus One, Shave, Trim (yours), Dead Weight, Anchor (the dealer's): added to a side's total. */
  mod: Record<Side, number> = { player: 0, dealer: 0 };
  /** Ace High: the player's 1 counts 11 while that keeps him at or under the target. */
  aceHigh = false;
  /** Chill: no Trick Card on the dealer's next turn. Trip Wire: his next hit takes two cards. Stun: he stands on his next turn at 15+. */
  chill = false;
  trip = false;
  stun = false;
  /** Hex: the dealer's next cards (this many) are the highest left. */
  hex = 0;
  /** Brace: no freezing the player. Grip: the player's cards can't be sent back or taken. Padding: the next card forced on him is the lowest. */
  brace = false;
  grip = false;
  padding = false;
  /** Veil: the dealer plays without reading the player's cards. */
  veil = false;
  /** Sentinel: the dealer's next Trick Card does nothing. Bastion: none does. Thorns: his next attack is blocked and he takes a card. */
  sentinel = false;
  bastion = false;
  thorns = false;
  /** Ward / Aegis: how many more of the dealer's attacks are blocked, and the card that blocks them. */
  ward = 0;
  wardBy: TrumpId = 'ward';
  /** Betting: Sweetener, Safety Net, Insurance, Natural, Photo Finish, Underdog, Lucky Seven, Gold Rush, Mother Lode, High Roller. */
  sweet = false;
  safetyNet = false;
  insured = false;
  natural = false;
  closeCall = false;
  underdog = false;
  lucky7 = false;
  gold = false;
  goldDraws = 0;
  mother = false;
  roller = false;
  /** Insight, Omniscience: the next card of the deck stays known all round. */
  seer = false;
  /** Card Cap: the most cards a hand may hold this round (0: no cap). */
  cardCap = 0;
  /** Soft Line: one over the target counts as the target. Low Wins: under the target, the lower total wins. Ceasefire: no more Trick Cards. */
  softLine = false;
  lowWins = false;
  ceasefire = false;
  /** Cushion, Lifeline: a bust of the player's softened. */
  cushion = false;
  lifeline = false;
  /** The Trick Cards each side played this round, in order (Salvage). */
  played: Record<Side, TrumpId[]> = { player: [], dealer: [] };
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

  /** The numbers of a hand's cards, added up. */
  private raw(side: Side) {
    return this[side].reduce((a, b) => a + cardValue(b), 0);
  }

  /** What counts on top of the cards: Plus One, Shave, Dead Weight… and Ace High's ten. */
  bonus(side: Side) {
    let n = this.mod[side];
    if (side === 'player' && this.aceHigh && this.player.some((c) => cardValue(c) === 1) && this.raw('player') + n + 10 <= this.target) n += 10;
    return n;
  }

  total(side: Side) {
    return this.raw(side) + this.bonus(side);
  }

  /** The total that counts when the round is scored (Soft Line, Cushion and Lifeline may soften a bust). */
  final(side: Side) {
    let n = this.total(side);
    const T = this.target;
    if (this.softLine && n === T + 1) n = T;
    if (side === 'player' && n > T) {
      if (this.lifeline) n = T - 1;
      else if (this.cushion && n <= T + 2) n = T - 2;
    }
    return n;
  }

  /** Whether `side` may draw another card (the deck, and Card Cap). */
  canHit(side: Side) {
    return this.deck.length > 0 && !(this.cardCap && this[side].length >= this.cardCap);
  }

  /** Total the dealer can see of the player's hand (the first card is hidden from him). */
  visiblePlayerTotal() {
    return this.player.slice(1).reduce((a, b) => a + cardValue(b), 0) + this.mod.player;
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
    if (card === undefined && side === 'dealer' && (this.jinx || this.hex > 0) && this.deck.length) {
      // Jinx, Hex: the dealer's next card is the highest one left
      if (this.jinx) this.jinx = false;
      else this.hex--;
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
    if (side === 'player' && this.gold) this.goldDraws++;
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

  /** A Trick Card for `side`, at the deal weights; Pure Deck keeps to its pool (null when none fits). */
  private pickTrump(side: Side): TrumpId | null {
    const dp = side === 'dealer' ? this.dealerPool : this.playerPool;
    const pool = TRUMPS.filter(
      (t) =>
        (dp ? dp.includes(t.id) : side === 'player' || t.dealer || (this.openHand && OPEN_TRUMPS.includes(t.id))) && (!this.pool || this.pool.includes(t.id)),
    );
    if (!pool.length) return null;
    // a run's rival leans to his specialty's cards
    const weight = (id: TrumpId) => dealWeight(id) * (side === 'dealer' && this.dealerFocus.includes(id) ? this.focusWeight : 1);
    const total = pool.reduce((a, t) => a + weight(t.id), 0);
    let r = (this.rng(1_000_000) / 1_000_000) * total;
    for (const t of pool) {
      r -= weight(t.id);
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
    if (!id) return false;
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
    this.mod = { player: 0, dealer: 0 };
    this.aceHigh = this.chill = this.trip = this.stun = false;
    this.hex = 0;
    this.brace = this.grip = this.padding = this.veil = false;
    this.sentinel = this.bastion = this.thorns = false;
    this.ward = 0;
    this.sweet = this.safetyNet = this.insured = this.natural = this.closeCall = this.underdog = false;
    this.lucky7 = this.gold = this.mother = this.roller = false;
    this.goldDraws = 0;
    this.seer = false;
    this.known = false;
    this.cardCap = 0;
    this.softLine = this.lowWins = this.ceasefire = false;
    this.cushion = this.lifeline = false;
    this.played = { player: [], dealer: [] };
    this.rivalGuard = this.rivalBounty = false;
    this.roundStakes = 1;
    this.lastHitBonus = false;
    this.sure = false;
    this.stood = { player: false, dealer: false };
    this.give('player');
    this.give('dealer');
    this.give('player');
    this.give('dealer');
    // fresh hands: last round's unplayed Trick Cards are gone (the player keeps the one he picked for the table)
    if (this.freshHands && !this.sealed) {
      if (!this.skipPlayerGrant) this.trumps.player = [];
      this.trumps.dealer = [];
    }
    // one Trick Card each a round (the first round of a run's table: the player's may be the one he picked)
    if (this.skipPlayerGrant) this.skipPlayerGrant = false;
    else this.grant('player', 1);
    this.grant('dealer', 1);
    // a mighty boss gets more (from his table's second round)
    for (let k = 0; k < this.startTricks; k++) this.grant('dealer', 1);
    return this.flush();
  }

  /**
   * A hit. The player's hit may turn up a bonus trump instead of the card (BONUS_ON_HIT): the turn
   * stays the player's and the next hit is a sure card. The dealer's hit always draws its card and
   * may bring a trump along with it.
   */
  hit(side: Side): DuelEvent[] {
    if (side === 'player') this.lastHitBonus = false;
    if (this.frozen[side] || !this.canHit(side)) return this.stand(side);
    if (side === 'player' && this.deck.length) {
      if (this.sure) this.sure = false;
      else if (this.grant('player', this.bonusChance, true)) {
        this.lastHitBonus = true;
        this.sure = true;
        return this.flush();
      }
    }
    if (this.give(side) !== null) {
      // Trip Wire: the dealer's hit takes a second card
      if (side === 'dealer' && this.trip) {
        this.trip = false;
        this.give('dealer');
      }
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
    // the player's cards; the dealer's too, for those that work the same either way, when his hand is open
    const mine = side === 'player' || (this.openHand && OPEN_TRUMPS.includes(id));
    const other: Side = mine ? 'dealer' : 'player';
    const me = this[side];
    const opp = this[other];
    // Ceasefire: no more Trick Cards this round, from anyone
    if (this.ceasefire) return false;
    // a rival's bets (open hand): each once a round
    if (side === 'dealer' && RIVAL_BETS.includes(id))
      return this.openHand && (id === 'guard' ? !this.rivalGuard : id === 'stakes' ? this.roundStakes === 1 : !this.rivalBounty);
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
        return mine && !this.bullseye;
      case 'reinforce':
        return mine;
      case 'safeExit':
        return mine && !this.over;
      case 'restock':
      case 'windfall':
        return mine;
      case 'count':
      case 'scout':
        return mine && this.deck.length > 0;
      case 'raise':
        return this.target < 30;
      case 'lower':
        return this.target > 15;
      case 'trade':
        // this card leaves the hand first: another one must stay to give
        return mine && this.trumps[side].length >= 2 && this.trumps[other].length > 0;
      case 'lock':
        return mine && !this.locked;
      case 'bustBounty':
        return mine && !this.bustBounty;
      case 'undo':
        return me.length >= 3;
      case 'mirror':
        return mine && !this.mirror;
      case 'jinx':
        return mine && !this.jinx && this.deck.length > 0;
      case 'copycat':
      case 'purge':
        return mine && this.trumps[other].length > 0;
      case 'mulligan':
        return me.length > 0 && this.deck.length + me.length >= 2;
      case 'wildTarget':
        return true;
      case 'suddenDeath':
        return mine && !this.over;
      case 'jackpot':
        return mine && this.winMult < 5;
      case 'immunity':
        return mine && !this.immune;
      case 'slotMachine':
        return mine && me.length + opp.length > 0;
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
        return mine && !this.glimpsed;
      case 'foresight':
        return mine && !this.knownTop && this.deck.length > 0;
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
        return mine && !this.blinded;
      case 'guard':
        return mine && !this.guard && !this.fortress;
      case 'fortress':
        return mine && !this.fortress;
      case 'stakes':
        return mine && this.stakes === 1;
      case 'bounty':
        return mine && this.winMult === 1;
      // ---- the third wave: attack
      case 'chill':
        return mine && !this.chill;
      case 'weigh':
      case 'anchor':
        return mine;
      case 'snipe':
      case 'swipe':
        return mine && opp.length >= 2;
      case 'trip':
        return mine && !this.trip;
      case 'stun':
        return mine && !this.stun && !this.frozen[other];
      case 'sap':
        return mine && this.trumps[other].length > 0;
      case 'hex':
        return mine && this.hex === 0 && !this.jinx && this.deck.length > 0;
      case 'checkmate':
        return mine && (this.trumps[other].length > 0 || !this.frozen[other]);
      // defense
      case 'brace':
        return mine && !this.brace;
      case 'grip':
        return mine && !this.grip;
      case 'padding':
        return mine && !this.padding;
      case 'veil':
        return mine && !this.veil;
      case 'sentinel':
        return mine && !this.sentinel && !this.bastion;
      case 'thorns':
        return mine && !this.thorns;
      case 'ward':
        return mine && this.ward < 2;
      case 'aegis':
        return mine && this.ward < 3;
      case 'sanctum':
        return mine && !this.locked;
      case 'bastion':
        return mine && !this.bastion;
      // manipulation
      case 'plusOne':
        return mine;
      case 'flip':
      case 'bump':
      case 'dip': {
        if (side !== 'player' || !me.length) return false;
        const v = cardValue(me[me.length - 1]);
        const want = id === 'flip' ? 12 - v : id === 'bump' ? v + 1 : v - 1;
        return want >= 1 && want <= 11 && want !== v && this.find(want) !== undefined;
      }
      case 'midCard':
        return mine && this.deck.length > 0;
      case 'exchange':
      case 'sculpt':
        return mine && me.length > 0 && this.deck.length > 0;
      case 'bestOfTwo':
        return mine && this.deck.length >= 2;
      case 'alchemy':
        return mine && me.length >= 2 && this.deck.length >= 2;
      case 'rewrite':
        return mine && me.length > 0;
      // betting
      case 'sweetener':
        return mine && !this.sweet;
      case 'safetyNet':
        return mine && !this.safetyNet;
      case 'insurance':
        return mine && !this.insured;
      case 'natural':
        return mine && !this.natural;
      case 'closeCall':
        return mine && !this.closeCall;
      case 'underdog':
        return mine && !this.underdog;
      case 'luckySeven':
        return mine && !this.lucky7;
      case 'goldRush':
        return mine && !this.gold;
      case 'highRoller':
        return mine && this.winMult < 2.5;
      case 'motherlode':
        return mine && this.winMult < 4;
      // intelligence
      case 'tell':
        return mine && !this.glimpsed && this.dealer.length > 0;
      case 'intent':
        return mine && !this.stood.dealer;
      case 'tally':
      case 'deepScout':
        return mine && this.deck.length > 0;
      case 'sniff':
      case 'clairvoyance':
        return mine;
      case 'xray':
        return mine && (!this.glimpsed || (!this.knownTop && this.deck.length > 0));
      case 'forecast':
        return mine && this.deck.length >= 2;
      case 'insight':
        return mine && !this.seer && this.deck.length > 0;
      case 'omniscience':
        return mine && !this.seer;
      // rule breaker
      case 'cardCap':
        return mine && !this.cardCap;
      case 'shortDeck':
        return mine && this.deck.length >= 2;
      case 'raiseTwo':
        return mine && this.target <= 28;
      case 'dropTwo':
        return mine && this.target >= 16;
      case 'aceHigh':
        return mine && !this.aceHigh;
      case 'softLine':
        return mine && !this.softLine;
      case 'ceasefire':
        return mine;
      case 'lowWins':
        return mine && !this.lowWins;
      case 'tailor':
        return mine && me.length > 0 && Math.max(15, Math.min(29, this.total(side))) !== this.target;
      // utility (the card itself is still in the hand here)
      case 'recycle':
      case 'barter':
      case 'reroll':
      case 'duplicate':
        return mine && !this.sealed && this.trumps[side].length >= 2;
      case 'forge':
        return mine && !this.sealed && this.trumps[side].length >= 3;
      case 'cache':
      case 'treasure':
      case 'vault':
      case 'mastermind':
        return mine && !this.sealed;
      case 'salvage':
        return mine && !!this.salvageable(side);
      // recovery
      case 'shave':
      case 'trim':
        return mine;
      case 'shed':
        return mine && me.length >= 2;
      case 'thaw':
        return mine && this.frozen.player;
      case 'softLanding':
        return mine && me.length > 0 && this.deck.length > 0;
      case 'cushion':
        return mine && !this.cushion;
      case 'rescue':
        return mine && me.length >= 2 && this.deck.length > 0;
      case 'savingThrow':
        return mine && me.length >= 2 && this.total(side) > this.target;
      case 'rollback':
        return mine && me.length >= 3;
      case 'lifeline':
        return mine && !this.lifeline;
      default:
        return false;
    }
  }

  useTrump(side: Side, id: TrumpId): DuelEvent[] {
    const hand = this.trumps[side];
    const i = hand.indexOf(id);
    if (i < 0 || !this.canUse(side, id)) return [];
    hand.splice(i, 1);
    this.played[side].push(id);
    this.emit({ t: 'trump', side, id, ok: true });
    const other: Side = side === 'player' ? 'dealer' : 'player';
    const attack = isAttackTrump(id);
    if (side === 'dealer') {
      // the player's defences of the third wave
      const stop = (by: 'barrier' | 'immunity', card: TrumpId) => {
        this.emit({ t: 'blocked', side: 'player', id, by, with: card });
        return this.flush();
      };
      if (this.bastion) return stop('immunity', 'bastion');
      if (this.sentinel) {
        this.sentinel = false;
        return stop('barrier', 'sentinel');
      }
      if (this.brace && id === 'freeze') return stop('barrier', 'brace');
      if (this.grip && GRIP_BLOCKS.includes(id)) return stop('barrier', 'grip');
      if (attack && !this.immune && this.ward > 0) {
        this.ward--;
        return stop('barrier', this.wardBy);
      }
      if (attack && !this.immune && this.thorns) {
        // Thorns: blocked, and the dealer pricks himself on a card
        this.thorns = false;
        this.emit({ t: 'blocked', side: 'player', id, by: 'barrier', with: 'thorns' });
        if (this.give('dealer') !== null) this.stood = { player: false, dealer: false };
        return this.flush();
      }
    }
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

  /** The deck's card of number `n` (from any deck), if one is left. */
  private find(n: number) {
    return this.deck.find((c) => cardValue(c) === n);
  }

  /** The dealer's cards the player can see (all of them once glimpsed). */
  private dealerFaceUp() {
    return this.glimpsed ? [...this.dealer] : this.dealer.slice(1);
  }

  /** Sends card `card` of `side`'s hand back into the deck (reshuffled). */
  private sendBack(side: Side, card: number) {
    const h = this[side];
    const i = h.indexOf(card);
    if (i < 0) return;
    h.splice(i, 1);
    this.deck.push(card);
    this.deck = shuffle(this.deck, this.rng);
    this.knownTop = false;
    this.emit({ t: 'back', side, value: card });
  }

  /** `side` draws `card`, then `old` goes back: a card of the hand is replaced (never by itself). */
  private replace(side: Side, old: number, card: number) {
    this.give(side, card);
    this.sendBack(side, old);
  }

  /** Of `from`, the card that brings `base` closest to the target without going over (else the lowest). */
  private bestFit(base: number, from: number[] = this.deck) {
    const fit = from.filter((c) => base + cardValue(c) <= this.target);
    return fit.length ? highest(fit) : lowest(from);
  }

  /** Of the deck, the two cards that bring `base` closest to the target without going over (else the least over). */
  private bestPair(base: number): [number, number] {
    const d = this.deck;
    let best: [number, number] = [d[0], d[1]];
    let score = -Infinity;
    for (let i = 0; i < d.length; i++)
      for (let j = i + 1; j < d.length; j++) {
        const n = base + cardValue(d[i]) + cardValue(d[j]);
        const sc = n <= this.target ? n : this.target - n - 100;
        if (sc > score) {
          score = sc;
          best = [d[i], d[j]];
        }
      }
    return best;
  }

  /** `side` spends (discards) the Trick Card at `i` of its hand. */
  private spend(side: Side, i: number): TrumpId {
    const [id] = this.trumps[side].splice(i, 1);
    this.emit({ t: 'lose', side, id, by: 'self' });
    return id;
  }

  /** A new Trick Card out of `pool`, at the deal weights (no chance roll); false when none comes. */
  private grantFrom(side: Side, from: TrumpId[]): boolean {
    // the table's limits hold here too: Pure Deck, and each side's rarest
    const own = side === 'dealer' ? this.dealerPool : this.playerPool;
    const pool = from.filter((x) => (!this.pool || this.pool.includes(x)) && (!own || own.includes(x)));
    if (this.sealed || !pool.length) return false;
    const total = pool.reduce((a, x) => a + dealWeight(x), 0);
    let r = (this.rng(1_000_000) / 1_000_000) * total;
    let id = pool[pool.length - 1];
    for (const x of pool) {
      r -= dealWeight(x);
      if (r < 0) {
        id = x;
        break;
      }
    }
    if (this.trumps[side].length >= this.maxTricks) {
      this.emit({ t: 'overflow', side, id });
      return false;
    }
    this.trumps[side].push(id);
    this.emit({ t: 'gain', side, id });
    return true;
  }

  /** Padding: the card forced on the player is the lowest left (once). */
  private padded(side: Side): number | undefined {
    if (side !== 'player' || !this.padding || !this.deck.length) return undefined;
    this.padding = false;
    return lowest(this.deck);
  }

  /** Salvage: the last Common or Uncommon Trick Card `side` played this round. */
  private salvageable(side: Side): TrumpId | undefined {
    return [...this.played[side]].reverse().find((x) => x !== 'salvage' && (rarityOf(x) === 'common' || rarityOf(x) === 'uncommon'));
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
        this.give(other, this.padded(other));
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
        if (side === 'dealer') this.rivalGuard = true;
        else this.guard = true;
        break;
      case 'fortress':
        this.fortress = true;
        break;
      case 'stakes':
        if (side === 'dealer') this.roundStakes = 2;
        else this.stakes = 2;
        break;
      case 'bounty':
        if (side === 'dealer') this.rivalBounty = true;
        else this.winMult = 2;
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
        this.give(other, this.padded(other));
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
        this.emit({ t: 'purge', n, side: other });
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
      // ---------------- the third wave: attack
      case 'chill':
        this.chill = true;
        break;
      case 'weigh':
      case 'anchor':
        this.mod[other] += id === 'weigh' ? 1 : 2;
        this.emit({ t: 'mod', side: other, n: this.mod[other] });
        break;
      case 'snipe': {
        const up = side === 'player' ? this.dealerFaceUp() : this.player.slice(1);
        if (up.length) this.sendBack(other, lowest(up));
        drew();
        break;
      }
      case 'trip':
        this.trip = true;
        break;
      case 'stun':
        this.stun = true;
        break;
      case 'swipe': {
        const up = side === 'player' ? this.dealerFaceUp() : this.player.slice(1);
        if (!up.length) break;
        const v = lowest(up);
        this[other].splice(this[other].indexOf(v), 1);
        this[side].push(v);
        this.emit({ t: 'move', from: other, to: side, value: v });
        drew();
        break;
      }
      case 'sap':
        for (let k = 0; k < 2 && this.trumps[other].length; k++) {
          const list = this.trumps[other];
          const [lost] = list.splice(this.rng(list.length), 1);
          this.emit({ t: 'lose', side: other, id: lost, by: 'shatter' });
        }
        break;
      case 'hex':
        this.hex = 2;
        break;
      case 'checkmate': {
        const n = this.trumps[other].length;
        this.trumps[other] = [];
        this.emit({ t: 'purge', n, side: other });
        this.frozen[other] = true;
        this.emit({ t: 'freeze', side: other });
        break;
      }
      // defense
      case 'brace':
        this.brace = true;
        break;
      case 'grip':
        this.grip = true;
        break;
      case 'padding':
        this.padding = true;
        break;
      case 'veil':
        this.veil = true;
        break;
      case 'sentinel':
        this.sentinel = true;
        break;
      case 'thorns':
        this.thorns = true;
        break;
      case 'ward':
      case 'aegis':
        this.ward += id === 'ward' ? 2 : 3;
        this.wardBy = id;
        break;
      case 'sanctum':
        this.locked = true;
        this.grant(side, 1);
        break;
      case 'bastion':
        this.bastion = true;
        break;
      // manipulation
      case 'plusOne':
        this.mod[side] += 1;
        this.emit({ t: 'mod', side, n: this.mod[side] });
        break;
      case 'flip':
      case 'bump':
      case 'dip': {
        const old = this[side][this[side].length - 1];
        const v = cardValue(old);
        const c = this.find(id === 'flip' ? 12 - v : id === 'bump' ? v + 1 : v - 1);
        if (c !== undefined) this.replace(side, old, c);
        drew();
        break;
      }
      case 'midCard': {
        const sorted = [...this.deck].sort((a, b) => cardValue(a) - cardValue(b));
        this.give(side, sorted[Math.floor((sorted.length - 1) / 2)]);
        drew();
        break;
      }
      case 'exchange': {
        const first = this[side][0];
        this.give(side);
        this.sendBack(side, first);
        drew();
        break;
      }
      case 'bestOfTwo':
        this.give(side, this.bestFit(this.total(side), this.deck.slice(0, 2)));
        drew();
        break;
      case 'sculpt': {
        const old = this[side][this[side].length - 1];
        this.replace(side, old, this.bestFit(this.total(side) - cardValue(old)));
        drew();
        break;
      }
      case 'alchemy': {
        const [o1, o2] = this[side].slice(-2);
        const [a, b] = this.bestPair(this.total(side) - cardValue(o1) - cardValue(o2));
        this.give(side, a);
        this.give(side, b);
        this.sendBack(side, o1);
        this.sendBack(side, o2);
        drew();
        break;
      }
      case 'rewrite': {
        while (this[side].length) this.giveBack(side);
        const [a, b] = this.bestPair(this.total(side));
        this.give(side, a);
        this.give(side, b);
        drew();
        break;
      }
      // betting
      case 'sweetener':
        this.sweet = true;
        break;
      case 'safetyNet':
        this.safetyNet = true;
        break;
      case 'insurance':
        this.insured = true;
        break;
      case 'natural':
        this.natural = true;
        break;
      case 'closeCall':
        this.closeCall = true;
        break;
      case 'underdog':
        this.underdog = true;
        break;
      case 'luckySeven':
        this.lucky7 = true;
        break;
      case 'goldRush':
        this.gold = true;
        this.goldDraws = 0;
        break;
      case 'highRoller':
        this.winMult = Math.max(this.winMult, 2.5);
        this.roller = true;
        break;
      case 'motherlode':
        this.winMult = Math.max(this.winMult, 4);
        this.mother = true;
        break;
      // intelligence
      case 'tell':
        this.emit({ t: 'tell', high: cardValue(this.dealer[0]) >= 7 });
        break;
      case 'intent':
        this.emit({ t: 'intent', hit: this.dealerWantsHit() });
        break;
      case 'tally':
        this.emit({ t: 'tally', n: this.deck.filter((c) => cardValue(c) >= 6).length, of: this.deck.length });
        break;
      case 'sniff':
        this.emit({ t: 'sniff', ids: [...this.trumps[other]] });
        break;
      case 'xray':
        this.glimpsed = true;
        this.emit({ t: 'reveal' });
        if (this.deck.length) {
          this.knownTop = true;
          this.emit({ t: 'foresee', value: cardValue(this.deck[0]) });
        }
        break;
      case 'forecast':
        this.emit({ t: 'forecast', sum: cardValue(this.deck[0]) + cardValue(this.deck[1]) });
        break;
      case 'deepScout':
        this.knownTop = true;
        this.emit({ t: 'scout', values: this.deck.slice(0, 5).map(cardValue) });
        break;
      case 'insight':
        this.seer = true;
        if (this.deck.length) this.emit({ t: 'foresee', value: cardValue(this.deck[0]) });
        break;
      case 'clairvoyance':
        this.glimpsed = true;
        this.emit({ t: 'reveal' });
        this.emit({ t: 'sniff', ids: [...this.trumps[other]] });
        if (this.deck.length) {
          this.knownTop = true;
          this.emit({ t: 'scout', values: this.deck.slice(0, 3).map(cardValue) });
        }
        break;
      case 'omniscience':
        this.glimpsed = true;
        this.emit({ t: 'reveal' });
        this.emit({ t: 'sniff', ids: [...this.trumps[other]] });
        this.seer = true;
        if (this.deck.length) this.emit({ t: 'foresee', value: cardValue(this.deck[0]) });
        break;
      // rule breaker
      case 'cardCap':
        this.cardCap = 4;
        break;
      case 'shortDeck': {
        const top = highest(this.deck);
        this.deck.splice(this.deck.indexOf(top), 1);
        this.knownTop = false;
        this.emit({ t: 'cut', value: cardValue(top) });
        break;
      }
      case 'raiseTwo':
      case 'dropTwo':
        this.target += id === 'raiseTwo' ? 2 : -2;
        this.emit({ t: 'target', n: this.target });
        break;
      case 'aceHigh':
        this.aceHigh = true;
        this.emit({ t: 'mod', side, n: this.mod[side] });
        break;
      case 'softLine':
        this.softLine = true;
        break;
      case 'ceasefire':
        this.ceasefire = true;
        break;
      case 'lowWins':
        this.lowWins = true;
        break;
      case 'tailor':
        this.target = Math.max(15, Math.min(29, this.total(side)));
        this.emit({ t: 'target', n: this.target });
        break;
      // utility
      case 'recycle':
        this.spend(side, this.rng(this.trumps[side].length));
        this.grant(side, 1);
        break;
      case 'barter': {
        // the weakest card goes to the dealer (when he has room), and a new one comes
        const h = this.trumps[side];
        let w = 0;
        h.forEach((x, k) => {
          if (RARITIES.indexOf(rarityOf(x)) < RARITIES.indexOf(rarityOf(h[w]))) w = k;
        });
        const given = this.spend(side, w);
        if (this.trumps[other].length < this.maxTricks) {
          this.trumps[other].push(given);
          this.emit({ t: 'gain', side: other, id: given });
        }
        this.grant(side, 1);
        break;
      }
      case 'cache':
        this.grantFrom(side, ofRarity('common'));
        this.grantFrom(side, ofRarity('common'));
        break;
      case 'reroll': {
        const n = this.trumps[side].length;
        for (let k = 0; k < n; k++) this.spend(side, 0);
        for (let k = 0; k < n; k++) this.grant(side, 1);
        break;
      }
      case 'salvage': {
        const back = this.salvageable(side);
        if (back) {
          this.trumps[side].push(back);
          this.emit({ t: 'gain', side, id: back });
        }
        break;
      }
      case 'forge': {
        const a = this.spend(side, this.rng(this.trumps[side].length));
        const b = this.spend(side, this.rng(this.trumps[side].length));
        const top = Math.max(RARITIES.indexOf(rarityOf(a)), RARITIES.indexOf(rarityOf(b)));
        this.grantFrom(side, ofRarity(RARITIES[Math.min(RARITIES.length - 1, top + 1)]));
        break;
      }
      case 'duplicate': {
        const h = this.trumps[side];
        const copy = h[this.rng(h.length)];
        if (h.length < this.maxTricks) {
          h.push(copy);
          this.emit({ t: 'gain', side, id: copy });
        } else this.emit({ t: 'overflow', side, id: copy });
        break;
      }
      case 'treasure':
        this.grantFrom(side, ofRarity('rare', 'epic', 'legendary'));
        break;
      case 'vault':
        this.grantFrom(side, ofRarity('epic', 'legendary'));
        break;
      case 'mastermind':
        for (let k = 0; k < this.maxTricks && this.trumps[side].length < this.maxTricks; k++) this.grant(side, 1);
        break;
      // recovery
      case 'shave':
      case 'trim':
        this.mod[side] -= id === 'shave' ? 1 : 2;
        this.emit({ t: 'mod', side, n: this.mod[side] });
        break;
      case 'shed':
        this.sendBack(side, lowest(this[side]));
        drew();
        break;
      case 'thaw':
        this.frozen[side] = false;
        this.emit({ t: 'thaw' });
        break;
      case 'softLanding': {
        const old = this[side][this[side].length - 1];
        this.replace(side, old, lowest(this.deck));
        drew();
        break;
      }
      case 'cushion':
        this.cushion = true;
        break;
      case 'rescue':
        this.sendBack(side, highest(this[side]));
        this.sendBack(side, highest(this[side]));
        this.give(side);
        drew();
        break;
      case 'savingThrow':
        while (this.total(side) > this.target && this[side].length > 1) this.giveBack(side);
        drew();
        break;
      case 'rollback':
        while (this[side].length > 2) this.giveBack(side);
        drew();
        break;
      case 'lifeline':
        this.lifeline = true;
        break;
    }
  }

  /**
   * 1 player wins, -1 dealer wins. Closest to the target wins; over the target busts; ties go to the
   * player (to the dealer under Rival's Favor or High Roller). Low Wins: under the target, the lower wins.
   */
  outcome(): 1 | -1 {
    const p = this.final('player');
    const d = this.final('dealer');
    const pb = p > this.target;
    const db = d > this.target;
    const tie = this.tiesToDealer || this.roller ? -1 : 1;
    if (pb && db) return p < d ? 1 : p > d ? -1 : tie;
    if (pb) return -1;
    if (db) return 1;
    if (this.lowWins) return p < d ? 1 : p > d ? -1 : tie;
    return p > d ? 1 : p < d ? -1 : tie;
  }

  /**
   * What a win pays (to 1): 1 (2 with Bounty, 2.5 High Roller, 4 Mother Lode, 5 Jackpot), plus
   * Bullseye, Bust Bounty, Sweetener, Natural, Photo Finish, Underdog, Lucky Seven and Gold Rush.
   */
  get winPays() {
    const p = this.final('player');
    const d = this.final('dealer');
    return (
      this.winMult +
      (this.bullseye && this.total('player') === this.target ? BULLSEYE_EXTRA : 0) +
      (this.bustBounty && this.total('dealer') > this.target ? 1 : 0) +
      (this.sweet ? 0.5 : 0) +
      (this.natural && this.player.length === 2 ? 1 : 0) +
      (this.closeCall && d <= this.target && Math.abs(p - d) === 1 ? 1 : 0) +
      (this.underdog && this.player.length >= 4 ? 1 : 0) +
      (this.lucky7 && this.player.some((c) => cardValue(c) === 7) ? 2 : 0) +
      (this.gold ? Math.min(this.goldDraws, 4) * 0.5 : 0)
    );
  }

  /**
   * Amount returned on a stake (stake already includes the Stakes Up raise). A loss gives back the
   * best of: Fortress (all), Guard or Mother Lode (half), Safety Net (half, on a bust), Insurance (all,
   * when the dealer ends right on the target).
   */
  payout(stake: number): number {
    if (this.exited) return stake / 2;
    const o = this.outcome();
    // a rival's Guard halves what a win pays
    if (o > 0) return stake * (1 + this.winPays * (this.rivalGuard ? 0.5 : 1));
    let back = this.fortress ? 1 : 0;
    if (this.guard || this.mother) back = Math.max(back, 0.5);
    if (this.safetyNet && this.final('player') > this.target) back = Math.max(back, 0.5);
    if (this.insured && this.final('dealer') === this.target) back = 1;
    return stake * back;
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
    if (this.blinded || this.ceasefire) return null;
    const d = this.total('dealer');
    const est = this.est();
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
    // his bets (open hand): raise when he looks set to win, guard when he looks beaten
    if (this.openHand && d <= T) {
      const ahead = d >= T - 2 && est < d;
      if (ahead && has('bounty')) return 'bounty';
      if (ahead && has('stakes')) return 'stakes';
      if (d < est - 2 && has('guard')) return 'guard';
    }
    return this.openHand ? this.dealerOpenTrump() : null;
  }

  /**
   * Open hand: of the open cards the dealer holds, the one that helps him most, if any helps
   * enough. Each is tried on three copies of the table with the deck shuffled (he can't see the
   * order) and the outcome judged as he sees it (the player's face-down card unknown to him).
   */
  private dealerOpenTrump(): TrumpId | null {
    const base = Duel.dealerView(this);
    let best: TrumpId | null = null;
    let bestGain = this.judgement;
    for (const id of new Set(this.trumps.dealer)) {
      if (!OPEN_TRUMPS.includes(id) || !this.canUse('dealer', id)) continue;
      let gain = 0;
      for (let k = 0; k < 3; k++) {
        const c = this.copy();
        c.deck = shuffle(c.deck, cryptoRng);
        c.trumps.dealer.splice(c.trumps.dealer.indexOf(id), 1);
        c.effect('dealer', id);
        gain += (Duel.dealerView(c) - base) / 3;
      }
      if (gain > bestGain) {
        bestGain = gain;
        best = id;
      }
    }
    return best;
  }

  /** How good a table looks to the dealer: his total against the target and the player's (as he guesses it), the Trick Cards held. */
  private static dealerView(d: Duel) {
    const T = d.target;
    const pos = (n: number) => (n <= T ? n - T : -12 - (n - T));
    const theirs = d.veil ? 15 : d.visiblePlayerTotal() + 6;
    return pos(d.final('dealer')) - 0.6 * pos(Math.min(theirs, T + 6)) + 0.35 * (d.trumps.dealer.length - d.trumps.player.length) + (d.frozen.player ? 1.5 : 0);
  }

  /** A copy of the table to try things on: its own hands, deck and dice, so the real round is untouched. */
  private copy(): Duel {
    const c = Object.assign(Object.create(Duel.prototype) as Duel, this);
    c.rng = cryptoRng;
    c.evs = [];
    c.deck = [...this.deck];
    c.player = [...this.player];
    c.dealer = [...this.dealer];
    c.trumps = { player: [...this.trumps.player], dealer: [...this.trumps.dealer] };
    c.frozen = { ...this.frozen };
    c.barrier = { ...this.barrier };
    c.stood = { ...this.stood };
    c.mod = { ...this.mod };
    c.played = { player: [...this.played.player], dealer: [...this.played.dealer] };
    return c;
  }

  /** The dealer's turn: maybe one trump, then hit or stand. */
  dealerTurn(): DuelEvent[] {
    const out: DuelEvent[] = [];
    if (this.frozen.dealer) {
      out.push(...this.stand('dealer'));
      return out;
    }
    // Stun: at 15 or more the dealer stands this turn
    if (this.stun) {
      this.stun = false;
      if (this.total('dealer') >= 15) {
        out.push(...this.stand('dealer'));
        return out;
      }
    }
    // Chill: no Trick Card this turn; a sharp rival may chain a few (combo)
    if (!this.chill) {
      for (let k = 0; k < Math.max(1, this.combo); k++) {
        const trump = this.dealerTrump();
        if (!trump || this.rng(1000) >= this.aggression * 1000) break;
        out.push(...this.useTrump('dealer', trump));
        if (this.over) break;
      }
    }
    this.chill = false;
    out.push(...(this.dealerWantsHit() ? this.hit('dealer') : this.stand('dealer')));
    return out;
  }

  /** The dealer's guess of the player's total (Veil: he can't read it, and guesses 15). */
  private est() {
    return this.veil ? 15 : this.visiblePlayerTotal() + 6;
  }

  /** Whether the dealer hits now (his AI; Read shows it to the player). */
  private dealerWantsHit() {
    const now = this.total('dealer');
    // a sharp rival may read the next card first
    if (this.peek > 0 && now < this.target && this.canHit('dealer') && this.rng(1000) < this.peek * 1000) return now + cardValue(this.deck[0]) <= this.target;
    const odds = this.safeOdds(now);
    const behind = now < Math.min(this.target, this.est());
    return this.canHit('dealer') && now < this.target && (now <= this.target - 6 || (behind && odds >= 0.45) || odds >= 0.75);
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
