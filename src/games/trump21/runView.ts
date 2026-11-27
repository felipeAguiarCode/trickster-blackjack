import { t } from '../../core/i18n';
import { money, StackBank } from '../../core/wallet';
import type { SpotDef } from '../kit';
import type { GameCtx } from '../types';
import { progress } from './progress';
import { spinLuckyRoulette } from './luckyRoulette';
import { MAX_TRUMPS, ROULETTE_TRICKS, type DuelEvent, type Side } from './rules';
import {
  aggression,
  BOSS,
  bossRule,
  FEW_MOVES,
  forfeit,
  freeDuel,
  isBoss,
  loadRun,
  MIN_BET,
  recordBest,
  bossTitle,
  purePool,
  rivalOf,
  saveRun,
  SHORT_HANDS,
  stageLabel,
  type RunState,
} from './run';
import { Trump21View } from './view';

/**
 * The duel table: Trump 21 played for two stacks that only live for this duel, a run's stage
 * (mode 'run') or a Free Battle (mode 'free', one duel outside any run). The stacks of a run's stage. Your stack is the HUD's chip pill (no
 * refill), the rival's sits under it; a win is paid out of the rival's stack, never more than it
 * holds. After every round the stacks are saved; when one side can't bet any more the stage is
 * decided and the app takes over (the reward, the map, or the end of the run).
 */
export class RunView extends Trump21View {
  readonly id: string;
  readonly title: string;
  run!: RunState;
  private bank: StackBank;
  private info: HTMLElement | null = null;
  /** Set by the app: the stage was won (true) or lost. */
  onStageEnd: (won: boolean) => void = () => {};

  constructor(
    g: GameCtx,
    readonly mode: 'run' | 'free' = 'run',
  ) {
    const bank = new StackBank();
    super({ ...g, wallet: bank });
    this.bank = bank;
    this.reportBroke = false;
    this.id = mode;
    this.title = mode === 'free' ? 'Trickster Blackjack' : 'Trickster Run';
  }

  /** The rival's name. */
  get foe() {
    return this.run.foe ?? rivalOf(this.run, this.run.world, this.run.stage);
  }

  /** The tag of the duel: the stage (1-2, 1-BOSS) or FREE. */
  private label() {
    return this.mode === 'free' ? t('free.label') : stageLabel(this.run.world, this.run.stage);
  }

  async enter() {
    // a Free Battle is always a new duel; a run's stage goes on from where it was saved
    const run = this.mode === 'free' ? freeDuel() : loadRun();
    if (!run) return;
    this.run = run;
    this.configure();
    const { hud, sfx } = this.g;
    this.bank.stack = run.player;
    this.bank.onChange = (n) => hud.setBalance(n);
    hud.setRunMode(true);
    hud.setBalance(run.player, false);
    this.last = {};
    const rule = bossRule(run);
    if (rule) {
      sfx.bossIntro();
      void hud.banner(t('run.bossFight'), `${this.foe} · ${bossTitle(run)}`, 'lose', 2200);
    } else void hud.banner(this.mode === 'free' ? t('free.battle') : this.label(), this.foe, 'small', 1500);
    await super.enter();
  }

  async exit() {
    this.save();
    await super.exit();
    this.g.hud.setRunMode(false);
  }

  /** The stage's rules: the rival's aggression, and the boss condition. */
  private configure() {
    const run = this.run;
    const d = this.duel;
    const rule = bossRule(run);
    d.aggression = aggression(run.world, run.stage);
    // a boss fight is played on red felt
    this.felt = rule ? 'boss' : 'trump21';
    d.maxTricks = rule === 'shortHands' ? SHORT_HANDS : MAX_TRUMPS;
    d.sealed = rule === 'sealed';
    d.baseTarget = rule === 'lowLine' ? 17 : 21;
    d.tiesToDealer = rule === 'tiesToRival';
    d.decks = rule === 'twoDecks' ? 2 : rule === 'threeDecks' ? 3 : 1;
    // Pure Deck: only its rarity or category is dealt, and the rival may play every open card of it
    const pure = rule === 'pureDeck' ? run.pure?.[run.world] : undefined;
    d.pool = pure ? purePool(pure) : null;
    d.openHand = !!pure;
    this.coverDraws = rule === 'darkDraw';
    this.cover = { own: rule === 'blind', rival: rule === 'blind' || rule === 'hiddenRival' };
    this.moveLimit = rule === 'fewMoves' ? FEW_MOVES : 0;
    if (rule === 'shortHands' && run.tricks.length > SHORT_HANDS) {
      // the extra cards wait outside the fight and come back after it
      run.stash = run.tricks.slice(SHORT_HANDS);
      run.tricks = run.tricks.slice(0, SHORT_HANDS);
    }
    d.trumps.player = [...run.tricks];
    d.trumps.dealer = [...run.rivalTricks];
  }

  /**
   * Lucky Roulette: after every deal a slot machine lands on a Trick Card effect and a roulette
   * decides whose it is; the table then plays it for that side.
   */
  protected async afterDeal() {
    if (!this.run || bossRule(this.run) !== 'luckyRoulette') return;
    const d = this.duel;
    const pool = ROULETTE_TRICKS.filter((id) => d.rouletteCan(id));
    if (!pool.length) return;
    const id = pool[Math.floor(Math.random() * pool.length)];
    const side: Side = Math.random() < 0.5 ? 'player' : 'dealer';
    await spinLuckyRoulette(this.g, id, side, pool);
    this.g.hud.toast(t(side === 'player' ? 'lr.forYou' : 'lr.forRival', { name: t(`tr.${id}`) }), 2200);
    await this.applyEvents(d.tableTrick(side, id));
  }

  /** The most a round can be bet: what both stacks can cover, in whole chips of 5. */
  private cap() {
    return Math.max(MIN_BET, Math.floor(Math.min(this.bank.stack, this.run.rival) / 5) * 5);
  }

  protected spotDefs(): SpotDef[] {
    const defs = super.spotDefs();
    return defs.map((d) => (d.id === 'bet' ? { ...d, max: this.run ? this.cap() : d.max } : d));
  }

  protected defaultBets() {
    return { bet: Math.min(this.cap(), Math.max(MIN_BET, Math.floor((this.run.start * 0.05) / 25) * 25)) };
  }

  protected toBetting() {
    // the cap follows the stacks round by round
    const cap = this.cap();
    const spot = this.spots.get('bet');
    Object.assign(spot.def, { max: cap });
    if ((this.last.bet ?? 0) > cap) this.last.bet = cap;
    super.toBetting();
  }

  protected decorate() {
    super.decorate();
    this.info = document.createElement('div');
    this.info.className = 'run-info';
    this.g.hud.root.appendChild(this.info);
    this.updateInfo();
  }

  protected cleanup() {
    super.cleanup();
    this.info?.remove();
    this.info = null;
  }

  private updateInfo() {
    if (!this.info || !this.run) return;
    const run = this.run;
    const rule = bossRule(run);
    this.info.classList.toggle('boss', run.stage === BOSS);
    this.info.innerHTML =
      `<span class="ri-stage">${this.label()}</span>` +
      `<span class="ri-rival"><small>${t('run.rival')}</small><b>${this.foe}</b></span>` +
      `<span class="ri-stack">${money(Math.max(0, run.rival))}</span>` +
      (rule ? `<span class="ri-rule">${bossTitle(run)}</span>` : '');
  }

  /** A win is paid out of the rival's stack, never more than it holds. */
  protected async settle(ret: Record<string, number>, opts: { big?: string; folded?: boolean; credited?: boolean; title?: string } = {}) {
    let wager = 0;
    for (const s of this.spots.spots.values()) wager += s.amount;
    const back = Object.values(ret).reduce((a, b) => a + b, 0);
    const most = wager + Math.max(0, this.run.rival);
    if (back > most && back > 0) for (const id of Object.keys(ret)) ret[id] = Math.floor(((ret[id] * most) / back) * 100) / 100;
    const net = await super.settle(ret, opts);
    this.run.rival = Math.round((this.run.rival - net) * 100) / 100;
    this.updateInfo();
    return net;
  }

  /** What is on the table this round: the bet and any extra stake. */
  private wager() {
    let w = 0;
    for (const s of this.spots.spots.values()) w += s.amount;
    return w;
  }

  /**
   * While a round of a run is played, the saved run counts its wager as lost and the Trick Cards
   * played as gone (see `forfeit`): leaving the page mid-round never undoes a round.
   */
  private checkpoint() {
    if (this.mode !== 'run' || !this.run) return;
    saveRun(forfeit(this.run, this.bank.stack, this.wager(), this.duel.trumps.player, this.duel.trumps.dealer));
  }

  protected async playRound() {
    this.checkpoint();
    await super.playRound();
  }

  protected async place(id: string, amount: number) {
    await super.place(id, amount);
    this.checkpoint();
  }

  protected async applyEvents(evs: DuelEvent[]) {
    await super.applyEvents(evs);
    if (this.inRound) this.checkpoint();
  }

  private save() {
    if (!this.run) return;
    this.run.tricks = [...this.duel.trumps.player];
    this.run.rivalTricks = [...this.duel.trumps.dealer];
    this.run.player = this.bank.stack;
    // a Free Battle lives only while it is played; a lost run is never saved back
    if (this.mode === 'run' && this.bank.stack >= MIN_BET) saveRun(this.run);
  }

  protected async afterRound() {
    const run = this.run;
    run.rounds++;
    this.save();
    const won = run.rival < MIN_BET;
    const lost = !won && this.bank.stack < MIN_BET;
    if (!won && !lost) return;
    this.g.hud.setBetBar(null);
    if (won && this.mode === 'free') {
      this.g.sfx.win(true);
      await this.g.hud.banner(t('free.win'), this.foe, 'win', 1800);
    } else if (won) {
      // the cards set aside for a Short Hands boss come back
      run.tricks = [...run.tricks, ...run.stash].slice(0, MAX_TRUMPS);
      run.stash = [];
      saveRun(run);
      progress.stageCleared(isBoss(run), run.rounds, run.stage === BOSS ? run.world + 1 : run.world);
      this.g.sfx.win(true);
      await this.g.hud.banner(t(isBoss(run) ? 'run.bossDown' : 'run.clear'), this.label(), 'win', 1800);
    } else {
      if (this.mode === 'run') {
        // a lost run is gone at once: whatever happens next, the next run starts at 1-1, empty-handed
        recordBest(run.world, run.stage);
        saveRun(null);
      }
      this.g.sfx.lose();
      await this.g.hud.banner(t('run.broke'), this.label(), 'lose', 1600);
    }
    this.onStageEnd(won);
  }
}
