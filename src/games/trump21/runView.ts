import { t } from '../../core/i18n';
import { money, StackBank } from '../../core/wallet';
import type { SpotDef } from '../kit';
import type { GameCtx } from '../types';
import { progress } from './progress';
import { spinLuckyRoulette } from './luckyRoulette';
import { BONUS_ON_HIT, MAX_TRUMPS, ROULETTE_TRICKS, type DuelEvent, type Side } from './rules';
import {
  BOSS,
  deckDef,
  minBetOf,
  handCap,
  bossRule,
  focusCards,
  rivalAI,
  playerPool,
  rivalPool,
  runMods,
  tableName,
  worldDef,
  FEW_MOVES,
  forfeit,
  freeDuel,
  isBoss,
  loadRun,
  MIN_BET,
  recordBest,
  bossEpithet,
  bossText,
  bossTitle,
  TRICKSTER_TABLE,
  purePool,
  rivalOf,
  saveRun,
  SHORT_HANDS,
  type RunState,
} from './run';
import type { ShuffleOpts } from '../../table/shuffle';
import { bossTitleCard } from '../../ui/bossIntro';
import { Trump21View } from './view';

/**
 * The duel table: a run's table (mode 'run') or a Free Battle (mode 'free', one duel outside any
 * run, both stacks its own). In a run your stack is your bankroll, the HUD's chip pill, carried
 * from table to table; the rival's bankroll sits under it, and a win is paid out of it, never more
 * than it holds. A round is bet at least the world's base bet (or what is left to cover). The
 * rival plays by his world (progression.ts): his Trick Cards, how boldly and how sharply. After
 * every round the run is saved; when one side is out of chips the table is decided and the app
 * takes over (the reward, the map, the end of the run).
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

  /** The tag of the duel: the table (Table 07, Royal Table) or FREE. */
  private label() {
    return this.mode === 'free' ? t('free.label') : tableName(this.run.world, this.run.stage);
  }

  /** The least a round can be bet: the base bet, or what both stacks can still cover. */
  private minBet() {
    return this.mode === 'free' ? MIN_BET : Math.min(minBetOf(this.run), this.cap());
  }

  async enter() {
    // a Free Battle is always a new duel; a run's stage goes on from where it was saved
    const run = this.mode === 'free' ? freeDuel() : loadRun();
    if (!run) return;
    this.run = run;
    this.configure();
    const { hud } = this.g;
    this.bank.stack = run.player;
    this.bank.onChange = (n) => hud.setBalance(n);
    hud.setRunMode(true);
    hud.setBalance(run.player, false);
    this.last = {};
    // a boss's table makes its own entrance (see showOpts); any other names itself in a banner
    if (!bossRule(run)) void hud.banner(this.mode === 'free' ? t('free.battle') : this.label(), this.foe, 'small', 1500);
    await super.enter();
  }

  /**
   * A boss's table opens with its beasts: the deck flies over the table as dragons or serpents of
   * cards in the boss's colours (one of several flights, drawn every time), the boss laughing, and
   * as they dive back into it the boss's title card strikes: the name, and under it the Trickster
   * Table's condition.
   */
  protected showOpts(): ShuffleOpts {
    const run = this.run;
    if (this.mode !== 'run' || !run || !bossRule(run)) return {};
    const { hud, stage, sfx } = this.g;
    return {
      boss: {
        world: run.world,
        climax: () =>
          bossTitleCard(
            hud.root,
            stage.renderer.domElement,
            { kicker: t('run.bossKicker', { w: String(run.world).padStart(2, '0') }), name: this.foe, epithet: bossEpithet(run.world), ruleLabel: TRICKSTER_TABLE, rule: bossTitle(run), ruleText: bossText(run) },
            sfx,
          ),
      },
    };
  }

  async exit() {
    this.save();
    await super.exit();
    this.g.hud.setRunMode(false);
  }

  /** The table's rules: the rival (his cards and how he plays), and a Royal Table's condition. */
  private configure() {
    const run = this.run;
    const d = this.duel;
    const rule = bossRule(run);
    // the run's deck: what it does to your Trick Cards, the rival and the table
    const deck = this.mode === 'run' ? deckDef(run) : null;
    if (this.mode === 'run') {
      // the world's rival: his rarest cards, his specialty, how bold and how sharp (and the Stake's)
      const ai = rivalAI(run.world, run.stage, run.stake);
      const m = runMods(run);
      d.aggression = ai.aggression;
      d.peek = ai.peek;
      d.combo = ai.combo + deck!.rivalCombo;
      d.judgement = ai.judgement;
      d.dealerPool = rivalPool(run.world, run.stake, deck!.rarityShift);
      // a table condition for both sides: no Trick Card rarer than the world's rarest
      d.playerPool = playerPool(run.world, deck!.rarityShift);
      d.dealerFocus = focusCards(worldDef(run.world).specialty);
      d.focusWeight = ai.focus;
      d.bonusChance = Math.max(0, m.playerBonus + deck!.bonusPlus);
      d.openHand = true;
    } else {
      d.aggression = 0.5;
      d.peek = 0;
      d.combo = 1;
      d.judgement = 0.6;
      d.dealerPool = null;
      d.playerPool = null;
      d.dealerFocus = [];
      d.focusWeight = 1;
      d.startTricks = 0;
      d.bonusChance = BONUS_ON_HIT;
      d.openHand = false;
    }
    // the felt matches the table's banner on the map: the First Table green, the Second Table blue, the Royal Table red
    this.felt = this.mode === 'run' && run.stage === BOSS ? 'boss' : this.mode === 'run' && run.stage === 1 ? 'second' : 'trump21';
    // each side's hand limit: the deck's, Short Hands' three
    d.maxTricks = Math.min(deck?.playerMax ?? MAX_TRUMPS, rule === 'shortHands' ? SHORT_HANDS : 99);
    d.rivalMaxTricks = Math.min(deck?.rivalMax ?? MAX_TRUMPS, rule === 'shortHands' ? SHORT_HANDS : 99);
    d.sealed = rule === 'sealed';
    d.baseTarget = rule === 'lowLine' ? 17 : 21;
    d.tiesToDealer = rule === 'tiesToRival' || !!deck?.tiesToRival;
    d.decks = rule === 'twoDecks' ? 2 : rule === 'threeDecks' ? 3 : 1;
    // Pure Deck: only its rarity or category is dealt, and the rival may play every open card of it
    const pure = rule === 'pureDeck' ? run.pure?.[run.world] : undefined;
    d.pool = pure ? purePool(pure) : null;
    this.coverDraws = rule === 'darkDraw';
    this.cover = { own: rule === 'blind', rival: rule === 'blind' || rule === 'hiddenRival' };
    this.moveLimit = rule === 'fewMoves' ? FEW_MOVES : 0;
    if (run.tricks.length > d.maxTricks) {
      // the cards over the limit (Short Hands) wait outside the fight and come back after it
      run.stash = [...run.tricks.slice(d.maxTricks), ...run.stash];
      run.tricks = run.tricks.slice(0, d.maxTricks);
    }
    d.trumps.player = [...run.tricks];
    d.trumps.dealer = [...run.rivalTricks];
  }

  /**
   * Lucky Roulette: after every deal a slot machine lands on a Trick Card effect and a roulette
   * decides whose it is; the table then plays it for that side.
   */
  protected async afterDeal() {
    // a Royal Table's Lucky Roulette, or the Roulette Deck's at every table
    if (!this.run || (bossRule(this.run) !== 'luckyRoulette' && !(this.mode === 'run' && deckDef(this.run).roulette))) return;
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
    if (this.mode === 'run') return { bet: this.minBet() };
    return { bet: Math.min(this.cap(), Math.max(MIN_BET, Math.floor((this.run.start * 0.05) / 25) * 25)) };
  }

  protected validate() {
    const bet = this.spots.amounts().bet ?? 0;
    if (this.mode === 'run' && bet < this.minBet()) return t('run.minBet', { n: money(this.minBet()) });
    return super.validate();
  }

  protected toBetting() {
    // the cap follows the stacks round by round
    const cap = this.cap();
    const spot = this.spots.get('bet');
    Object.assign(spot.def, { max: cap });
    if ((this.last.bet ?? 0) > cap) this.last.bet = cap;
    if (this.mode === 'run' && (this.last.bet ?? 0) < this.minBet()) this.last.bet = this.minBet();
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

  /** The rival's box on the table: only his name and his chips (a Royal Table's in red). */
  private updateInfo() {
    if (!this.info || !this.run) return;
    const run = this.run;
    this.info.classList.toggle('boss', this.mode === 'run' && run.stage === BOSS);
    this.info.innerHTML = `<span class="ri-rival"><b>${this.foe}</b></span><span class="ri-stack">${money(Math.max(0, run.rival))}</span>`;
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
    // a rival's bets: Stakes plays the round for double (both ways), Bounty makes a loss cost the bet once more
    const d = this.duel;
    let extra = 0;
    if (d.roundStakes > 1) extra += net * (d.roundStakes - 1);
    if (d.rivalBounty && net < 0) extra -= wager;
    if (extra > 0) {
      const x = Math.min(extra, Math.max(0, this.run.rival));
      if (x > 0) {
        this.bank.credit(x);
        this.run.rival = Math.round((this.run.rival - x) * 100) / 100;
        this.g.hud.toast(t('run.yourEdge', { n: money(x) }), 1800);
      }
    } else if (extra < 0) {
      const x = Math.min(-extra, this.bank.stack);
      if (x > 0) {
        this.bank.debit(x);
        this.run.rival = Math.round((this.run.rival + x) * 100) / 100;
        this.g.hud.toast(t('run.rivalEdge', { name: this.foe, n: money(x) }), 1800);
      }
    }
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
    if (this.mode === 'run') {
      // a mighty boss's extra Trick Cards come from his table's second round
      // (and the deck's extra card every round)
      this.duel.startTricks = (this.run.stage === BOSS && this.run.rounds > 0 ? runMods(this.run).bossTricks : 0) + deckDef(this.run).rivalExtra;
    }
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
      // your Trick Cards not played go on to the next table (five at most); a Short Hands boss's set-aside ones come back
      run.tricks = [...run.tricks, ...run.stash].slice(0, handCap(run));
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
