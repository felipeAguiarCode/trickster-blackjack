import * as THREE from 'three';
import gsap from 'gsap';
import { Sfx } from './audio/sfx';
import { loadSettings, saveSettings, SPEED_SCALE, type Settings } from './core/settings';
import { money, REFILL_BELOW, Wallet } from './core/wallet';
import { setFavicon } from './ui/favicon';
import { Trump21View } from './games/trump21/view';
import { RunView } from './games/trump21/runView';
import { progress as tracker } from './games/trump21/progress';
import { MAX_TRUMPS } from './games/trump21/rules';
import { advance, isBoss, loadRun, newRun, recordBest, rewardChoices, saveRun, stageIndex } from './games/trump21/run';
import { AchievementToast, openAchievements, openMuseum } from './ui/collection';
import { showReward, showRunMap, showRunOver } from './ui/runScreens';
import { GAMES } from './games/registry';
import type { GameCtx, GameView } from './games/types';
import { collectCards, dealCard, wait } from './table/anim';
import { loadCourtArt } from './table/cardFaces';
import { CardFactory, REST_Y, type Card3D } from './table/cardMesh';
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
  private showcase: Card3D[] = [];
  private switching = false;
  private opening = false;
  private backKey = `${this.settings.back}/${this.settings.backPattern}`;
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
    this.cards = new CardFactory(this.stage.table, this.stage.renderer, this.settings.back, this.settings.backPattern);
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
    this.games.set('trump21', new Trump21View(this.ctx));
    const runView = new RunView(this.ctx);
    runView.onStageEnd = (won) => void this.stageEnded(runView, won);
    this.games.set('run', runView);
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

    this.wallet.onChange((w) => {
      this.hud.setBalance(w.balance);
      this.current?.onWalletChange?.();
    });
    this.hud.setBalance(this.wallet.balance, false);
    this.hud.onPlus = () => this.refill();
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

  private refill() {
    const add = this.wallet.refill();
    if (add > 0) {
      this.sfx.win();
      this.fx.burst(new THREE.Vector3(-0.8, 0.4, this.stage.screenToTable(0.25, 0.08).z), 80);
      this.hud.toast(t('toast.refill', { n: money(add) }));
    } else this.hud.toast(t('toast.refillNo', { n: money(REFILL_BELOW) }), 2200);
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
    const backKey = `${s.back}/${s.backPattern}`;
    if (backKey !== this.backKey) {
      this.backKey = backKey;
      this.cards.setBack(s.back, s.backPattern);
      this.table.refreshBack(this.cards.backTexture);
    }
  }

  private openSettings() {
    openSettings(this.hud, this.settings, (s) => this.applySettings(s), () => {
      this.wallet.reset();
      this.hud.toast(t('toast.resetDone'));
    });
  }

  private openRules() {
    if (this.current) this.hud.modal(t('rules.title', { game: this.current.title.toUpperCase() }), this.current.rules());
    else this.hud.modal('TRICKSTER BLACKJACK', t('rules.general'));
  }

  /** Three Trump 21 cards that make 21 (3 + 7 + 11), fanned on the title screen felt. */
  private async placeShowcase(animate: boolean) {
    const { stage, table } = this;
    const center = stage.screenToTable(0.5, 0.64);
    const pivot = new THREE.Vector3(0, 0, center.z + 2.2);
    const codes = [103, 107, 111];
    for (let i = 0; i < codes.length; i++) {
      const c = this.cards.create(codes[i]);
      const a = (i - (codes.length - 1) / 2) * 0.16;
      const pos = new THREE.Vector3(pivot.x + Math.sin(a) * 2.2, REST_Y + i * 0.004, pivot.z - Math.cos(a) * 2.2);
      this.showcase.push(c);
      if (animate) {
        dealCard(c, table.shoeMouth(), table.shoeYaw, { pos, yaw: -a }, { faceUp: true, onLand: () => this.sfx.play('place', { vol: 0.4 }) });
        await wait(0.12);
      } else {
        c.obj.position.copy(pos);
        c.obj.rotation.set(0, -a, 0);
      }
    }
  }

  private async clearShowcase() {
    const list = this.showcase;
    this.showcase = [];
    if (!list.length) return;
    this.sfx.play('shove', { vol: 0.5 });
    await collectCards(list, this.table.trayTop(), this.table.trayYaw, (c) => this.cards.destroy(c));
  }

  async showLobby(first = false) {
    if (this.switching) return;
    this.switching = true;
    if (this.current) {
      await this.current.exit();
      this.current = null;
    }
    this.hud.setRunMode(false);
    this.hud.setBalance(this.wallet.balance, false);
    this.table.setFelt('lobby', !first);
    this.lobby.show(true);
    this.frame.classList.add('in-lobby');
    this.hud.setActions(null);
    this.hud.setBetBar(null);
    await this.placeShowcase(!first);
    this.switching = false;
  }

  // ---------------------------------------------------------------- Trickster Run
  /** Leaves whatever is open and shows the run's world map (a new run when there is none). */
  async openRunMap() {
    if (this.switching) return;
    this.switching = true;
    if (this.current) {
      await this.current.exit();
      this.current = null;
    }
    this.hud.setRunMode(false);
    this.hud.setBalance(this.wallet.balance, false);
    this.lobby.show(false);
    this.frame.classList.remove('in-lobby');
    await this.clearShowcase();
    this.table.setFelt('trump21');
    this.hud.setActions(null);
    this.hud.setBetBar(null);
    this.switching = false;
    let run = loadRun();
    if (!run) {
      run = newRun();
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
    if (won) {
      const boss = isBoss(run);
      const title = t(boss ? 'run.bossDown' : 'run.clear');
      advance(run);
      recordBest(run.world, run.stage);
      saveRun(run);
      showReward(this.hud.root, run, title, rewardChoices(boss), this.sfx, (id) => {
        if (id && run.tricks.length < MAX_TRUMPS) {
          run.tricks.push(id);
          saveRun(run);
        }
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
    await this.clearShowcase();
    this.current = g;
    g.preset?.(id);
    await g.enter();
    this.switching = false;
  }
}
