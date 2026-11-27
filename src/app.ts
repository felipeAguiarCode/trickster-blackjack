import gsap from 'gsap';
import { Sfx } from './audio/sfx';
import { loadSettings, saveSettings, SPEED_SCALE, type Settings } from './core/settings';
import { Wallet } from './core/wallet';
import { setFavicon } from './ui/favicon';
import { RunView } from './games/trump21/runView';
import { progress as tracker } from './games/trump21/progress';
import { advance, boosterPack, decided, deckDef, handCap, isBoss, loadRun, loadStakes, newRun, recordBest, rewardChoices, runMaxRarity, runMods, saveRun, stageIndex, winStake, type RunState } from './games/trump21/run';
import { showBooster } from './ui/booster';
import { DEFAULT_BACK, WORLD_COUNT, type DeckId } from './games/trump21/progression';
import { AchievementToast, openAchievements, openMuseum } from './ui/collection';
import { showDuelResult, showReward, showRunMap, showRunOver, showRunSetup, showRunWon } from './ui/runScreens';
import { GAMES } from './games/registry';
import type { GameCtx, GameView } from './games/types';
import { loadCourtArt } from './table/cardFaces';
import { CardFactory } from './table/cardMesh';
import { ChipPile, ChipSet } from './table/chips';
import { Fx } from './table/fx';
import { Stage } from './table/stage';
import { Table } from './table/table';
import { Hud } from './ui/hud';
import { Lobby } from './ui/lobby';
import { creditsHtml, openSettings } from './ui/panels';
import { t } from './core/i18n';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

export class App {
  readonly frame = document.getElementById('frame')!;
  readonly settings: Settings = loadSettings();
  readonly wallet = new Wallet();
  sfx!: Sfx;
  stage!: Stage;
  table!: Table;
  cards!: CardFactory;
  chips!: ChipSet;
  fx!: Fx;
  hud!: Hud;
  lobby!: Lobby;
  ctx!: GameCtx;
  readonly games = new Map<string, GameView>();
  current: GameView | null = null;
  private switching = false;
  private opening = false;
  private backKey = `${DEFAULT_BACK.back}/${DEFAULT_BACK.pattern}`;
  private lang = '';

  async boot(progress: (f: number, msg: string) => void) {
    progress(0.05, t('load.fonts'));
    const fonts = [
      '700 40px "Cinzel"',
      '900 40px "Cinzel"',
      '500 40px "Barlow Condensed"',
      '600 40px "Barlow Condensed"',
      '700 40px "Barlow Condensed"',
      'italic 500 40px "Barlow Condensed"',
      'italic 600 40px "Barlow Condensed"',
      'italic 700 40px "Barlow Condensed"',
      'italic 800 40px "Barlow Condensed"',
    ];
    await Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => null)));

    progress(0.2, t('load.table'));
    const base = import.meta.env.BASE_URL + 'assets/';
    const [feltImg] = await Promise.all([loadImage(base + 'felt/felt_grey_1k.jpg').catch(() => null), loadCourtArt(base + 'cards/court/')]);

    progress(0.4, t('load.chips'));
    this.stage = new Stage(this.frame);
    this.cards = new CardFactory(this.stage.table, this.stage.renderer, DEFAULT_BACK.back, DEFAULT_BACK.pattern);
    this.table = new Table(this.stage, feltImg, () => this.cards.backTexture);
    this.chips = new ChipSet();
    this.fx = new Fx(this.stage.table);
    this.sfx = new Sfx(base + 'sfx/');
    this.hud = new Hud(this.frame, this.chips, this.sfx);
    ChipPile.landSound = (n) => this.sfx.play('stack', { vol: 0.5 + Math.min(0.3, n * 0.03), rate: 1 + Math.min(0.12, n * 0.012) });
    this.stage.onFrame((dt) => {
      this.cards.update();
      this.fx.update(dt);
    });

    await this.sfx.load((f) => progress(0.45 + f * 0.45, t('load.sound')));

    this.ctx = {
      stage: this.stage,
      table: this.table,
      cards: this.cards,
      chips: this.chips,
      fx: this.fx,
      hud: this.hud,
      sfx: this.sfx,
      wallet: this.wallet,
      settings: this.settings,
    };
    // every duel plays for stacks of its own: a run's stage, or a Free Battle
    const runView = new RunView(this.ctx, 'run');
    runView.onStageEnd = (won) => void this.stageEnded(runView, won);
    this.games.set('run', runView);
    const freeView = new RunView(this.ctx, 'free');
    freeView.onStageEnd = (won) => void this.stageEnded(freeView, won);
    this.games.set('free', freeView);
    // achievements pop up wherever they unlock; a first play of a Trick Card goes to the Museum
    const toast = new AchievementToast(this.hud.root, this.sfx);
    tracker.listenUnlock((list) => toast.show(list));
    tracker.listenDiscover((id) => this.hud.toast(t('mus.new', { name: t(`tr.${id}`) }), 2200));

    this.lobby = new Lobby(
      this.frame,
      GAMES,
      (id) => {
        this.sfx.click();
        if (id === 'run') void this.openRunMap();
        else if (id === 'museum') openMuseum(this.hud.root, this.sfx);
        else if (id === 'achievements') openAchievements(this.hud.root, this.sfx);
        else void this.openGame(id);
      },
      (g) => {
        this.sfx.click();
        this.hud.toast(t('lobby.soonToast', { game: g.title }));
      },
    );

    this.hud.onGear = () => this.openSettings();
    this.hud.onMenu = (k) => {
      if (k === 'lobby') {
        if (this.current?.inRound) this.hud.toast(t('toast.finishRound'));
        else if (this.current) this.showLobby();
      } else if (k === 'museum') openMuseum(this.hud.root, this.sfx);
      else if (k === 'achievements') openAchievements(this.hud.root, this.sfx);
      else if (k === 'rules') this.openRules();
      else if (k === 'settings') this.openSettings();
      else this.hud.modal(t('credits.title'), creditsHtml());
    };
    this.applySettings(this.settings);
    progress(1, t('load.ready'));
    this.cards.warm([103, 107, 111]);
  }

  /** Shows the lobby once the splash is gone. */
  async start() {
    setFavicon();
    await this.showLobby(false);
  }

  applySettings(s: Settings) {
    saveSettings(s);
    if (this.lang && s.lang !== this.lang) {
      // rebuilding every printed felt and panel is simplest with a reload (the splash is skipped)
      try {
        sessionStorage.setItem('tbj.skipSplash', '1');
      } catch {
        /* ignore */
      }
      location.reload();
      return;
    }
    this.lang = s.lang;
    this.sfx.setVolume(s.volume, s.muted);
    if (gsap.globalTimeline.timeScale() !== SPEED_SCALE[s.speed]) gsap.globalTimeline.timeScale(SPEED_SCALE[s.speed]);
    this.stage.setQuality(s.quality);
  }

  /** The cards' back: a run's deck's, or the default one outside a run. */
  private useBack(back = DEFAULT_BACK.back, pattern = DEFAULT_BACK.pattern) {
    const key = `${back}/${pattern}`;
    if (key === this.backKey) return;
    this.backKey = key;
    this.cards.setBack(back, pattern);
    this.table.refreshBack(this.cards.backTexture);
  }

  private openSettings() {
    openSettings(this.hud, this.settings, (s) => this.applySettings(s), {
      rules: () => this.openRules(),
      credits: () => this.hud.modal(t('credits.title'), creditsHtml()),
    });
  }

  private openRules() {
    if (this.current) this.hud.modal(t('rules.title', { game: this.current.title.toUpperCase() }), this.current.rules());
    else this.hud.modal('TRICKSTER BLACKJACK', t('rules.general'));
  }

  async showLobby(first = false) {
    if (this.switching) return;
    this.switching = true;
    if (this.current) {
      await this.current.exit();
      this.current = null;
    }
    this.hud.setRunMode(false);
    this.table.setFelt('lobby', !first);
    this.lobby.show(true);
    this.frame.classList.add('in-lobby');
    this.hud.setActions(null);
    this.hud.setBetBar(null);
    this.switching = false;
  }

  // ---------------------------------------------------------------- Trickster Run
  /**
   * Leaves whatever is open and shows the run's world map. With no run on, a new one starts with
   * the deck (and Stake) picked first.
   */
  async openRunMap(setup?: { deck: DeckId; stake: number }) {
    if (this.switching) return;
    this.switching = true;
    if (this.current) {
      await this.current.exit();
      this.current = null;
    }
    this.hud.setRunMode(false);
    this.lobby.show(false);
    this.frame.classList.remove('in-lobby');
    this.table.setFelt('trump21');
    this.hud.setActions(null);
    this.hud.setBetBar(null);
    this.switching = false;
    let run = loadRun();
    // the page closed on a stage's last round: the stage is settled now (a lost run is over)
    const done = run && decided(run);
    if (run && done) return this.afterStage(run, done === 'won');
    if (!run) {
      if (!setup) {
        showRunSetup(this.hud.root, loadStakes(), this.sfx, { start: (deck, stake) => void this.openRunMap({ deck, stake }), back: () => void this.showLobby() });
        return;
      }
      run = newRun(setup.stake, setup.deck);
      saveRun(run);
      recordBest(run.world, run.stage);
      tracker.runStarted();
    }
    showRunMap(this.hud.root, run, this.sfx, {
      onPlay: () => void this.openGame('run'),
      onBack: () => void this.showLobby(),
      onAbandon: () => {
        saveRun(null);
        void this.showLobby();
      },
    });
  }

  /** A stage was decided at the run's table: the reward and the map, or the end of the run. */
  private async stageEnded(view: RunView, won: boolean) {
    const run = view.run;
    this.switching = true;
    if (this.current) {
      await this.current.exit();
      this.current = null;
    }
    this.hud.setActions(null);
    this.hud.setBetBar(null);
    this.switching = false;
    if (view.mode === 'free') {
      showDuelResult(this.hud.root, won, view.foe, this.sfx, { again: () => void this.openGame('free'), title: () => void this.showLobby() });
      return;
    }
    this.afterStage(run, won);
  }

  /**
   * A stage of the run is decided. Won: the next stage, a Trick Card to pick, the map. Lost: the
   * run is over for good. It is deleted, the record kept, and the next run starts from scratch at
   * 1-1, every stage locked again and the hand of Trick Cards lost.
   */
  private afterStage(run: RunState, won: boolean) {
    if (won) {
      const boss = isBoss(run);
      const title = t(boss ? 'run.bossDown' : 'run.clear');
      advance(run);
      if (run.done) {
        // The Joker is beaten: the run is won, and the next Stake opens
        recordBest(WORLD_COUNT + 1, 0);
        const opened = winStake(run.stake ?? 1);
        saveRun(null);
        showRunWon(this.hud.root, run, opened, this.sfx, { again: () => void this.openRunMap(), title: () => void this.showLobby() });
        return;
      }
      recordBest(run.world, run.stage);
      saveRun(run);
      if (boss) {
        // a Royal Table leaves a booster pack: three high-rarity cards, one to keep (a full hand discards one for it)
        showBooster(this.hud.root, run, title, boosterPack(run.world), this.sfx, (tricks) => {
          run.tricks = tricks;
          saveRun(run);
          void this.openRunMap();
        });
        return;
      }
      const m = runMods(run);
      // the card picked starts the next table, so it keeps to that table's rarest
      const cap = runMaxRarity(run);
      showReward(this.hud.root, run, title, rewardChoices(boss, Math.max(1, m.rewardChoices + deckDef(run).rewardPlus), cap), this.sfx, (id) => {
        // the card picked joins the Trick Cards you carry (five at most)
        if (id && run.tricks.length < handCap(run)) run.tricks.push(id);
        saveRun(run);
        void this.openRunMap();
      });
    } else {
      saveRun(null);
      recordBest(run.world, run.stage);
      const newBest = stageIndex(run.world, run.stage) > run.prevBest;
      showRunOver(this.hud.root, run, newBest, this.sfx, { again: () => void this.openRunMap(), title: () => void this.showLobby() });
    }
  }

  async openGame(id: string) {
    const g = this.games.get(id);
    if (!g || this.opening) return;
    this.opening = true;
    // a tap during the lobby's opening animation is queued, not ignored
    while (this.switching) await new Promise((r) => setTimeout(r, 50));
    this.opening = false;
    if (this.current) return;
    this.switching = true;
    this.lobby.show(false);
    this.frame.classList.remove('in-lobby');
    this.current = g;
    g.preset?.(id);
    // a run's tables wear its deck's back
    const run = id === 'run' ? loadRun() : null;
    if (run) this.useBack(deckDef(run).back, deckDef(run).pattern);
    else this.useBack();
    await g.enter();
    this.switching = false;
  }
}
