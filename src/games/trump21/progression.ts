import type { BackColor, BackPattern } from '../../core/settings';
import type { Rarity, TrumpId } from './rules';

/**
 * Trickster Run's progression, all in one place: the ten worlds (halls of the casino), the chips,
 * the difficulty, the rivals and the Stakes. Every number here is a balancing knob for playtests;
 * nothing about the run's difficulty is written anywhere else.
 *
 * Every world is three tables: the First Table, the Second Table and the Royal Table (its boss).
 * The two ordinary tables are numbered across the whole run, Table 01 to Table 20.
 */

// ---------------------------------------------------------------- the worlds
/** What a world's rivals are best at: their Trick Cards lean that way. */
export type Specialty = 'manipulation' | 'defense' | 'attack' | 'intel' | 'betting' | 'theft' | 'rules' | 'combos' | 'impact' | 'all';

/** How a world's rivals play. */
export interface RivalAI {
  /** Chance (0–1) that a rival plays a Trick Card when he holds a good one. */
  aggression: number;
  /** Chance (0–1) that he reads the next card of the deck before he decides to hit. */
  peek: number;
  /** The most Trick Cards he plays in one turn. */
  combo: number;
  /** How much better a card must make his table before he plays it (lower: bolder). */
  judgement: number;
}

export interface WorldDef {
  /** 1–10. */
  n: number;
  /** The hall of the casino (a name, the same in every language). */
  hall: string;
  /** The hall's colour on the map. */
  color: string;
  /** The world's base bet: the least a round is played for (when both stacks can cover it). */
  baseBet: number;
  /** i18n key of the difficulty (Beginner … Nightmare). */
  difficulty: string;
  /** The rarest Trick Card the world's rivals may be dealt (a limit, not a promise). */
  maxRarity: Rarity;
  specialty: Specialty;
  /** The Royal Table's boss. */
  boss: string;
  ai: RivalAI;
}

export const WORLDS: WorldDef[] = [
  { n: 1, hall: 'The Lounge', color: '#6b1a3a', baseBet: 50, difficulty: 'diff.beginner', maxRarity: 'common', specialty: 'manipulation', boss: 'The Gentleman', ai: { aggression: 0.45, peek: 0, combo: 1, judgement: 1.2 } },
  { n: 2, hall: 'The Silver Room', color: '#3d4a63', baseBet: 75, difficulty: 'diff.easy', maxRarity: 'uncommon', specialty: 'defense', boss: 'The Guardian', ai: { aggression: 0.5, peek: 0, combo: 1, judgement: 1.0 } },
  { n: 3, hall: 'The Crimson Room', color: '#7a1420', baseBet: 100, difficulty: 'diff.normal', maxRarity: 'uncommon', specialty: 'attack', boss: 'The Butcher', ai: { aggression: 0.56, peek: 0, combo: 1, judgement: 0.9 } },
  { n: 4, hall: 'The Emerald Club', color: '#0f5a3a', baseBet: 150, difficulty: 'diff.intermediate', maxRarity: 'rare', specialty: 'intel', boss: 'The Oracle', ai: { aggression: 0.6, peek: 0.6, combo: 1, judgement: 0.8 } },
  { n: 5, hall: 'The Golden Hall', color: '#6b5113', baseBet: 200, difficulty: 'diff.challenging', maxRarity: 'rare', specialty: 'betting', boss: 'The Banker', ai: { aggression: 0.65, peek: 0.15, combo: 1, judgement: 0.7 } },
  { n: 6, hall: 'The Obsidian Club', color: '#241a33', baseBet: 300, difficulty: 'diff.hard', maxRarity: 'epic', specialty: 'theft', boss: 'The Phantom', ai: { aggression: 0.7, peek: 0.2, combo: 1, judgement: 0.6 } },
  { n: 7, hall: 'The Sapphire Suite', color: '#1d2a6b', baseBet: 400, difficulty: 'diff.veryHard', maxRarity: 'epic', specialty: 'rules', boss: 'The Architect', ai: { aggression: 0.75, peek: 0.25, combo: 1, judgement: 0.55 } },
  { n: 8, hall: 'The Platinum Club', color: '#4a5059', baseBet: 500, difficulty: 'diff.expert', maxRarity: 'epic', specialty: 'combos', boss: 'The Grandmaster', ai: { aggression: 0.8, peek: 0.3, combo: 2, judgement: 0.5 } },
  { n: 9, hall: 'The Diamond Palace', color: '#1e4f63', baseBet: 750, difficulty: 'diff.master', maxRarity: 'legendary', specialty: 'impact', boss: 'The Monarch', ai: { aggression: 0.86, peek: 0.4, combo: 2, judgement: 0.45 } },
  { n: 10, hall: "The Joker's Court", color: '#3f1a5c', baseBet: 1000, difficulty: 'diff.nightmare', maxRarity: 'legendary', specialty: 'all', boss: 'The Joker', ai: { aggression: 0.92, peek: 0.6, combo: 3, judgement: 0.4 } },
];
export const WORLD_COUNT = WORLDS.length;

// ---------------------------------------------------------------- chips
export const ECONOMY = {
  /** The player's bankroll at the start of a run (the game's starting balance). It carries over from table to table and world to world. */
  startBankroll: 5000,
  /** A rival's bankroll, in base bets: the First Table, the Second Table, the Royal Table. */
  tableBets: [5, 7, 10] as const,
};

// ---------------------------------------------------------------- the rivals
/** A Royal Table's boss, on top of his world's rivals. */
export const BOSS_EDGE = {
  aggression: 0.08,
  peek: 0.15,
  /** How much more often his specialty's cards come to him (the tables' rivals: `focus`). */
  focus: 7,
};
/** How much more often a rival is dealt the cards of his world's specialty. */
export const FOCUS = 3;

/** The cards each specialty leans to (only those a rival can play count). */
export const SPECIALTY_CARDS: Record<Exclude<Specialty, 'all' | 'combos'>, TrumpId[]> = {
  manipulation: ['precision', 'feather', 'call1', 'call2', 'call3', 'call4', 'call5', 'call6', 'call7', 'call8', 'twin', 'redraw', 'reshuffle', 'plusOne', 'flip', 'bump', 'dip', 'midCard', 'exchange', 'bestOfTwo', 'sculpt', 'alchemy', 'rewrite', 'switch', 'swapLow', 'swapHigh'],
  defense: ['barrier', 'guard', 'recall', 'lighten', 'undo', 'mulligan', 'shave', 'shed', 'trim', 'softLanding', 'rescue', 'savingThrow', 'rollback'],
  attack: ['burn', 'force', 'freeze', 'shatter', 'heist', 'overload', 'rewind', 'weigh', 'anchor', 'snipe', 'swipe', 'sap', 'checkmate', 'gift'],
  intel: ['precision', 'feather', 'midCard', 'bestOfTwo', 'sculpt', 'reshuffle', 'exchange', 'alchemy'],
  betting: ['guard', 'stakes', 'bounty', 'precision', 'line20', 'line19', 'reset21'],
  theft: ['shatter', 'pickpocket', 'sap', 'purge', 'copycat', 'heist', 'swipe', 'ceasefire', 'barrier', 'checkmate'],
  rules: ['line17', 'line18', 'line19', 'line20', 'reset21', 'line22', 'line23', 'line24', 'line25', 'line27', 'line29', 'raise', 'lower', 'wildTarget', 'raiseTwo', 'dropTwo', 'softLine', 'cardCap', 'shortDeck', 'lowWins', 'tailor', 'ceasefire'],
  impact: ['overload', 'swapHands', 'redeal', 'slotMachine', 'suddenDeath', 'purge', 'checkmate', 'rewrite', 'alchemy', 'windfall', 'mastermind', 'vault', 'tailor', 'lowWins', 'bounty'],
};

// ---------------------------------------------------------------- decks (chosen before every run)
/**
 * A run is played with a deck, chosen before it starts (like a roguelite's starting deck), and its
 * back is the one the cards wear at the run's tables. The Normal Deck is the vanilla game; every
 * other deck changes all four aspects of a run at once (your bankroll, your Trick Cards, the rival,
 * the table), each in a combination of its own, trading an edge for a handicap.
 */
export type DeckId = 'normal' | 'vault' | 'roulette' | 'tight' | 'rival';

/** The vanilla run, aspect by aspect (the Normal Deck): what every deck's changes are measured from. */
export const DECK_STD = {
  // your bankroll: carried over from table to table (from 5,000), else each table starts you with the
  // rival's chips; either times bankScale
  carryBankroll: false,
  bankScale: 1,
  // your Trick Cards: the most you hold, extra choices after a table, a likelier bonus card on a hit
  playerMax: 5,
  rewardPlus: 0,
  bonusPlus: 0,
  // the rival: the most he holds, more cards played a turn, extra cards dealt every round
  rivalMax: 5,
  rivalCombo: 0,
  rivalExtra: 0,
  // the table: the Lucky Roulette every round, the minimum bet (times the base bet), ties to the
  // rival, the rarest Trick Card this many tiers from the hall's (for both sides)
  roulette: false,
  minBet: 1,
  tiesToRival: false,
  rarityShift: 0,
};
export type DeckRules = typeof DECK_STD;

export interface DeckDef extends DeckRules {
  id: DeckId;
  /** The deck's colour on the picker. */
  color: string;
  /** How hard the run plays with it: 1 Easy … 5 Very Hard. */
  difficulty: number;
  /** The deck's card back. */
  back: BackColor;
  pattern: BackPattern;
}

/** The decks, the vanilla one first, then from the easiest to the hardest. */
export const DECKS: DeckDef[] = [
  // the vanilla game: no effects at all (the one the picker opens on)
  { id: 'normal', color: '#2bb565', difficulty: 2, back: 'esmeralda', pattern: 'fan', ...DECK_STD },
  // your bankroll carries over (+), you hold four (−), the rivals six (−), the minimum bet doubled (±)
  { id: 'vault', color: '#e0b24e', difficulty: 1, back: 'dourado', pattern: 'ornate', ...DECK_STD, carryBankroll: true, playerMax: 4, rivalMax: 6, minBet: 2 },
  // a quarter more chips (+), bonus cards more often (+), the rival plays one more a turn (−), the Lucky Roulette (±)
  { id: 'roulette', color: '#a774f0', difficulty: 3, back: 'roxo', pattern: 'deco', ...DECK_STD, bankScale: 1.25, bonusPlus: 0.15, rivalCombo: 1, roulette: true },
  // half again the chips (+), you hold three (−) from four choices (+), the rival an extra card a round (−), rarer cards (±)
  { id: 'tight', color: '#5b95f5', difficulty: 4, back: 'azul', pattern: 'pinstripe', ...DECK_STD, bankScale: 1.5, playerMax: 3, rewardPlus: 1, rivalExtra: 1, rarityShift: 1 },
  // a fifth fewer chips (−), you hold seven (+), the rivals ten (−), ties are the rival's (−)
  { id: 'rival', color: '#e2392c', difficulty: 5, back: 'vermelho', pattern: 'diamond', ...DECK_STD, bankScale: 0.8, playerMax: 7, rivalMax: 10, tiesToRival: true },
];

/** Which aspects of a run a deck changes. */
export function deckChanges(d: DeckRules) {
  const s = DECK_STD;
  return {
    bank: d.carryBankroll !== s.carryBankroll || d.bankScale !== s.bankScale,
    tricks: d.playerMax !== s.playerMax || d.rewardPlus !== s.rewardPlus || d.bonusPlus !== s.bonusPlus,
    rival: d.rivalMax !== s.rivalMax || d.rivalCombo !== s.rivalCombo || d.rivalExtra !== s.rivalExtra,
    table: d.roulette !== s.roulette || d.minBet !== s.minBet || d.tiesToRival !== s.tiesToRival || d.rarityShift !== s.rarityShift,
  };
}

// ---------------------------------------------------------------- the booster pack (after a Royal Table)
/**
 * Every table won opens a booster pack. After an ordinary table you choose one of three packs, each
 * of one category, its cards Common to Rare. A Royal Table leaves a pack of three high-rarity Trick Cards. Each slot rolls its rarity
 * on these odds of Rare / Epic / Legendary (the last slot the likeliest to be special), and every
 * world past the first moves `worldLift` of a slot's Rare odds to Epic and Legendary, half each.
 */
export const BOOSTER = {
  slots: [
    [0.72, 0.24, 0.04],
    [0.72, 0.24, 0.04],
    [0.42, 0.42, 0.16],
  ] as [number, number, number][],
  worldLift: 0.03,
  /** After an ordinary table: the rarest Trick Card a category's pack holds (Common to Rare). */
  tableMax: 'rare' as Rarity,
};

/** The deck the picker opens on: the vanilla game. */
export const DEFAULT_DECK: DeckId = 'normal';
/** The back the cards wear outside a run (the Free Battle). */
export const DEFAULT_BACK: { back: BackColor; pattern: BackPattern } = { back: 'bordo', pattern: 'lake' };

// ---------------------------------------------------------------- Stakes (after a first run is won)
/** What a Stake changes. A Stake keeps every change of the Stakes below it. */
export interface StakeMods {
  /** Added to the rivals' aggression and peek, and to the most cards they play a turn. */
  aggression: number;
  peek: number;
  combo: number;
  /** Base bets and rivals' bankrolls times this. */
  betScale: number;
  /** Trick Cards offered after a table (one is picked blind, after they are shuffled). */
  rewardChoices: number;
  /** The rivals' rarest Trick Card, this many tiers higher. */
  rarityUp: number;
  /** Royal Tables: the boss's bankroll times this, Trick Cards he starts every round with, extra cards a turn. */
  bossBankroll: number;
  bossTricks: number;
  bossCombo: number;
  /** The player's starting bankroll times this, and the chance a hit turns up a bonus Trick Card. */
  startScale: number;
  playerBonus: number;
}

export const BASE_STAKE: StakeMods = {
  aggression: 0,
  peek: 0,
  combo: 0,
  betScale: 1,
  rewardChoices: 3,
  rarityUp: 0,
  bossBankroll: 1,
  bossTricks: 0,
  bossCombo: 0,
  startScale: 1,
  playerBonus: 0.2,
};

export interface StakeDef {
  tier: number;
  /** A name, the same in every language. */
  name: string;
  roman: string;
  color: string;
  /** i18n key of what it changes. */
  text: string;
  /** What it changes, on top of the Stakes below. */
  mods: Partial<StakeMods>;
}

export const STAKES: StakeDef[] = [
  { tier: 1, name: 'Bronze Stakes', roman: 'I', color: '#b06a32', text: 'stake.1', mods: {} },
  { tier: 2, name: 'Silver Stakes', roman: 'II', color: '#aab4c2', text: 'stake.2', mods: { aggression: 0.1, peek: 0.25 } },
  { tier: 3, name: 'Gold Stakes', roman: 'III', color: '#e0b24e', text: 'stake.3', mods: { betScale: 1.5 } },
  { tier: 4, name: 'Platinum Stakes', roman: 'IV', color: '#d9dee6', text: 'stake.4', mods: { rewardChoices: 2 } },
  { tier: 5, name: 'Diamond Stakes', roman: 'V', color: '#7fd8f0', text: 'stake.5', mods: { rarityUp: 1 } },
  { tier: 6, name: 'Obsidian Stakes', roman: 'VI', color: '#5a4a78', text: 'stake.6', mods: { bossBankroll: 1.5, bossTricks: 1, bossCombo: 1 } },
  { tier: 7, name: 'Royal Stakes', roman: 'VII', color: '#c0242f', text: 'stake.7', mods: { startScale: 0.6, playerBonus: 0.1 } },
  { tier: 8, name: "Joker's Stakes", roman: 'VIII', color: '#7a3bb0', text: 'stake.8', mods: { aggression: 0.2, peek: 0.5, combo: 1, betScale: 2, bossBankroll: 2 } },
];

/** A Stake's changes with those of every Stake below it (the later value wins). */
export function stakeMods(tier: number): StakeMods {
  const m = { ...BASE_STAKE };
  for (const s of STAKES) if (s.tier <= tier) Object.assign(m, s.mods);
  return m;
}
