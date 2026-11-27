import { t } from '../../core/i18n';
import { money, StackBank } from '../../core/wallet';
import type { SpotDef } from '../kit';
import type { GameCtx } from '../types';
import { progress } from './progress';
import { MAX_TRUMPS } from './rules';
import {
  aggression,
  BOSS,
  bossRule,
  FEW_MOVES,
  isBoss,
  loadRun,
  MIN_BET,
  rivalName,
  saveRun,
  SHORT_HANDS,
  stageLabel,
  type RunState,
} from './run';
import { Trump21View } from './view';

/**
 * The run's table: Trump 21 played for the stage's stacks. Your stack is the HUD's chip pill (no
 * refill), the rival's sits under it; a win is paid out of the rival's stack, never more than it
 * holds. After every round the stacks are saved; when one side can't bet any more the stage is
 * decided and the app takes over (the reward, the map, or the end of the run).
 */
export class RunView extends Trump21View {
  readonly id = 'run';
  readonly title = 'Trickster Run';
  run!: RunState;
  private bank: StackBank;
  private info: HTMLElement | null = null;
  /** Set by the app: the stage was won (true) or lost. */
  onStageEnd: (won: boolean) => void = () => {};

  constructor(g: GameCtx) {
    const bank = new StackBank();
    super({ ...g, wallet: bank });
    this.bank = bank;
    this.reportBroke = false;
  }

  async enter() {
    const run = loadRun();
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
      void hud.banner(t('run.bossFight'), `${rivalName(run.world, run.stage)} · ${t(`boss.${rule}`)}`, 'lose', 2200);
    } else void hud.banner(stageLabel(run.world, run.stage), rivalName(run.world, run.stage), 'small', 1500);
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
      `<span class="ri-stage">${stageLabel(run.world, run.stage)}</span>` +
      `<span class="ri-rival"><small>${t('run.rival')}</small><b>${rivalName(run.world, run.stage)}</b></span>` +
      `<span class="ri-stack">${money(Math.max(0, run.rival))}</span>` +
      (rule ? `<span class="ri-rule">${t(`boss.${rule}`)}</span>` : '');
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

  private save() {
    if (!this.run) return;
    this.run.tricks = [...this.duel.trumps.player];
    this.run.rivalTricks = [...this.duel.trumps.dealer];
    this.run.player = this.bank.stack;
    saveRun(this.run);
  }

  protected async afterRound() {
    const run = this.run;
    run.rounds++;
    this.save();
    const won = run.rival < MIN_BET;
    const lost = !won && this.bank.stack < MIN_BET;
    if (!won && !lost) return;
    this.g.hud.setBetBar(null);
    if (won) {
      // the cards set aside for a Short Hands boss come back
      run.tricks = [...run.tricks, ...run.stash].slice(0, MAX_TRUMPS);
      run.stash = [];
      saveRun(run);
      progress.stageCleared(isBoss(run), run.rounds, run.stage === BOSS ? run.world + 1 : run.world);
      this.g.sfx.win(true);
      await this.g.hud.banner(t(isBoss(run) ? 'run.bossDown' : 'run.clear'), stageLabel(run.world, run.stage), 'win', 1800);
    } else {
      this.g.sfx.lose();
      await this.g.hud.banner(t('run.broke'), stageLabel(run.world, run.stage), 'lose', 1600);
    }
    this.onStageEnd(won);
  }
}
