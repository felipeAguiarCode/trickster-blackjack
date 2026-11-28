import { addStrings, t } from '../../core/i18n';
import { money } from '../../core/wallet';
import { BASE_STAKE, BOOSTER, BOSS_EDGE, DECKS, ECONOMY, FOCUS, SPECIALTY_CARDS, STAKES, stakeMods, WORLD_COUNT, WORLDS, type DeckDef, type DeckId, type Specialty, type StakeMods, type WorldDef } from './progression';
import { CATEGORIES, dealWeight, RARITIES, rarityOf, RIVAL_CARDS, TRUMPS, type Category, type Rarity, type TrumpId } from './rules';

/**
 * Trickster Run: a roguelite climb through the ten halls of the casino (progression.ts). Every
 * world is three tables: the First Table, the Second Table and the Royal Table, its boss (stage
 * index 0, 1; 2 the Royal Table). The ordinary tables are numbered across the run, Table 01 to 20.
 *
 * Chips are the run's only resource. Your bankroll starts at ECONOMY.startBankroll and carries over
 * from table to table and world to world; a rival brings 5, 7 or 10 times his world's base bet. A
 * table is won when you take all of the rival's chips; lose all of yours and the run is over, back
 * to World 01. The Trick Cards in your hand go with you, and every table won lets you pick one more.
 * Every Royal Table is a Trickster Table: a random table effect or condition (BOSS_RULES), drawn
 * anew for every boss fight and shown on the map before it. Beat The Joker on the tenth
 * world's Royal Table and the run is won, which opens the next Stake (a harder way to play again).
 */

const KEY = 'tbj.run.v1';
const BEST_KEY = 'tbj.runbest.v1';

export const STAGES_PER_WORLD = 3;
export const BOSS = 2;
/**
 * The world's layout in saves: 3 battles (two stages and a boss). Saves from before it (three
 * stages and a boss) are moved over when loaded: the stages cleared stay cleared, so a run two
 * stages in goes on to the boss.
 */
const LAYOUT = 3;
/** Under this a stack can't bet any more. */
export const MIN_BET = 5;

export type BossRule =
  | 'blind'
  | 'shortHands'
  | 'hiddenRival'
  | 'fewMoves'
  | 'sealed'
  | 'lowLine'
  | 'tiesToRival'
  | 'twoDecks'
  | 'threeDecks'
  | 'darkDraw'
  | 'luckyRoulette'
  | 'pureDeck';
export const BOSS_RULES: BossRule[] = ['blind', 'shortHands', 'hiddenRival', 'fewMoves', 'sealed', 'lowLine', 'tiesToRival', 'twoDecks', 'threeDecks', 'darkDraw', 'luckyRoulette', 'pureDeck'];
const HIST_KEY = 'tbj.bosshist.v1';

/**
 * A boss condition, drawn at random: never one another boss of this run already has (until every
 * one is taken) and never the one this boss had in the run before. So the same boss fights under a
 * different condition from run to run.
 */
export function pickBossRule(used: BossRule[], last?: BossRule, rand: () => number = Math.random): BossRule {
  let pool = BOSS_RULES.filter((r) => !used.includes(r) && r !== last);
  if (!pool.length) pool = BOSS_RULES.filter((r) => r !== last && r !== used[used.length - 1]);
  if (!pool.length) pool = BOSS_RULES;
  return pool[Math.floor(rand() * pool.length)];
}

/** The condition each world's boss had in the last run drawn. */
function loadHist(): Record<number, BossRule> {
  try {
    return JSON.parse(localStorage.getItem(HIST_KEY) ?? '{}') as Record<number, BossRule>;
  } catch {
    return {};
  }
}

function saveHist(h: Record<number, BossRule>) {
  try {
    localStorage.setItem(HIST_KEY, JSON.stringify(h));
  } catch {
    /* ignore */
  }
}
/** Counted Moves: hits and Trick Cards a round. */
export const FEW_MOVES = 3;
/** Short Hands: the most Trick Cards a hand holds. */
export const SHORT_HANDS = 3;

export interface RunState {
  world: number;
  /** 0, 1: the stages; 2: the boss. */
  stage: number;
  /** The stacks of the stage being played. */
  player: number;
  rival: number;
  /** What both stacks started the stage with. */
  start: number;
  /** Rounds played in this stage. */
  rounds: number;
  /** The Trick Cards the player carries from stage to stage. */
  tricks: TrumpId[];
  /** Cards set aside while a Short Hands boss is fought (they come back after it). */
  stash: TrumpId[];
  rivalTricks: TrumpId[];
  /** The boss condition of each world, drawn when the world is entered. */
  bosses: Record<number, BossRule>;
  /** The best stage index before this run began (-1: none). */
  prevBest: number;
  /** A Free Battle's rival (a run's rivals come from the world and the stage). */
  foe?: string;
  /** Pure Deck bosses: the rarity or category each world's boss keeps the Trick Cards to. */
  pure?: Record<number, PureFilter>;
  /** The stage rivals of each world, drawn when the world is entered. */
  rivals?: Record<number, string[]>;
  /** The world layout the run was saved with (see LAYOUT). */
  layout?: number;
  /** The Stake the run is played at (1 Bronze … 8 Joker's). */
  stake?: number;
  /** The deck the run is played with (chosen before it starts). */
  deck?: DeckId;
  /** The Joker is beaten: the run is won. */
  done?: boolean;
  /** The last world whose opening the map has shown. */
  seenWorld?: number;
}

/** What a Pure Deck keeps to: a rarity, or a category the rival can play too. */
export type PureFilter = Rarity | Category;
export const PURE_FILTERS: PureFilter[] = [...RARITIES, 'attack', 'manipulation', 'ruleBreaker', 'utility', 'recovery'];
/** The Trick Cards a Pure Deck deals. */
export const purePool = (f: PureFilter): TrumpId[] => TRUMPS.filter((x) => x.rarity === f || x.category === f).map((x) => x.id);
const isRarity = (f: PureFilter): f is Rarity => (RARITIES as string[]).includes(f);

export interface Best {
  world: number;
  stage: number;
  layout?: number;
}

const rand = (n: number) => Math.floor(Math.random() * n);

/** A Free Battle's stacks: 3,000–5,000 each (steps of 500). */
export const freeStack = () => 3000 + 500 * rand(5);

export const stageIndex = (world: number, stage: number) => (world - 1) * STAGES_PER_WORLD + stage;

/** A world's settings (worlds past the last count as the last). */
export const worldDef = (w: number): WorldDef => WORLDS[Math.min(Math.max(1, w), WORLD_COUNT) - 1];
/** A run's deck (older saves: the Vault Deck, whose bankroll carries over as theirs did). */
export const deckDef = (s: RunState): DeckDef => DECKS.find((d) => d.id === (s.deck ?? 'vault')) ?? DECKS[0];
/** A stack of chips, in whole chips of 5. */
const chips = (n: number) => Math.round(n / 5) * 5;
/** The most Trick Cards you hold in this run. */
export const handCap = (s: RunState) => deckDef(s).playerMax;

/** A run's Stake changes. */
export const runMods = (s: RunState): StakeMods => stakeMods(s.stake ?? 1);
/** A world's base bet at a Stake. */
export const baseBet = (world: number, stake = 1) => Math.round(worldDef(world).baseBet * stakeMods(stake).betScale);
/** The least a round of the run's table can be bet: the base bet, times the deck's. */
export const minBetOf = (s: RunState) => chips(baseBet(s.world, s.stake) * deckDef(s).minBet);
/** A rival's bankroll: 5, 7 or 10 base bets (a Royal Table's may be raised by the Stake). */
export function tableBankroll(world: number, stage: number, stake = 1) {
  const m = stakeMods(stake);
  return Math.round(baseBet(world, stake) * ECONOMY.tableBets[stage] * (stage === BOSS ? m.bossBankroll : 1));
}
/** The table's number across the run (Table 01–20), or 0 for a Royal Table. */
export const tableNo = (world: number, stage: number) => (stage === BOSS ? 0 : (world - 1) * (STAGES_PER_WORLD - 1) + stage + 1);
/** A table's name, the same in every language: Table 01 … Table 20, or Royal Table. */
export const tableName = (world: number, stage: number) => (stage === BOSS ? 'Royal Table' : `Table ${String(tableNo(world, stage)).padStart(2, '0')}`);
/**
 * A table condition: the rarest Trick Card dealt at a world's tables, to you and to the rival alike
 * (Diamond Stakes and up lift the rival's alone). The cards picked after a table keep to the next one's.
 */
export const tableMaxRarity = (world: number, shift = 0): Rarity => RARITIES[Math.max(0, Math.min(RARITIES.length - 1, RARITIES.indexOf(worldDef(world).maxRarity) + shift))];
/** The rarest Trick Card at the run's tables (its deck may shift it). */
export const runMaxRarity = (s: RunState): Rarity => tableMaxRarity(s.world, deckDef(s).rarityShift);
/** The Trick Cards you may be dealt at a world's tables. */
export const playerPool = (world: number, shift = 0): TrumpId[] => {
  const top = RARITIES.indexOf(tableMaxRarity(world, shift));
  return TRUMPS.filter((x) => RARITIES.indexOf(x.rarity) <= top).map((x) => x.id);
};
/** The rarest Trick Card a world's rivals may be dealt, at a Stake. */
export function rivalMaxRarity(world: number, stake = 1, shift = 0): Rarity {
  const i = RARITIES.indexOf(tableMaxRarity(world, shift)) + stakeMods(stake).rarityUp;
  return RARITIES[Math.min(RARITIES.length - 1, i)];
}
/** Every confrontation of a run: 30 (10 worlds × 3 tables). */
export const RUN_LENGTH = WORLD_COUNT * STAGES_PER_WORLD;

/** How a rival plays: his world's ways, a boss's edge, the Stake's. */
export function rivalAI(world: number, stage: number, stake = 1) {
  const w = worldDef(world);
  const m = stakeMods(stake);
  const boss = stage === BOSS;
  return {
    aggression: Math.min(0.98, w.ai.aggression + m.aggression + (boss ? BOSS_EDGE.aggression : 0)),
    peek: Math.min(1, w.ai.peek + m.peek + (boss ? BOSS_EDGE.peek : 0)),
    combo: w.ai.combo + m.combo + (boss ? m.bossCombo : 0),
    judgement: w.ai.judgement,
    /** How much more often his specialty's cards come to him. */
    focus: boss ? BOSS_EDGE.focus : FOCUS,
  };
}

/** The Trick Cards a world's rivals may be dealt: those a rival can play, up to the world's rarest (raised by the Stake). */
export function rivalPool(world: number, stake = 1, shift = 0): TrumpId[] {
  const top = RARITIES.indexOf(rivalMaxRarity(world, stake, shift));
  return RIVAL_CARDS.filter((id) => RARITIES.indexOf(rarityOf(id)) <= top);
}

/** The cards a specialty leans to (Combinations and Every Specialty lean to none: everything goes). */
export const focusCards = (sp: Specialty): TrumpId[] => (sp === 'all' || sp === 'combos' ? [] : SPECIALTY_CARDS[sp]);

export function newRun(stake = 1, deck: DeckId = 'normal'): RunState {
  const b = loadBest();
  const s: RunState = {
    world: 1,
    stage: 0,
    player: chips(ECONOMY.startBankroll * stakeMods(stake).startScale * (DECKS.find((d) => d.id === deck)?.bankScale ?? 1)),
    rival: 0,
    start: 0,
    rounds: 0,
    tricks: [],
    stash: [],
    rivalTricks: [],
    bosses: {},
    prevBest: b ? stageIndex(b.world, b.stage) : -1,
    layout: LAYOUT,
    stake,
    deck,
  };
  drawBosses(s);
  enterStage(s);
  return s;
}

/**
 * A new run's Trickster Tables, drawn all at once: a condition for every world's boss, no two alike,
 * and none the one that boss had in the run before. Every run is a new lineup.
 */
export function drawBosses(s: RunState) {
  const hist = loadHist();
  s.bosses = {};
  s.pure = {};
  for (let w = 1; w <= WORLD_COUNT; w++) {
    const rule = pickBossRule(Object.values(s.bosses), hist[w]);
    s.bosses[w] = rule;
    if (rule === 'pureDeck') s.pure[w] = pickPure(s, w);
  }
  saveHist({ ...s.bosses });
}

/** Pure Deck: the rarity or category a world's boss keeps the Trick Cards to (no rarity above what the world's rivals may get). */
function pickPure(s: RunState, world: number): PureFilter {
  const top = RARITIES.indexOf(tableMaxRarity(world, deckDef(s).rarityShift));
  const fits = PURE_FILTERS.filter((f) => !isRarity(f) || RARITIES.indexOf(f) <= top);
  return fits[rand(fits.length)];
}

/** Sets the rival's bankroll for the table the run is on (yours carries over). */
export function enterStage(s: RunState) {
  // a run saved before the lineup was drawn up front: its world's condition is drawn now
  if (!s.bosses[s.world]) {
    const rule = pickBossRule(Object.values(s.bosses), loadHist()[s.world]);
    s.bosses[s.world] = rule;
    if (rule === 'pureDeck') s.pure = { ...s.pure, [s.world]: pickPure(s, s.world) };
  }
  // the world's stage rivals, different every run
  if (!s.rivals?.[s.world]) {
    const pool = [...RIVALS];
    const three: string[] = [];
    while (three.length < STAGES_PER_WORLD - 1) three.push(pool.splice(rand(pool.length), 1)[0]);
    s.rivals = { ...s.rivals, [s.world]: three };
  }
  s.start = tableBankroll(s.world, s.stage, s.stake);
  s.rival = s.start;
  // every table starts you with the rival's chips (times the deck's), unless the deck carries your bankroll over
  const dk = deckDef(s);
  if (!dk.carryBankroll) s.player = chips(s.start * stakeMods(s.stake ?? 1).startScale * dk.bankScale);
  s.rounds = 0;
  s.rivalTricks = [];
}

/**
 * The run as it stands if the round being played were lost: the stacks after the wager, and the
 * wager already the rival's. It is what is saved while a round is on, so closing or reloading the
 * page mid-round can't take a bad round back (nor the Trick Cards played in it).
 */
export function forfeit(s: RunState, stack: number, wager: number, tricks: TrumpId[], rivalTricks: TrumpId[]): RunState {
  return { ...s, player: stack, rival: s.rival + wager, tricks: [...tricks], stash: [...s.stash], rivalTricks: [...rivalTricks] };
}

/** A saved stage that was already decided (the page closed on its last round): won, lost, or still on. */
export const decided = (s: RunState): 'won' | 'lost' | null => (s.player < MIN_BET ? 'lost' : s.rival < MIN_BET ? 'won' : null);

/** Moves the run on after a table was won: the next table, the next world, or (The Joker beaten) the end. */
export function advance(s: RunState) {
  if (s.stage === BOSS && s.world >= WORLD_COUNT) {
    s.done = true;
    return;
  }
  s.stage++;
  if (s.stage >= STAGES_PER_WORLD) {
    s.stage = 0;
    s.world++;
  }
  enterStage(s);
}

export const isBoss = (s: RunState) => s.stage === BOSS;
export const bossRule = (s: RunState): BossRule | null => (isBoss(s) ? s.bosses[s.world] : null);
/** A place in the run, for records: Table 07, or World 04's Royal Table, or the run won. */
export const stageLabel = (world: number, stage: number) =>
  world > WORLD_COUNT ? t('run.won') : stage === BOSS ? t('run.royalOf', { w: String(world).padStart(2, '0') }) : tableName(world, stage);

/**
 * A booster pack, after a Royal Table: `n` (three) different high-rarity Trick Cards (Rare or better),
 * each rolled on BOOSTER's odds, which climb with the world. The boss's prize: it is not held to the
 * next table's rarest.
 */
export function boosterPack(world: number, n = 3): TrumpId[] {
  const lift = BOOSTER.worldLift * (Math.min(Math.max(1, world), WORLD_COUNT) - 1);
  const out: TrumpId[] = [];
  const last = BOOSTER.slots.length - 1;
  for (let i = 0; i < n; i++) {
    // the last card of the pack rolls on the last slot's odds, the others on the earlier slots'
    const [rare, epic, legendary] = BOOSTER.slots[i === n - 1 ? last : Math.min(i, last - 1)];
    const odds: [Rarity, number][] = [
      ['rare', Math.max(0, rare - lift)],
      ['epic', epic + lift / 2],
      ['legendary', legendary + lift / 2],
    ];
    let x = Math.random() * odds.reduce((a, [, w]) => a + w, 0);
    let rarity: Rarity = 'legendary';
    for (const [r, w] of odds) {
      x -= w;
      if (x < 0) {
        rarity = r;
        break;
      }
    }
    const pool = TRUMPS.filter((tr) => tr.rarity === rarity && !out.includes(tr.id));
    out.push(pool[rand(pool.length)].id);
  }
  return out;
}

/** `n` different Trick Cards out of `pool`, drawn by their deal weight (the commoner the likelier). */
function drawCards(pool: TrumpId[], n: number): TrumpId[] {
  const out: TrumpId[] = [];
  while (out.length < n && out.length < pool.length) {
    const left = pool.filter((id) => !out.includes(id));
    let r = Math.random() * left.reduce((a, id) => a + dealWeight(id), 0);
    let pick = left[left.length - 1];
    for (const id of left) {
      r -= dealWeight(id);
      if (r < 0) {
        pick = id;
        break;
      }
    }
    out.push(pick);
  }
  return out;
}

/** The categories of the three booster packs offered after an ordinary table: different, drawn at random. */
export function boosterCategories(n = 3): Category[] {
  const pool = [...CATEGORIES];
  const out: Category[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(rand(pool.length), 1)[0]);
  return out;
}

/** A category's booster pack after an ordinary table: `n` different Trick Cards of it, Common to Rare. */
export function categoryPack(cat: Category, n = 3): TrumpId[] {
  const top = RARITIES.indexOf(BOOSTER.tableMax);
  return drawCards(
    TRUMPS.filter((tr) => tr.category === cat && RARITIES.indexOf(tr.rarity) <= top).map((tr) => tr.id),
    n,
  );
}

/** A deck in words, aspect by aspect: what it does to your bankroll, your Trick Cards, the rival and the table. */
export function deckLines(d: DeckDef) {
  const pct = (x: number) => Math.round(Math.abs(x - 1) * 100);
  const bank = d.carryBankroll
    ? t('deck.bank.carry', { n: money(chips(ECONOMY.startBankroll * d.bankScale)) })
    : d.bankScale > 1
      ? t('deck.bank.more', { p: pct(d.bankScale) })
      : d.bankScale < 1
        ? t('deck.bank.less', { p: pct(d.bankScale) })
        : t('deck.bank.level');
  const tricks = [t('deck.tricks.n', { n: d.playerMax })];
  if (d.rewardPlus) tricks.push(t('deck.tricks.pick', { n: BASE_STAKE.rewardChoices + d.rewardPlus }));
  if (d.bonusPlus) tricks.push(t('deck.tricks.bonus', { p: Math.round((BASE_STAKE.playerBonus + d.bonusPlus) * 100) }));
  const rival = [t('deck.rival.n', { n: d.rivalMax })];
  if (d.rivalCombo) rival.push(t('deck.rival.combo'));
  if (d.rivalExtra) rival.push(t('deck.rival.extra'));
  const table: string[] = [];
  if (d.roulette) table.push(t('deck.table.roulette'));
  if (d.minBet !== 1) table.push(d.minBet === 2 ? t('deck.table.double') : t('deck.table.minBet', { n: d.minBet }));
  if (d.tiesToRival) table.push(t('deck.table.ties'));
  if (d.rarityShift) table.push(t(d.rarityShift > 0 ? 'deck.table.rarer' : 'deck.table.commoner'));
  // each line starts with a capital, whichever part comes first
  const line = (xs: string[]) => xs.join(' · ').replace(/^./, (c) => c.toUpperCase());
  return { bank, tricks: line(tricks), rival: line(rival), table: table.length ? line(table) : t('deck.table.std') };
}

/**
 * A Free Battle: one duel, outside any run. Both sides get the stack of a run's stage
 * (3,000–5,000) that only lives for this duel; the rival is drawn at random and starts with no
 * Trick Cards, like you.
 */
export function freeDuel(): RunState {
  const start = freeStack();
  return { world: 1, stage: 0, player: start, rival: start, start, rounds: 0, tricks: [], stash: [], rivalTricks: [], bosses: {}, prevBest: -1, foe: RIVALS[rand(RIVALS.length)] };
}

// ---------------------------------------------------------------- the rivals and the worlds
const RIVALS = [
  'Lucky Lou',
  'Velvet Vera',
  'Dice Dimitri',
  'Slick Nico',
  'Madame Rosa',
  'Count Ferro',
  'Jade Lin',
  'Big Sal',
  'Silent Otto',
  'Ruby Fox',
  'Ace Marlow',
  'Nina Brava',
  'Tex Calloway',
  'Duchess Ivy',
  'Ozzy Quill',
  'Mara Sterling',
  'Rico Vance',
  'Lady Margo',
  'Felix Dorn',
  'Sasha Blue',
  'Vic Romano',
  'Ines Faro',
];
/** Hue of the world's hall on the map. */
export const worldColor = (w: number) => worldDef(w).color;

/** A run's rival for a stage: drawn for the run (older saves fall back to the fixed lineup); a boss is the world's. */
export function rivalOf(s: RunState, world: number, stage: number) {
  return stage === BOSS ? rivalName(world, stage) : (s.rivals?.[world]?.[stage] ?? rivalName(world, stage));
}

/**
 * Every Royal Table is a Trickster Table: the table itself plays a trick, an effect or condition
 * drawn at random for each boss fight (BOSS_RULES). The name, the same in every language.
 */
export const TRICKSTER_TABLE = 'Trickster Table';

/** A Royal Table's Trickster Table effect, by name (Pure Deck says which cards). */
/** Who a world's boss is, under the name on its title card (Host of The Lounge). */
export const bossEpithet = (world: number) => t(`boss.epithet.${world}`);

export function bossTitle(s: RunState, world = s.world) {
  const rule = s.bosses[world];
  const f = s.pure?.[world];
  return rule === 'pureDeck' && f ? t('boss.pureDeck', { what: t(isRarity(f) ? `rar.${f}` : `cat.${f}`) }) : t(`boss.${rule}`);
}

/** What a Royal Table's Trickster Table effect does. */
export function bossText(s: RunState, world = s.world) {
  const rule = s.bosses[world];
  const f = s.pure?.[world];
  return rule === 'pureDeck' && f
    ? t('boss.pureDeck.d', { what: t(isRarity(f) ? `rar.${f}` : `cat.${f}`), kind: t(isRarity(f) ? 'boss.kindRarity' : 'boss.kindCategory') })
    : t(`boss.${rule}.d`);
}

/** A rival's name: a Royal Table's is its world's boss; a table's (older saves) a fixed lineup. */
export function rivalName(world: number, stage: number) {
  if (stage === BOSS) return worldDef(world).boss;
  return RIVALS[(world * 3 + stage * 5 + world * stage) % RIVALS.length];
}

/** The world's hall, the same in every language. */
export const worldName = (w: number) => worldDef(w).hall;

// ---------------------------------------------------------------- Stakes
const STAKES_KEY = 'tbj.stakes.v1';

export interface StakesState {
  /** The highest Stake that can be chosen (1 Bronze … 8 Joker's). */
  unlocked: number;
  /** The Stakes a run has been won at. */
  won: number[];
}

export function loadStakes(): StakesState {
  try {
    const raw = localStorage.getItem(STAKES_KEY);
    if (raw) {
      const p = JSON.parse(raw) as StakesState;
      return { unlocked: Math.min(STAKES.length, Math.max(1, p.unlocked ?? 1)), won: p.won ?? [] };
    }
  } catch {
    /* ignore */
  }
  return { unlocked: 1, won: [] };
}

/** A run is won at `stake`: it is marked, and the next Stake opens. True when a new Stake opened. */
export function winStake(stake: number): boolean {
  const st = loadStakes();
  const opened = stake + 1 <= STAKES.length && stake + 1 > st.unlocked;
  if (!st.won.includes(stake)) st.won.push(stake);
  st.unlocked = Math.min(STAKES.length, Math.max(st.unlocked, stake + 1));
  try {
    localStorage.setItem(STAKES_KEY, JSON.stringify(st));
  } catch {
    /* ignore */
  }
  return opened;
}

// ---------------------------------------------------------------- storage
export function loadRun(): RunState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as RunState;
    if (s.stake === undefined) {
      // saved before the ten halls: the run goes on at Bronze, your chips kept (at least the
      // starting bankroll), and the table it was on starts again with its rival's new bankroll
      s.stake = 1;
      s.deck = 'vault';
      s.layout = LAYOUT;
      s.world = Math.min(s.world, WORLD_COUNT);
      s.stage = Math.min(s.stage, BOSS);
      s.player = Math.max(s.player, ECONOMY.startBankroll);
      enterStage(s);
      saveRun(s);
    }
    if (s.layout !== LAYOUT) {
      // saved with three stages and a boss: two stages cleared (or the boss reached) means the boss now
      const was = s.stage;
      s.stage = Math.min(s.stage, BOSS);
      s.layout = LAYOUT;
      if (s.stage === BOSS && was !== 3) enterStage(s);
      const b = loadBest();
      s.prevBest = b ? stageIndex(b.world, b.stage) : -1;
      saveRun(s);
    }
    return s;
  } catch {
    return null;
  }
}

export function saveRun(s: RunState | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function loadBest(): Best | null {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return null;
    const b = JSON.parse(raw) as Best;
    // a record from the three-stages-and-a-boss days: the third battle or further is the boss now
    if (b.layout !== LAYOUT) b.stage = Math.min(b.stage, BOSS);
    return b;
  } catch {
    return null;
  }
}

/** Keeps the furthest stage ever reached; true when this one is a new record. */
export function recordBest(world: number, stage: number): boolean {
  const b = loadBest();
  if (b && stageIndex(b.world, b.stage) >= stageIndex(world, stage)) return false;
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify({ world, stage, layout: LAYOUT }));
  } catch {
    /* ignore */
  }
  return true;
}

addStrings(
  {
    'run.title': 'TRICKSTER RUN',
    'run.tag': 'Roguelite: ten halls of the casino, three tables each',
    'run.boss': 'BOSS',
    'run.world': 'WORLD {n}',
    'run.royalOf': 'World {w} Royal Table',
    'run.won': 'The Joker beaten',
    'run.progress': 'Battle {i} of {n}',
    'run.maxRarity': 'Up to {r}',
    'run.baseBet': 'Minimum bet {n}',
    'run.minBet': 'The least you can bet at this table is {n}',
    'run.wonTitle': 'RUN COMPLETE',
    'run.wonSub': 'The Joker has fallen. The casino is yours.',
    'run.wonStake': 'Won at {name}',
    'run.newStake': 'New: {name} unlocked',
    'run.chipsLeft': 'Chips left: {n}',
    'run.chooseStake': 'CHOOSE YOUR STAKES',
    'run.chooseDeck': 'CHOOSE YOUR DECK',
    'deck.box.grade': 'Casino quality playing cards',
    'deck.box.seal': 'Shuffled · Sealed · Dealt',
    'run.deckSub': 'Every deck plays the run its own way. Its back is the one the cards wear at your tables.',
    'run.stakes': 'Stakes',
    'deck.vault': 'Vault Deck',
    'deck.normal': 'Normal Deck',
    'deck.normal.d': 'The game as it is: no effects.',
    'deck.none': 'No effects: the game as it is',
    'deck.diff.1': 'Easy',
    'deck.diff.2': 'Normal',
    'deck.diff.3': 'Challenging',
    'deck.diff.4': 'Hard',
    'deck.diff.5': 'Very Hard',
    'deck.aspect.bank': 'Bankroll',
    'deck.aspect.tricks': 'Trick Cards',
    'deck.aspect.rival': 'Rival',
    'deck.aspect.table': 'Table',
    'deck.bank.carry': 'Carries over from table to table, starting at {n}',
    'deck.bank.level': 'Every table starts you with as many chips as the rival',
    'deck.tricks.n': 'You hold up to {n}',
    'deck.rival.n': 'Holds up to {n} Trick Cards',
    'deck.table.std': 'Standard tables',
    'deck.table.roulette': 'The Lucky Roulette spins every round',
    'deck.bank.more': 'Every table starts you with {p}% more chips than the rival',
    'deck.bank.less': 'Every table starts you with {p}% fewer chips than the rival',
    'deck.tricks.pick': '{n} to pick from after a table',
    'deck.tricks.bonus': 'a hit turns up a bonus card {p}% of the time',
    'deck.rival.combo': 'plays one more a turn',
    'deck.rival.extra': 'gets one extra every round',
    'deck.table.double': 'The minimum bet is doubled',
    'deck.table.minBet': 'Minimum bet ×{n}',
    'deck.table.ties': 'ties go to the rival',
    'deck.table.rarer': 'Trick Cards one rarity higher, for both sides',
    'deck.table.commoner': 'Trick Cards one rarity lower, for both sides',
    'run.bossKicker': 'World {w} · Royal Table',
    'boss.epithet.1': 'Host of The Lounge',
    'boss.epithet.2': 'Sentinel of The Silver Room',
    'boss.epithet.3': 'Enforcer of The Crimson Room',
    'boss.epithet.4': 'Seer of The Emerald Club',
    'boss.epithet.5': 'Treasurer of The Golden Hall',
    'boss.epithet.6': 'Shadow of The Obsidian Club',
    'boss.epithet.7': 'Lawmaker of The Sapphire Suite',
    'boss.epithet.8': 'Champion of The Platinum Club',
    'boss.epithet.9': 'Sovereign of The Diamond Palace',
    'boss.epithet.10': "King of The Joker's Court",
    'bp.title': 'Booster Pack',
    'bp.booster': 'BOOSTER',
    'bp.sub': '{n} Rare+ Trick Cards',
    'bp.catSub': '{n} Trick Cards · up to Rare',
    'bp.pickTitle': 'Choose a Booster',
    'bp.pickHint': 'Each pack holds one kind of Trick Card',
    'bp.open': 'Open it',
    'bp.swipe': 'Swipe across the top of the pack to open it',
    'bp.choose': 'Choose one Trick Card for your hand',
    'bp.take': 'Take it',
    'bp.skip': 'Keep my hand as it is',
    'bp.back': 'Choose another card',
    'bp.discard': 'Your hand is full: tap one of your cards to discard it',
    'bp.hand': 'Your hand',
    'bp.room': '{name} goes into your hand',
    'bp.full': 'Your hand is full: taking {name} discards one of yours',
    'bp.added': '{name} joins your hand',
    'bp.swapped': '{name} takes the place of {old}',
    'deck.vault.d': 'Your bankroll carries over from 5,000; you hold four Trick Cards, the rivals six; the minimum bet is doubled.',
    'deck.tight': 'Tight Deck',
    'deck.tight.d': 'Half again the chips; you hold three Trick Cards, from four choices; the rival gets one more a round; rarer cards.',
    'deck.rival': "Rival's Deck",
    'deck.rival.d': 'A fifth fewer chips; you hold seven Trick Cards, the rivals ten; ties go to the rival.',
    'deck.roulette': 'Roulette Deck',
    'deck.roulette.d': 'A quarter more chips; bonus cards more often; the rival plays one more a turn; the Lucky Roulette every round.',
    'run.chooseSub': 'Win a run to open the next Stake. Each keeps everything of the Stakes below it.',
    'run.start': 'START RUN',
    'run.worldBoss': 'Royal Table: {boss}',
    'run.tapGo': 'Tap to begin',
    'run.rivalEdge': '{name} takes {n} more',
    'run.yourEdge': 'You take {n} more',
    'diff.beginner': 'Beginner',
    'diff.easy': 'Easy',
    'diff.normal': 'Normal',
    'diff.intermediate': 'Intermediate',
    'diff.challenging': 'Challenging',
    'diff.hard': 'Hard',
    'diff.veryHard': 'Very Hard',
    'diff.expert': 'Expert',
    'diff.master': 'Master',
    'diff.nightmare': 'Nightmare',
    'spec.manipulation': 'Basic manipulation',
    'spec.defense': 'Defense and protection',
    'spec.attack': 'Attacks and sabotage',
    'spec.intel': 'Information and prediction',
    'spec.betting': 'Bet manipulation',
    'spec.theft': 'Theft and nullifying cards',
    'spec.rules': 'Changing the rules',
    'spec.combos': 'Trick Card combinations',
    'spec.impact': 'High-impact effects',
    'spec.all': 'Every specialty',
    'stake.1': 'The standard run',
    'stake.2': 'Smarter dealers: bolder, and they read the deck more often',
    'stake.3': 'Higher stakes: base bets and bankrolls ×1.5',
    'stake.4': 'Fewer rewards: two Trick Cards to choose from',
    'stake.5': 'Stronger rival Trick Cards: one rarity higher',
    'stake.6': 'Mightier bosses: bigger bankrolls, an extra Trick Card every round, one more a turn',
    'stake.7': 'Scarce resources: 40% fewer starting chips, half the bonus Trick Cards',
    'stake.8': 'Everything at its hardest: base bets ×2, bosses ×2, dealers at their sharpest',
    'run.stage': 'STAGE {s}',
    'run.play': 'PLAY',
    'run.fight': 'FIGHT',
    'run.back': 'BACK',
    'run.abandon': 'Abandon run',
    'run.abandonSure': 'Tap again to abandon',
    'run.best': 'Best: {s}',
    'run.noBest': 'No record yet',
    'run.stacks': 'You {a} · Rival {b}',
    'run.win': 'Take all of the rival’s chips',
    'run.yourTricks': 'Your Trick Cards',
    'run.none': 'none yet',
    'run.rival': 'RIVAL',
    'run.clear': 'TABLE WON',
    'run.cleared': 'CLEARED',
    'run.bossDown': 'ROYAL TABLE WON',
    'run.pick': 'Pick a Trick Card to take with you',
    'run.handFull': 'Your hand is full (five Trick Cards): play some first',
    'run.skip': 'SKIP',
    'run.pickTitle': 'PICK A TRICK CARD!',
    'run.pickHint': 'Tap a card: it joins the Trick Cards you carry to the next table',
    'run.memorize': 'Remember them: they turn over and get shuffled',
    'run.shuffling': 'Shuffling…',
    'run.pickNow': 'Pick a card!',
    'run.youGot': 'You got {name}',
    'run.continue': 'CONTINUE',
    'run.take': 'TAKE IT',
    'run.reroll': 'SHUFFLE',
    'run.over': 'RUN OVER',
    'run.reached': 'You reached {s}',
    'run.newBest': 'NEW RECORD!',
    'run.reset': 'Back to the start: World 1, stage 1-1, every stage locked again.',
    'run.lostHand': 'The {n} Trick Cards in your hand are lost.',
    'run.lostOne': 'The Trick Card in your hand is lost.',
    'run.lostNone': 'You start again with an empty hand.',
    'run.again': 'NEW RUN',
    'run.toTitle': 'TITLE',
    'run.bossFight': 'ROYAL TABLE',
    'run.moves': 'MOVES {n}',
    'run.noMoves': 'No moves left: stand',
    'run.broke': 'Out of chips',
    'free.title': 'TRICKSTER BLACKJACK',
    'free.tag': 'Free Battle: one duel against a rival',
    'free.label': 'FREE',
    'free.battle': 'FREE BATTLE',
    'free.win': 'VICTORY',
    'free.lose': 'DEFEAT',
    'free.beat': 'You took all of {name}’s chips',
    'free.lost': '{name} took all of your chips',
    'free.again': 'PLAY AGAIN',
    'free.menu': 'MENU',
    'boss.blind': 'Blind Table',
    'boss.blind.d': 'You and the rival play with every card face down.',
    'boss.shortHands': 'Short Hands',
    'boss.shortHands.d': 'Each side holds three Trick Cards at most.',
    'boss.hiddenRival': 'Hidden Rival',
    'boss.hiddenRival.d': "Every card of the rival's stays hidden until the end of the round.",
    'boss.fewMoves': 'Counted Moves',
    'boss.fewMoves.d': 'Only three moves a round: every hit and every Trick Card counts.',
    'boss.sealed': 'Sealed Deck',
    'boss.sealed.d': 'No new Trick Cards in this fight: only the ones you carry.',
    'boss.lowLine': 'Low Line',
    'boss.lowLine.d': 'Every round starts with the target at 17.',
    'boss.tiesToRival': "Rival's Favor",
    'boss.tiesToRival.d': 'Ties go to the rival.',
    'boss.twoDecks': 'Two Decks',
    'boss.twoDecks.d': 'Played with two decks: 22 cards, every number twice.',
    'boss.threeDecks': 'Three Decks',
    'boss.threeDecks.d': 'Played with three decks: 33 cards, every number three times.',
    'boss.darkDraw': 'Dark Draw',
    'boss.darkDraw.d': 'After the deal, every card you or the rival draw comes face down until the end of the round.',
    'boss.luckyRoulette': 'Lucky Roulette',
    'boss.luckyRoulette.d': 'Every round a slot machine picks a Trick Card effect, then a roulette decides whether it works for you or for the rival.',
    'boss.pureDeck': 'Pure Deck: {what}',
    'boss.pureDeck.d': 'Only {what} Trick Cards are dealt in this fight, to you and to the rival.',
    'boss.kindRarity': 'rarity',
    'boss.kindCategory': 'category',
  },
  {
    'run.title': 'JORNADA TRICKSTER',
    'run.tag': 'Roguelite: dez salões do cassino, três mesas cada',
    'run.boss': 'CHEFE',
    'run.world': 'MUNDO {n}',
    'run.royalOf': 'Royal Table do Mundo {w}',
    'run.won': 'O Joker vencido',
    'run.progress': 'Batalha {i} de {n}',
    'run.maxRarity': 'Até {r}',
    'run.baseBet': 'Aposta mínima {n}',
    'run.minBet': 'A aposta mínima nesta mesa é {n}',
    'run.wonTitle': 'JORNADA CONCLUÍDA',
    'run.wonSub': 'O Joker caiu. O cassino é seu.',
    'run.wonStake': 'Vencida em {name}',
    'run.newStake': 'Novo: {name} desbloqueado',
    'run.chipsLeft': 'Fichas restantes: {n}',
    'run.chooseStake': 'ESCOLHA SEUS STAKES',
    'run.chooseDeck': 'ESCOLHA SEU BARALHO',
    'deck.box.grade': 'Cartas de qualidade cassino',
    'deck.box.seal': 'Embaralhado · Lacrado · Servido',
    'run.deckSub': 'Cada baralho muda a jornada do seu jeito. O verso dele é o das cartas nas suas mesas.',
    'run.stakes': 'Stakes',
    'deck.vault': 'Baralho do Cofre',
    'deck.normal': 'Baralho Normal',
    'deck.normal.d': 'O jogo como ele é: sem efeitos.',
    'deck.none': 'Sem efeitos: o jogo como ele é',
    'deck.diff.1': 'Fácil',
    'deck.diff.2': 'Normal',
    'deck.diff.3': 'Desafiador',
    'deck.diff.4': 'Difícil',
    'deck.diff.5': 'Muito Difícil',
    'deck.aspect.bank': 'Banco',
    'deck.aspect.tricks': 'Trick Cards',
    'deck.aspect.rival': 'Rival',
    'deck.aspect.table': 'Mesa',
    'deck.bank.carry': 'Passa de mesa em mesa, começando com {n}',
    'deck.bank.level': 'Cada mesa começa com você tendo as mesmas fichas do rival',
    'deck.tricks.n': 'Você segura até {n}',
    'deck.rival.n': 'Segura até {n} Trick Cards',
    'deck.table.std': 'Mesas normais',
    'deck.table.roulette': 'A Lucky Roulette gira a cada rodada',
    'deck.bank.more': 'Cada mesa começa com você tendo {p}% mais fichas que o rival',
    'deck.bank.less': 'Cada mesa começa com você tendo {p}% menos fichas que o rival',
    'deck.tricks.pick': '{n} para escolher após cada mesa',
    'deck.tricks.bonus': 'carta bônus ao pedir em {p}% das vezes',
    'deck.rival.combo': 'joga uma a mais por vez',
    'deck.rival.extra': 'ganha uma extra a cada rodada',
    'deck.table.double': 'A aposta mínima dobra',
    'deck.table.minBet': 'Aposta mínima ×{n}',
    'deck.table.ties': 'empates ficam com o rival',
    'deck.table.rarer': 'Trick Cards um nível mais raras, para os dois',
    'deck.table.commoner': 'Trick Cards um nível menos raras, para os dois',
    'run.bossKicker': 'Mundo {w} · Royal Table',
    'boss.epithet.1': 'Anfitrião do Lounge',
    'boss.epithet.2': 'Sentinela da Silver Room',
    'boss.epithet.3': 'Executor da Crimson Room',
    'boss.epithet.4': 'Vidente do Emerald Club',
    'boss.epithet.5': 'Tesoureiro do Golden Hall',
    'boss.epithet.6': 'Sombra do Obsidian Club',
    'boss.epithet.7': 'Legislador da Sapphire Suite',
    'boss.epithet.8': 'Campeão do Platinum Club',
    'boss.epithet.9': 'Soberano do Diamond Palace',
    'boss.epithet.10': "Rei da Joker's Court",
    'bp.title': 'Pacote Booster',
    'bp.booster': 'BOOSTER',
    'bp.sub': '{n} Trick Cards Raras+',
    'bp.catSub': '{n} Trick Cards · até Rara',
    'bp.pickTitle': 'Escolha um Booster',
    'bp.pickHint': 'Cada pacote traz um tipo de Trick Card',
    'bp.open': 'Abrir',
    'bp.swipe': 'Deslize pelo topo do pacote para abrir',
    'bp.choose': 'Escolha uma Trick Card para a sua mão',
    'bp.take': 'Pegar',
    'bp.skip': 'Manter minha mão como está',
    'bp.back': 'Escolher outra carta',
    'bp.discard': 'Sua mão está cheia: toque numa das suas cartas para descartá-la',
    'bp.hand': 'Sua mão',
    'bp.room': '{name} vai para a sua mão',
    'bp.full': 'Sua mão está cheia: pegar {name} descarta uma das suas',
    'bp.added': '{name} entrou na sua mão',
    'bp.swapped': '{name} entrou no lugar de {old}',
    'deck.vault.d': 'Seu banco passa de mesa em mesa, a partir de 5.000; você segura quatro Trick Cards, os rivais seis; a aposta mínima dobra.',
    'deck.tight': 'Baralho Apertado',
    'deck.tight.d': 'Metade a mais de fichas; você segura três Trick Cards, entre quatro opções; o rival ganha uma a mais por rodada; cartas mais raras.',
    'deck.rival': 'Baralho do Rival',
    'deck.rival.d': 'Um quinto a menos de fichas; você segura sete Trick Cards, os rivais dez; empates ficam com o rival.',
    'deck.roulette': 'Baralho da Roleta',
    'deck.roulette.d': 'Um quarto a mais de fichas; cartas bônus com mais frequência; o rival joga uma a mais por vez; a Lucky Roulette a cada rodada.',
    'run.chooseSub': 'Vença uma jornada para abrir o próximo Stake. Cada um mantém tudo dos Stakes abaixo dele.',
    'run.start': 'COMEÇAR',
    'run.worldBoss': 'Royal Table: {boss}',
    'run.tapGo': 'Toque para começar',
    'run.rivalEdge': '{name} leva {n} a mais',
    'run.yourEdge': 'Você leva {n} a mais',
    'diff.beginner': 'Iniciante',
    'diff.easy': 'Fácil',
    'diff.normal': 'Normal',
    'diff.intermediate': 'Intermediário',
    'diff.challenging': 'Desafiador',
    'diff.hard': 'Difícil',
    'diff.veryHard': 'Muito Difícil',
    'diff.expert': 'Especialista',
    'diff.master': 'Mestre',
    'diff.nightmare': 'Pesadelo',
    'spec.manipulation': 'Manipulação básica',
    'spec.defense': 'Defesa e proteção',
    'spec.attack': 'Ataques e sabotagem',
    'spec.intel': 'Informações e previsão',
    'spec.betting': 'Manipulação de apostas',
    'spec.theft': 'Roubo e anulação de cartas',
    'spec.rules': 'Alteração das regras',
    'spec.combos': 'Combinações de Trick Cards',
    'spec.impact': 'Efeitos de alto impacto',
    'spec.all': 'Todas as especialidades',
    'stake.1': 'A jornada padrão',
    'stake.2': 'Dealers mais inteligentes: mais ousados, e leem o baralho mais vezes',
    'stake.3': 'Apostas mais altas: apostas-base e bancas ×1,5',
    'stake.4': 'Menos recompensas: duas Trick Cards para escolher',
    'stake.5': 'Trick Cards rivais superiores: uma raridade acima',
    'stake.6': 'Chefes mais poderosos: bancas maiores, uma Trick Card a mais por rodada, uma jogada a mais por turno',
    'stake.7': 'Recursos escassos: 40% menos fichas iniciais, metade das Trick Cards bônus',
    'stake.8': 'Tudo no máximo: apostas-base ×2, chefes ×2, dealers no auge',
    'run.stage': 'FASE {s}',
    'run.play': 'JOGAR',
    'run.fight': 'LUTAR',
    'run.back': 'VOLTAR',
    'run.abandon': 'Abandonar jornada',
    'run.abandonSure': 'Toque de novo para abandonar',
    'run.best': 'Recorde: {s}',
    'run.noBest': 'Ainda sem recorde',
    'run.stacks': 'Você {a} · Rival {b}',
    'run.win': 'Ganhe todas as fichas do rival',
    'run.yourTricks': 'Suas Trick Cards',
    'run.none': 'nenhuma ainda',
    'run.rival': 'RIVAL',
    'run.clear': 'MESA VENCIDA',
    'run.cleared': 'VENCIDA',
    'run.bossDown': 'ROYAL TABLE VENCIDA',
    'run.pick': 'Escolha uma Trick Card para levar com você',
    'run.handFull': 'Sua mão está cheia (cinco Trick Cards): use alguma antes',
    'run.skip': 'PULAR',
    'run.pickTitle': 'ESCOLHA UMA TRICK CARD!',
    'run.pickHint': 'Toque numa carta: ela se soma às Trick Cards que você leva para a próxima mesa',
    'run.memorize': 'Memorize: elas vão virar e ser embaralhadas',
    'run.shuffling': 'Embaralhando…',
    'run.pickNow': 'Escolha uma carta!',
    'run.youGot': 'Você ganhou {name}',
    'run.continue': 'CONTINUAR',
    'run.take': 'PEGAR',
    'run.reroll': 'TROCAR',
    'run.over': 'FIM DA JORNADA',
    'run.reached': 'Você chegou a {s}',
    'run.newBest': 'NOVO RECORDE!',
    'run.reset': 'De volta ao começo: Mundo 1, fase 1-1, todas as fases trancadas de novo.',
    'run.lostHand': 'As {n} Trick Cards da sua mão foram perdidas.',
    'run.lostOne': 'A Trick Card da sua mão foi perdida.',
    'run.lostNone': 'Você recomeça com a mão vazia.',
    'run.again': 'NOVA JORNADA',
    'run.toTitle': 'INÍCIO',
    'run.bossFight': 'ROYAL TABLE',
    'run.moves': 'JOGADAS {n}',
    'run.noMoves': 'Sem jogadas: pare',
    'run.broke': 'Sem fichas',
    'free.title': 'TRICKSTER BLACKJACK',
    'free.tag': 'Batalha livre: um duelo contra um rival',
    'free.label': 'LIVRE',
    'free.battle': 'BATALHA LIVRE',
    'free.win': 'VITÓRIA',
    'free.lose': 'DERROTA',
    'free.beat': 'Você ganhou todas as fichas de {name}',
    'free.lost': '{name} ganhou todas as suas fichas',
    'free.again': 'JOGAR DE NOVO',
    'free.menu': 'MENU',
    'boss.blind': 'Mesa às Cegas',
    'boss.blind.d': 'Você e o rival jogam com todas as cartas viradas para baixo.',
    'boss.shortHands': 'Mão Curta',
    'boss.shortHands.d': 'Cada lado segura no máximo três Trick Cards.',
    'boss.hiddenRival': 'Rival Oculto',
    'boss.hiddenRival.d': 'Todas as cartas do rival ficam ocultas até o fim da rodada.',
    'boss.fewMoves': 'Jogadas Contadas',
    'boss.fewMoves.d': 'Só três jogadas por rodada: cada carta pedida e cada Trick Card contam.',
    'boss.sealed': 'Baralho Lacrado',
    'boss.sealed.d': 'Nenhuma Trick Card nova nesta luta: só as que você já tem.',
    'boss.lowLine': 'Linha Baixa',
    'boss.lowLine.d': 'Toda rodada começa com o alvo em 17.',
    'boss.tiesToRival': 'Favor do Rival',
    'boss.tiesToRival.d': 'Empates ficam com o rival.',
    'boss.twoDecks': 'Dois Baralhos',
    'boss.twoDecks.d': 'Jogada com dois baralhos: 22 cartas, cada número duas vezes.',
    'boss.threeDecks': 'Três Baralhos',
    'boss.threeDecks.d': 'Jogada com três baralhos: 33 cartas, cada número três vezes.',
    'boss.darkDraw': 'Compra às Escuras',
    'boss.darkDraw.d': 'Depois da distribuição, toda carta que você ou o rival compram vem virada para baixo até o fim da rodada.',
    'boss.luckyRoulette': 'Lucky Roulette',
    'boss.luckyRoulette.d': 'A cada rodada, uma slot machine sorteia o efeito de uma Trick Card e uma roleta decide se ele vale para você ou para o rival.',
    'boss.pureDeck': 'Baralho Puro: {what}',
    'boss.pureDeck.d': 'Nesta luta só saem Trick Cards de {kind} {what}, para você e para o rival.',
    'boss.kindRarity': 'raridade',
    'boss.kindCategory': 'categoria',
  },
);
