import { addStrings } from '../../core/i18n';
import { CATEGORIES, categoryOf, rarityOf, TRUMPS, type Category, type TrumpId } from './rules';

/**
 * The player's long-term progress, kept in this browser:
 * - the Museum: every Trick Card the player has played (and how many times); the goal is to play
 *   every one of them at least once;
 * - the stats the achievements are judged on;
 * - the achievements unlocked, with the time they were unlocked.
 * The table and the run report what happens here; this module decides what unlocks and tells the
 * listeners (the "Achievement unlocked" notice, the Museum's "new card" notice).
 */

const KEY = 'tbj.progress.v1';

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface Stats {
  rounds: number;
  wins: number;
  streak: number;
  bestStreak: number;
  bullseyes: number;
  tricks: number;
  byCat: Partial<Record<Category, number>>;
  /** The Museum: how many times the player has played each Trick Card. */
  used: Partial<Record<TrumpId, number>>;
  jackpots: number;
  slots: number;
  reflects: number;
  bigPurge: boolean;
  safeExits: number;
  bothBustWins: number;
  legendary: number;
  blocks: number;
  bigWin: number;
  runs: number;
  stagesCleared: number;
  bosses: number;
  /** The furthest world a run has reached. */
  bestWorld: number;
  oneRoundStage: boolean;
  /** Achievement id → when it was unlocked (ms). */
  unlocked: Record<string, number>;
}

const fresh = (): Stats => ({
  rounds: 0,
  wins: 0,
  streak: 0,
  bestStreak: 0,
  bullseyes: 0,
  tricks: 0,
  byCat: {},
  used: {},
  jackpots: 0,
  slots: 0,
  reflects: 0,
  bigPurge: false,
  safeExits: 0,
  bothBustWins: 0,
  legendary: 0,
  blocks: 0,
  bigWin: 0,
  runs: 0,
  stagesCleared: 0,
  bosses: 0,
  bestWorld: 0,
  oneRoundStage: false,
  unlocked: {},
});

export interface AchievementDef {
  id: string;
  tier: Tier;
  /** An icon name of ui/icons.ts. */
  icon: string;
  test: (s: Stats) => boolean;
  /** Progress towards it: [now, goal]. */
  progress?: (s: Stats) => [number, number];
}

export const discovered = (s: Stats) => TRUMPS.filter((tr) => (s.used[tr.id] ?? 0) > 0).length;
const cats = (s: Stats) => CATEGORIES.filter((c) => (s.byCat[c] ?? 0) > 0).length;
const ALL = TRUMPS.length;
const HALF = Math.ceil(ALL / 2);

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'firstWin', tier: 'bronze', icon: 'crown', test: (s) => s.wins >= 1 },
  { id: 'bullseye', tier: 'bronze', icon: 'target', test: (s) => s.bullseyes >= 1 },
  { id: 'trickster', tier: 'bronze', icon: 'sparkle', test: (s) => s.tricks >= 10, progress: (s) => [s.tricks, 10] },
  { id: 'cardShark', tier: 'silver', icon: 'sparkle', test: (s) => s.tricks >= 100, progress: (s) => [s.tricks, 100] },
  { id: 'hotStreak', tier: 'silver', icon: 'flame', test: (s) => s.bestStreak >= 5, progress: (s) => [s.bestStreak, 5] },
  { id: 'curator', tier: 'bronze', icon: 'eye', test: (s) => discovered(s) >= 10, progress: (s) => [discovered(s), 10] },
  { id: 'collector', tier: 'silver', icon: 'eye', test: (s) => discovered(s) >= HALF, progress: (s) => [discovered(s), HALF] },
  { id: 'museum', tier: 'platinum', icon: 'crown', test: (s) => discovered(s) >= ALL, progress: (s) => [discovered(s), ALL] },
  { id: 'jackpot', tier: 'gold', icon: 'chips', test: (s) => s.jackpots >= 1 },
  { id: 'luckySpin', tier: 'silver', icon: 'cycle', test: (s) => s.slots >= 1 },
  { id: 'mirror', tier: 'silver', icon: 'shield', test: (s) => s.reflects >= 1 },
  { id: 'cleanSweep', tier: 'silver', icon: 'flame', test: (s) => s.bigPurge },
  { id: 'escape', tier: 'bronze', icon: 'redo', test: (s) => s.safeExits >= 1 },
  { id: 'survivor', tier: 'silver', icon: 'snow', test: (s) => s.bothBustWins >= 1 },
  { id: 'polymath', tier: 'gold', icon: 'palette', test: (s) => cats(s) >= CATEGORIES.length, progress: (s) => [cats(s), CATEGORIES.length] },
  { id: 'legend', tier: 'gold', icon: 'crown', test: (s) => s.legendary >= 1 },
  { id: 'untouchable', tier: 'bronze', icon: 'shield', test: (s) => s.blocks >= 1 },
  { id: 'highRoller', tier: 'silver', icon: 'chips', test: (s) => s.bigWin >= 1000, progress: (s) => [Math.min(s.bigWin, 1000), 1000] },
  { id: 'runStart', tier: 'bronze', icon: 'play', test: (s) => s.runs >= 1 },
  { id: 'stageClear', tier: 'bronze', icon: 'check', test: (s) => s.stagesCleared >= 1 },
  { id: 'oneShot', tier: 'gold', icon: 'bolt', test: (s) => s.oneRoundStage },
  { id: 'bossSlayer', tier: 'gold', icon: 'castle', test: (s) => s.bosses >= 1 },
  { id: 'newWorld', tier: 'silver', icon: 'globe', test: (s) => s.bestWorld >= 2 },
  { id: 'traveller', tier: 'gold', icon: 'globe', test: (s) => s.bestWorld >= 4, progress: (s) => [Math.min(s.bestWorld, 4), 4] },
  { id: 'unstoppable', tier: 'platinum', icon: 'crown', test: (s) => s.bestWorld >= 9, progress: (s) => [Math.min(Math.max(0, s.bestWorld - 1), 8), 8] },
];

export interface RoundReport {
  won: boolean;
  /** A tie: the bets came back; it neither wins nor breaks a streak. */
  push?: boolean;
  net: number;
  exact: boolean;
  bothBust: boolean;
  jackpot: boolean;
}

class Progress {
  s: Stats = fresh();
  private onUnlock: ((list: AchievementDef[]) => void)[] = [];
  private onDiscover: ((id: TrumpId) => void)[] = [];

  constructor() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.s = { ...fresh(), ...JSON.parse(raw) };
    } catch {
      /* private mode etc. */
    }
  }

  private save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.s));
    } catch {
      /* ignore */
    }
  }

  listenUnlock(fn: (list: AchievementDef[]) => void) {
    this.onUnlock.push(fn);
  }

  listenDiscover(fn: (id: TrumpId) => void) {
    this.onDiscover.push(fn);
  }

  /** Saves and unlocks whatever the stats now earn. */
  private commit() {
    const now = Date.now();
    const got = ACHIEVEMENTS.filter((a) => !this.s.unlocked[a.id] && a.test(this.s));
    for (const a of got) this.s.unlocked[a.id] = now;
    this.save();
    if (got.length) for (const fn of this.onUnlock) fn(got);
  }

  /** The player played a Trick Card. */
  trick(id: TrumpId) {
    if (!TRUMPS.some((tr) => tr.id === id)) return;
    const first = !this.s.used[id];
    this.s.used[id] = (this.s.used[id] ?? 0) + 1;
    this.s.tricks++;
    const c = categoryOf(id);
    this.s.byCat[c] = (this.s.byCat[c] ?? 0) + 1;
    if (rarityOf(id) === 'legendary') this.s.legendary++;
    if (id === 'slotMachine') this.s.slots++;
    if (id === 'safeExit') this.s.safeExits++;
    if (first) for (const fn of this.onDiscover) fn(id);
    this.commit();
  }

  bump(k: 'reflects' | 'blocks') {
    this.s[k]++;
    this.commit();
  }

  purged(n: number) {
    if (n >= 3) this.s.bigPurge = true;
    this.commit();
  }

  round(r: RoundReport) {
    this.s.rounds++;
    if (r.push) {
      // a push: nobody won, the streak goes on
    } else if (r.won) {
      this.s.wins++;
      this.s.streak++;
      this.s.bestStreak = Math.max(this.s.bestStreak, this.s.streak);
      if (r.exact) this.s.bullseyes++;
      if (r.bothBust) this.s.bothBustWins++;
      if (r.jackpot) this.s.jackpots++;
    } else this.s.streak = 0;
    if (r.net > this.s.bigWin) this.s.bigWin = r.net;
    this.commit();
  }

  runStarted() {
    this.s.runs++;
    this.s.bestWorld = Math.max(this.s.bestWorld, 1);
    this.commit();
  }

  stageCleared(boss: boolean, rounds: number, nextWorld: number) {
    this.s.stagesCleared++;
    if (boss) this.s.bosses++;
    if (rounds === 1) this.s.oneRoundStage = true;
    this.s.bestWorld = Math.max(this.s.bestWorld, nextWorld);
    this.commit();
  }

  unlockedCount() {
    return ACHIEVEMENTS.filter((a) => this.s.unlocked[a.id]).length;
  }
}

/** The one progress record of this browser. */
export const progress = new Progress();

addStrings(
  {
    'ach.title': 'ACHIEVEMENTS',
    'ach.toast': 'Achievement unlocked',
    'ach.unlocked': 'Unlocked {date}',
    'ach.tier.bronze': 'Bronze',
    'ach.tier.silver': 'Silver',
    'ach.tier.gold': 'Gold',
    'ach.tier.platinum': 'Platinum',
    'ach.firstWin': 'First Blood',
    'ach.firstWin.d': 'Win a round.',
    'ach.bullseye': 'Right on Target',
    'ach.bullseye.d': 'Win a round landing exactly on the target.',
    'ach.trickster': 'Trickster',
    'ach.trickster.d': 'Play 10 Trick Cards.',
    'ach.cardShark': 'Card Shark',
    'ach.cardShark.d': 'Play 100 Trick Cards.',
    'ach.hotStreak': 'Hot Streak',
    'ach.hotStreak.d': 'Win 5 rounds in a row.',
    'ach.curator': 'Curator',
    'ach.curator.d': 'Add 10 Trick Cards to the Museum.',
    'ach.collector': 'Collector',
    'ach.collector.d': 'Fill half of the Museum.',
    'ach.museum': 'The Complete Museum',
    'ach.museum.d': 'Add every Trick Card to the Museum.',
    'ach.jackpot': 'Jackpot!',
    'ach.jackpot.d': 'Win a round with Jackpot in play.',
    'ach.luckySpin': 'Lucky Spin',
    'ach.luckySpin.d': 'Pull the Slot Machine.',
    'ach.mirror': 'Mirror, Mirror',
    'ach.mirror.d': "Turn the rival's attack back with a Mirror.",
    'ach.cleanSweep': 'Clean Sweep',
    'ach.cleanSweep.d': 'Purge three Trick Cards or more at once.',
    'ach.escape': 'Escape Artist',
    'ach.escape.d': 'Leave a round with Safe Exit.',
    'ach.survivor': 'Survivor',
    'ach.survivor.d': 'Win a round in which both hands went over.',
    'ach.polymath': 'Polymath',
    'ach.polymath.d': 'Play a Trick Card of every category.',
    'ach.legend': 'Legend',
    'ach.legend.d': 'Play a Legendary Trick Card.',
    'ach.untouchable': 'Untouchable',
    'ach.untouchable.d': 'Block an attack with a Barrier, a Lock or Immunity.',
    'ach.highRoller': 'High Roller',
    'ach.highRoller.d': 'Win 1,000 chips or more in one round.',
    'ach.runStart': 'The Journey Begins',
    'ach.runStart.d': 'Start a Trickster Run.',
    'ach.stageClear': 'Stage Clear',
    'ach.stageClear.d': 'Win a stage of a run.',
    'ach.oneShot': 'One Shot',
    'ach.oneShot.d': 'Win a stage in a single round.',
    'ach.bossSlayer': 'Boss Slayer',
    'ach.bossSlayer.d': 'Beat a boss.',
    'ach.newWorld': 'A New World',
    'ach.newWorld.d': 'Reach World 2.',
    'ach.traveller': 'World Traveller',
    'ach.traveller.d': 'Reach World 4.',
    'ach.unstoppable': 'Unstoppable',
    'ach.unstoppable.d': 'Beat the boss of World 8.',
    'mus.title': 'MUSEUM',
    'mus.tag': 'Collect every Trick Card',
    'ach.tag': 'Unlock them all',
    'mus.known': '{n} of {all} Trick Cards known',
    'mus.all': 'All',
    'mus.new': 'New in the Museum: {name}',
    'mus.played': 'Played {n} times',
    'mus.played1': 'Played once',
    'mus.locked': 'Not discovered yet',
    'mus.lockedSub': 'Play this Trick Card once to add it to the Museum.',
    'mus.goal': 'Play every Trick Card at least once to complete the Museum.',
  },
  {
    'ach.title': 'CONQUISTAS',
    'ach.toast': 'Conquista desbloqueada',
    'ach.unlocked': 'Desbloqueada em {date}',
    'ach.tier.bronze': 'Bronze',
    'ach.tier.silver': 'Prata',
    'ach.tier.gold': 'Ouro',
    'ach.tier.platinum': 'Platina',
    'ach.firstWin': 'Primeira Vitória',
    'ach.firstWin.d': 'Vença uma rodada.',
    'ach.bullseye': 'Na Mosca',
    'ach.bullseye.d': 'Vença uma rodada cravando o alvo.',
    'ach.trickster': 'Trapaceiro',
    'ach.trickster.d': 'Use 10 Trick Cards.',
    'ach.cardShark': 'Tubarão das Cartas',
    'ach.cardShark.d': 'Use 100 Trick Cards.',
    'ach.hotStreak': 'Sequência Quente',
    'ach.hotStreak.d': 'Vença 5 rodadas seguidas.',
    'ach.curator': 'Curador',
    'ach.curator.d': 'Coloque 10 Trick Cards no Museu.',
    'ach.collector': 'Colecionador',
    'ach.collector.d': 'Complete metade do Museu.',
    'ach.museum': 'Museu Completo',
    'ach.museum.d': 'Coloque todas as Trick Cards no Museu.',
    'ach.jackpot': 'Jackpot!',
    'ach.jackpot.d': 'Vença uma rodada com o Jackpot em jogo.',
    'ach.luckySpin': 'Giro da Sorte',
    'ach.luckySpin.d': 'Puxe a alavanca da Slot Machine.',
    'ach.mirror': 'Espelho Meu',
    'ach.mirror.d': 'Devolva o ataque do rival com um Espelho.',
    'ach.cleanSweep': 'Faxina Geral',
    'ach.cleanSweep.d': 'Faça o rival perder três Trick Cards ou mais de uma vez com o Expurgo.',
    'ach.escape': 'Artista da Fuga',
    'ach.escape.d': 'Saia de uma rodada com a Saída Segura.',
    'ach.survivor': 'Sobrevivente',
    'ach.survivor.d': 'Vença uma rodada em que as duas mãos estouraram.',
    'ach.polymath': 'Polivalente',
    'ach.polymath.d': 'Use uma Trick Card de cada categoria.',
    'ach.legend': 'Lenda',
    'ach.legend.d': 'Use uma Trick Card Lendária.',
    'ach.untouchable': 'Intocável',
    'ach.untouchable.d': 'Bloqueie um ataque com Barreira, Cadeado ou Imunidade.',
    'ach.highRoller': 'Apostador',
    'ach.highRoller.d': 'Ganhe 1.000 fichas ou mais numa rodada.',
    'ach.runStart': 'A Jornada Começa',
    'ach.runStart.d': 'Comece uma Jornada Trickster.',
    'ach.stageClear': 'Fase Vencida',
    'ach.stageClear.d': 'Vença uma fase de uma jornada.',
    'ach.oneShot': 'Tiro Certeiro',
    'ach.oneShot.d': 'Vença uma fase numa única rodada.',
    'ach.bossSlayer': 'Caçador de Chefes',
    'ach.bossSlayer.d': 'Derrote um chefe.',
    'ach.newWorld': 'Novo Mundo',
    'ach.newWorld.d': 'Chegue ao Mundo 2.',
    'ach.traveller': 'Viajante',
    'ach.traveller.d': 'Chegue ao Mundo 4.',
    'ach.unstoppable': 'Imparável',
    'ach.unstoppable.d': 'Derrote o chefe do Mundo 8.',
    'mus.title': 'MUSEU',
    'mus.tag': 'Colecione todas as Trick Cards',
    'ach.tag': 'Desbloqueie todas',
    'mus.known': '{n} de {all} Trick Cards conhecidas',
    'mus.all': 'Todas',
    'mus.new': 'Nova no Museu: {name}',
    'mus.played': 'Usada {n} vezes',
    'mus.played1': 'Usada uma vez',
    'mus.locked': 'Ainda não descoberta',
    'mus.lockedSub': 'Use esta Trick Card uma vez para colocá-la no Museu.',
    'mus.goal': 'Use cada Trick Card pelo menos uma vez para completar o Museu.',
  },
);
