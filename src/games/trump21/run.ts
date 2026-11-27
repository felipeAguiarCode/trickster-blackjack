import { addStrings, t } from '../../core/i18n';
import { dealWeight, RARITIES, TRUMPS, type Category, type Rarity, type TrumpId } from './rules';

/**
 * Trickster Run: a roguelite climb. Every world is three battles: two stages and a boss on the
 * third (stage index 0, 1; 2 the boss): 1-1, 1-2, 1-BOSS, 2-1, 2-2, 2-BOSS…
 * A stage is a duel of chip stacks: both sides start with 3,000–5,000 chips (a boss, 10,000) and
 * the stage is over when one side can't bet any more (under 5 chips): take the rival's stack and
 * you go on, lose yours and the run is over, back to World 1. The Trick Cards in your hand go with
 * you from stage to stage, and every stage won lets you pick one more. Every boss fight has a
 * random condition, shown on the map before the fight. The best stage ever reached is kept.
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
 * A boss condition, drawn at random: never one already met in this run (until every one has been)
 * and never the one this boss had the last time it was met, in an earlier run. So the same boss
 * fights under a different condition from run to run.
 */
export function pickBossRule(used: BossRule[], last?: BossRule, rand: () => number = Math.random): BossRule {
  let pool = BOSS_RULES.filter((r) => !used.includes(r) && r !== last);
  if (!pool.length) pool = BOSS_RULES.filter((r) => r !== last && r !== used[used.length - 1]);
  if (!pool.length) pool = BOSS_RULES;
  return pool[Math.floor(rand() * pool.length)];
}

/** The condition each world's boss had the last time it was met (whatever the run). */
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

/** Chips both sides start a stage with: 3,000–5,000 (steps of 500), a boss 10,000. */
export const stageStack = (stage: number) => (stage === BOSS ? 10000 : 3000 + 500 * rand(5));

export const stageIndex = (world: number, stage: number) => (world - 1) * STAGES_PER_WORLD + stage;

/** How readily the rival plays its Trick Cards: it grows world by world. */
export const aggression = (world: number, stage: number) => Math.min(0.95, 0.5 + 0.07 * (world - 1) + 0.03 * stage + (stage === BOSS ? 0.08 : 0));

export function newRun(): RunState {
  const b = loadBest();
  const s: RunState = { world: 1, stage: 0, player: 0, rival: 0, start: 0, rounds: 0, tricks: [], stash: [], rivalTricks: [], bosses: {}, prevBest: b ? stageIndex(b.world, b.stage) : -1, layout: LAYOUT };
  enterStage(s);
  return s;
}

/** Sets the stacks of the stage the run is on (and draws the world's boss condition). */
export function enterStage(s: RunState) {
  if (!s.bosses[s.world]) {
    const hist = loadHist();
    const rule = pickBossRule(Object.values(s.bosses), hist[s.world]);
    s.bosses[s.world] = rule;
    hist[s.world] = rule;
    saveHist(hist);
    // Pure Deck: which rarity or category, drawn too
    if (rule === 'pureDeck') s.pure = { ...s.pure, [s.world]: PURE_FILTERS[rand(PURE_FILTERS.length)] };
  }
  // the world's stage rivals, different every run
  if (!s.rivals?.[s.world]) {
    const pool = [...RIVALS];
    const three: string[] = [];
    while (three.length < STAGES_PER_WORLD - 1) three.push(pool.splice(rand(pool.length), 1)[0]);
    s.rivals = { ...s.rivals, [s.world]: three };
  }
  s.start = stageStack(s.stage);
  s.player = s.rival = s.start;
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

/** Moves the run on after a stage was won. */
export function advance(s: RunState) {
  s.stage++;
  if (s.stage >= STAGES_PER_WORLD) {
    s.stage = 0;
    s.world++;
  }
  enterStage(s);
}

export const isBoss = (s: RunState) => s.stage === BOSS;
export const bossRule = (s: RunState): BossRule | null => (isBoss(s) ? s.bosses[s.world] : null);
export const stageLabel = (world: number, stage: number) => (stage === BOSS ? `${world}-${t('run.boss')}` : `${world}-${stage + 1}`);

/** Three different Trick Cards to choose from after a stage, dealt by rarity (a boss: Rare or better). */
export function rewardChoices(boss: boolean, n = 3): TrumpId[] {
  const pool = TRUMPS.filter((tr) => !boss || RARITIES.indexOf(tr.rarity) >= RARITIES.indexOf('rare'));
  const out: TrumpId[] = [];
  while (out.length < n && out.length < pool.length) {
    const left = pool.filter((tr) => !out.includes(tr.id));
    const total = left.reduce((a, tr) => a + dealWeight(tr.id), 0);
    let r = Math.random() * total;
    let pick = left[left.length - 1].id;
    for (const tr of left) {
      r -= dealWeight(tr.id);
      if (r < 0) {
        pick = tr.id;
        break;
      }
    }
    out.push(pick);
  }
  return out;
}

/**
 * A Free Battle: one duel, outside any run. Both sides get the stack of a run's stage
 * (3,000–5,000) that only lives for this duel; the rival is drawn at random and starts with no
 * Trick Cards, like you.
 */
export function freeDuel(): RunState {
  const start = stageStack(0);
  return { world: 1, stage: 0, player: start, rival: start, start, rounds: 0, tricks: [], stash: [], rivalTricks: [], bosses: {}, prevBest: -1, foe: RIVALS[rand(RIVALS.length)] };
}

// ---------------------------------------------------------------- the rivals and the worlds
const RIVALS = ['Lucky Lou', 'Velvet Vera', 'Dice Dimitri', 'Slick Nico', 'Madame Rosa', 'Count Ferro', 'Jade Lin', 'Big Sal', 'Silent Otto', 'Ruby Fox', 'Ace Marlow', 'Nina Brava', 'Tex Calloway', 'Duchess Ivy', 'Ozzy Quill', 'Mara Sterling'];
const BOSSES = ['The Velvet Baron', 'The Neon Empress', 'The Gilded Duke', 'Captain Marrow', 'The Crystal Queen', 'The Mirage', 'The Frost Warden', 'The Crimson King'];
const WORLD_COLORS = ['#6b1a3a', '#1d2a6b', '#6b5113', '#123d4a', '#3f2a6b', '#6b3a14', '#1e4f63', '#5c0f14'];
/** Hue of the world's sky on the map. */
export const worldColor = (w: number) => WORLD_COLORS[(w - 1) % WORLD_COLORS.length];

/** A run's rival for a stage: drawn for the run (older saves fall back to the fixed lineup); a boss is the world's. */
export function rivalOf(s: RunState, world: number, stage: number) {
  return stage === BOSS ? rivalName(world, stage) : (s.rivals?.[world]?.[stage] ?? rivalName(world, stage));
}

/** A boss's condition, by name (Pure Deck says which cards). */
export function bossTitle(s: RunState, world = s.world) {
  const rule = s.bosses[world];
  const f = s.pure?.[world];
  return rule === 'pureDeck' && f ? t('boss.pureDeck', { what: t(isRarity(f) ? `rar.${f}` : `cat.${f}`) }) : t(`boss.${rule}`);
}

/** What a boss's condition does. */
export function bossText(s: RunState, world = s.world) {
  const rule = s.bosses[world];
  const f = s.pure?.[world];
  return rule === 'pureDeck' && f
    ? t('boss.pureDeck.d', { what: t(isRarity(f) ? `rar.${f}` : `cat.${f}`), kind: t(isRarity(f) ? 'boss.kindRarity' : 'boss.kindCategory') })
    : t(`boss.${rule}.d`);
}

export function rivalName(world: number, stage: number) {
  if (stage === BOSS) return world <= BOSSES.length ? BOSSES[world - 1] : `${BOSSES[(world - 1) % BOSSES.length]} ${roman(Math.ceil(world / BOSSES.length))}`;
  return RIVALS[(world * 3 + stage * 5 + world * stage) % RIVALS.length];
}

const roman = (n: number) => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n);

export const worldName = (w: number) => (w <= 8 ? t(`run.world${w}`) : t('run.worldN', { n: w - 8 }));

// ---------------------------------------------------------------- storage
export function loadRun(): RunState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as RunState;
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
    'run.tag': 'Roguelite: two battles and a boss in every world',
    'run.boss': 'BOSS',
    'run.world': 'WORLD {n}',
    'run.world1': 'The Velvet Room',
    'run.world2': 'Neon Alley',
    'run.world3': 'The Golden Palace',
    'run.world4': 'Midnight Riverboat',
    'run.world5': 'The Crystal Casino',
    'run.world6': 'Desert Mirage',
    'run.world7': 'The Frozen Vault',
    'run.world8': 'The Crimson Throne',
    'run.worldN': 'The Endless Table {n}',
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
    'run.clear': 'STAGE CLEAR',
    'run.cleared': 'CLEARED',
    'run.bossDown': 'BOSS DEFEATED',
    'run.pick': 'Pick a Trick Card to take with you',
    'run.handFull': 'Your hand is full (five Trick Cards): play some first',
    'run.skip': 'SKIP',
    'run.pickTitle': 'PICK A TRICK CARD!',
    'run.pickHint': 'Tap a card, then take it with you',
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
    'run.bossFight': 'BOSS FIGHT',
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
    'run.tag': 'Roguelite: duas batalhas e um chefe em cada mundo',
    'run.boss': 'CHEFE',
    'run.world': 'MUNDO {n}',
    'run.world1': 'O Salão de Veludo',
    'run.world2': 'Beco Neon',
    'run.world3': 'O Palácio Dourado',
    'run.world4': 'Barco da Meia-Noite',
    'run.world5': 'O Cassino de Cristal',
    'run.world6': 'Miragem do Deserto',
    'run.world7': 'O Cofre Congelado',
    'run.world8': 'O Trono Carmesim',
    'run.worldN': 'A Mesa Sem Fim {n}',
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
    'run.clear': 'FASE VENCIDA',
    'run.cleared': 'VENCIDA',
    'run.bossDown': 'CHEFE DERROTADO',
    'run.pick': 'Escolha uma Trick Card para levar com você',
    'run.handFull': 'Sua mão está cheia (cinco Trick Cards): use alguma antes',
    'run.skip': 'PULAR',
    'run.pickTitle': 'ESCOLHA UMA TRICK CARD!',
    'run.pickHint': 'Toque numa carta e leve-a com você',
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
    'run.bossFight': 'LUTA CONTRA O CHEFE',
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
