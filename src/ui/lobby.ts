import { parseCard, type Card } from '../core/cards';
import { addStrings, tEn as tr } from '../core/i18n';
import { trumpFace } from '../games/trump21/cardArt';
import { ACHIEVEMENTS, discovered, progress } from '../games/trump21/progress';
import { RARITIES, TRUMPS, type Rarity } from '../games/trump21/rules';
import { WORLD_COUNT } from '../games/trump21/progression';
import { BOSS, loadBest, loadRun, tableName, worldColor, worldName } from '../games/trump21/run';
import type { GameInfo } from '../games/types';
import { cardDataURL } from '../table/cardFaces';
import { chipFaceCanvas, DENOMS } from '../table/chips';
import { ICONS } from './icons';

/** Lobby art codes: normal codes ("As"), "jk" = joker, "n7" = numbered trump-21 card. */
export function artCard(code: string): Card {
  if (code === 'jk') return 52;
  if (code[0] === 'n') return 100 + Number(code.slice(1));
  return parseCard(code);
}

type Filter = Rarity | 'all';

/** The menu is always in English: a place in the run (Table 07, World 04 Royal Table, the run won). */
const pad = (n: number) => String(n).padStart(2, '0');
const stageLabel = (w: number, s: number) => (w > WORLD_COUNT ? 'The Joker beaten' : s === BOSS ? `World ${pad(w)} Royal Table` : tableName(w, s));

const FELT_URL = `url("${import.meta.env.BASE_URL}assets/felt/felt_grey_1k.jpg")`;

/**
 * The main menu, laid out like a game app's home: the brand on top (the gear and the menu sit on
 * its right, in the HUD); the Trickster Run as the big featured banner; the Free Battle and the
 * Achievements as two cards side by side; a rail of every Trick Card (found ones lit, the rest
 * locked) filtered by rarity, with a way into the Museum; and a bottom bar with every page.
 * Taps go to `onPick` with the page's id: run, free, museum, achievements. Every text on it is in
 * English, whatever the language set (the rest of the game follows the setting).
 */
/**
 * The Achievements cover's art, drawn for the game: a gold cup with a star struck on it, its handles,
 * a stem and a stepped base with a plaque, set in two laurel branches, all in shaded gold.
 */
function trophyArt(): string {
  // each branch climbs from under the base up the side of the cup: a curved stem, its leaves in pairs
  const leaves: string[] = [];
  const stems: string[] = [];
  const leaf = 'M0 0C3-3.4 9-3.4 13 0C9 3.4 3 3.4 0 0Z';
  for (const side of [-1, 1]) {
    const at = (deg: number) => {
      const a = (deg * Math.PI) / 180;
      return [60 + Math.cos(a) * 45, 63 - Math.sin(a) * 41, a] as const;
    };
    const span = (i: number) => (side < 0 ? 256 - i : 284 + i);
    const pts: string[] = [];
    for (let d = 0; d <= 110; d += 10) {
      const [x, y] = at(span(d));
      pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    stems.push(`<polyline points="${pts.join(' ')}"/>`);
    for (let k = 0; k < 6; k++) {
      const [x, y, a] = at(span(8 + k * 17));
      // the way the stem runs here (towards its tip), then each leaf of the pair leans off it
      const run = (Math.atan2(-side * Math.cos(a), -side * Math.sin(a)) * 180) / Math.PI;
      for (const lean of [-38, 38]) {
        const r = run + lean * side;
        leaves.push(`<path d="${leaf}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(0)})"/>`);
      }
    }
    const [tx, ty, ta] = at(span(110));
    const tip = (Math.atan2(-side * Math.cos(ta), -side * Math.sin(ta)) * 180) / Math.PI;
    leaves.push(`<path d="${leaf}" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${tip.toFixed(0)})"/>`);
  }
  return (
    `<svg viewBox="0 0 120 120" aria-hidden="true">` +
    `<defs>` +
    `<linearGradient id="tpCup" x1="0" x2="1"><stop offset="0" stop-color="#fff6cf"/><stop offset=".32" stop-color="#f3d06c"/><stop offset=".68" stop-color="#cc9a2f"/><stop offset="1" stop-color="#7f5812"/></linearGradient>` +
    `<linearGradient id="tpRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8dc"/><stop offset="1" stop-color="#c8972c"/></linearGradient>` +
    `<linearGradient id="tpLeaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dc86"/><stop offset="1" stop-color="#9a7120"/></linearGradient>` +
    `<linearGradient id="tpBase" x1="0" x2="1"><stop offset="0" stop-color="#4a3410"/><stop offset=".45" stop-color="#2a1d07"/><stop offset="1" stop-color="#140d03"/></linearGradient>` +
    `</defs>` +
    `<ellipse cx="60" cy="108" rx="30" ry="4" fill="rgba(0,0,0,.35)"/>` +
    `<g fill="none" stroke="#b88a2a" stroke-width="1.8" stroke-linecap="round">${stems.join('')}</g>` +
    `<g fill="url(#tpLeaf)" stroke="#6b4c10" stroke-width=".5">${leaves.join('')}</g>` +
    `<g fill="none" stroke="url(#tpCup)" stroke-width="5" stroke-linecap="round"><path d="M35 30C20 30 18 49 37 54"/><path d="M85 30C100 30 102 49 83 54"/></g>` +
    `<path d="M34 24H86V41C86 61 74 73 60 75C46 73 34 61 34 41Z" fill="url(#tpCup)" stroke="#6b4c10" stroke-width=".8"/>` +
    `<rect x="30" y="19" width="60" height="7" rx="3.5" fill="url(#tpRim)" stroke="#6b4c10" stroke-width=".8"/>` +
    `<path d="M60 33.5L62.9 40.4 70.3 41 64.6 45.8 66.4 53 60 49.1 53.6 53 55.4 45.8 49.7 41 57.1 40.4Z" fill="#a8771c" stroke="#fff1c0" stroke-width=".9"/>` +
    `<path d="M41 29C39.5 42 43 56 49.5 65" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M54 75H66L64 87H56Z" fill="url(#tpCup)" stroke="#6b4c10" stroke-width=".8"/>` +
    `<ellipse cx="60" cy="87.5" rx="10" ry="3.2" fill="url(#tpRim)" stroke="#6b4c10" stroke-width=".8"/>` +
    `<rect x="44" y="90" width="32" height="6" rx="1.6" fill="url(#tpCup)" stroke="#6b4c10" stroke-width=".8"/>` +
    `<rect x="37" y="96" width="46" height="10" rx="2" fill="url(#tpBase)" stroke="#c8972c" stroke-width="1"/>` +
    `<rect x="49" y="98.5" width="22" height="5" rx="1" fill="url(#tpRim)"/>` +
    `</svg>`
  );
}

export class Lobby {
  readonly el: HTMLElement;
  private filter: Filter = 'all';
  private rail: HTMLElement;

  constructor(frame: HTMLElement, games: GameInfo[], private onPick: (id: string) => void, _onSoon: (g: GameInfo) => void) {
    const icon = (id: string) => games.find((g) => g.id === id)?.icon ?? '';
    const card = (code: string) => `<img alt="" src="${cardDataURL(artCard(code), 120)}">`;
    const chip = (i: number) => chipFaceCanvas(DENOMS[i], 96).toDataURL();
    const el = document.createElement('section');
    el.id = 'lobby';
    el.className = 'lb hidden';
    el.style.setProperty('--felt', FELT_URL);
    const chips = (['all', ...RARITIES] as Filter[])
      .map((r) => `<button class="lb-chip${r === 'all' ? ' on' : ''}" data-r="${r}"${r === 'all' ? '' : ` data-rarity="${r}"`}>${r === 'all' ? tr('lb.all') : tr(`rar.${r}`)}</button>`)
      .join('');
    const nav: [string, string, string][] = [
      ['', ICONS.home, 'nav.home'],
      ['run', ICONS.crown, 'nav.run'],
      ['free', ICONS.deal, 'nav.duel'],
      ['museum', icon('museum'), 'nav.museum'],
      ['achievements', icon('achievements'), 'nav.ach'],
    ];
    el.innerHTML =
      `<header class="lb-head"><div class="lb-brand"><b class="gold-text">TRICKSTER</b><small>BLACKJACK</small></div></header>` +
      `<div class="lb-scroll">` +
      // the featured banner: the run
      `<button class="lb-hero" data-go="run"><span class="lb-hero-bg"></span><span class="lb-num">01</span>` +
      `<span class="lb-hero-art"><span class="lb-glow"></span><span class="lb-fan">${card('n3')}${card('n7')}${card('n11')}</span>` +
      `<span class="lb-crown">${ICONS.crown}</span>` +
      `<img class="lb-coin k1" alt="" src="${chip(4)}"><img class="lb-coin k2" alt="" src="${chip(3)}"><img class="lb-coin k3" alt="" src="${chip(2)}"></span>` +
      `<span class="lb-hero-text"><span class="lb-tags"><span class="lb-tag">ROGUELITE</span><span class="lb-best"></span></span><b class="lb-hero-title gold-text">${tr('run.title')}</b>` +
      `<span class="lb-hero-sub">${tr('lb.runSub')}</span></span>` +
      `<span class="lb-go"><span class="lb-go-btn">${ICONS.play}</span><span class="lb-go-col"><b class="lb-go-txt"></b><small class="lb-go-sub"></small></span></span></button>` +
      // two cards side by side: the Free Battle and the Achievements
      `<div class="lb-duo">` +
      `<button class="lb-card free" data-go="free"><span class="lb-card-bg"></span><span class="lb-num">02</span>` +
      `<span class="lb-card-art cards">${card('n10')}${card('n11')}<img class="lb-coin k4" alt="" src="${chip(1)}"></span>` +
      `<span class="lb-card-txt"><b>${tr('free.title')}</b><small>${tr('lb.freeSub')}</small></span><span class="lb-mini-go">${ICONS.play}</span></button>` +
      `<button class="lb-card ach" data-go="achievements"><span class="lb-card-bg"></span><span class="lb-num">03</span>` +
      `<span class="lb-card-art trophy"><span class="lb-halo"></span>${trophyArt()}<i class="lb-spark s1"></i><i class="lb-spark s2"></i><i class="lb-spark s3"></i></span>` +
      `<span class="lb-card-txt"><b>${tr('ach.title')}</b><small class="lb-ach-n"></small><span class="lb-bar"><i></i></span><span class="lb-tiers"></span></span></button>` +
      `</div>` +
      // every Trick Card, on a rail
      `<section class="lb-sec"><div class="lb-sec-head"><span class="lb-sec-ic">${ICONS.deal}</span><b>Trick Cards</b><em class="lb-found"></em>` +
      `<button class="lb-all" data-go="museum">${tr('lb.viewAll')}</button><button class="lb-arrow prev" aria-label="‹">${ICONS.chevron}</button><button class="lb-arrow next" aria-label="›">${ICONS.chevron}</button></div>` +
      `<div class="lb-chips">${chips}</div><div class="lb-rail"></div></section>` +
      `<div class="lobby-foot">${tr('lobby.foot')}</div>` +
      `</div>` +
      `<nav class="lb-nav">${nav.map(([id, ic, key]) => `<button class="lb-nav-it${id ? '' : ' on'}" data-go="${id}"><span>${ic}</span><b>${tr(key)}</b></button>`).join('')}</nav>`;
    this.rail = el.querySelector<HTMLElement>('.lb-rail')!;

    el.querySelectorAll<HTMLElement>('[data-go]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.go!;
        if (id) this.onPick(id);
        else el.querySelector('.lb-scroll')!.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    el.querySelectorAll<HTMLButtonElement>('.lb-chip').forEach((b) => {
      b.onclick = () => {
        this.filter = b.dataset.r as Filter;
        el.querySelectorAll('.lb-chip').forEach((x) => x.classList.toggle('on', x === b));
        this.drawRail();
        this.rail.scrollLeft = 0;
      };
    });
    const step = (dir: number) => this.rail.scrollBy({ left: dir * this.rail.clientWidth * 0.8, behavior: 'smooth' });
    el.querySelector<HTMLButtonElement>('.lb-arrow.prev')!.onclick = () => step(-1);
    el.querySelector<HTMLButtonElement>('.lb-arrow.next')!.onclick = () => step(1);

    frame.appendChild(el);
    this.el = el;
  }

  /** The parts that change between visits: the run, the achievements, the cards found. */
  private refresh() {
    const el = this.el;
    const run = loadRun();
    const best = loadBest();
    const world = run?.world ?? 1;
    el.querySelector<HTMLElement>('.lb-hero')!.style.setProperty('--wc', worldColor(world));
    el.querySelector('.lb-best')!.innerHTML = `${ICONS.crown}${best ? tr('run.best', { s: stageLabel(best.world, best.stage) }) : tr('run.noBest')}`;
    el.querySelector('.lb-go-txt')!.textContent = tr(run ? 'lb.continue' : 'lb.play');
    el.querySelector('.lb-go-sub')!.textContent = run ? `World ${pad(run.world)} · ${tableName(run.world, run.stage)} · ${worldName(run.world)}` : tr('lb.noRun');
    const got = Object.keys(progress.s.unlocked ?? {}).length;
    el.querySelector('.lb-ach-n')!.textContent = tr('lb.achN', { n: got, all: ACHIEVEMENTS.length });
    el.querySelector<HTMLElement>('.lb-bar i')!.style.width = `${(got / ACHIEVEMENTS.length) * 100}%`;
    // a medal for each tier, with how many of its achievements are won
    el.querySelector('.lb-tiers')!.innerHTML = (['bronze', 'silver', 'gold', 'platinum'] as const)
      .map((tier) => {
        const all = ACHIEVEMENTS.filter((a) => a.tier === tier);
        const n = all.filter((a) => progress.s.unlocked?.[a.id]).length;
        return `<i data-tier="${tier}" class="${n ? 'on' : ''}"><b></b>${n}/${all.length}</i>`;
      })
      .join('');
    el.querySelector('.lb-found')!.textContent = `${discovered(progress.s)}/${TRUMPS.length}`;
    this.drawRail();
  }

  /** The rail: the cards of the chosen rarity, the ones found first, the rarest first. */
  private drawRail() {
    const used = progress.s.used;
    const rank = (r: Rarity) => RARITIES.indexOf(r);
    const list = TRUMPS.filter((x) => this.filter === 'all' || x.rarity === this.filter)
      .map((x) => ({ x, found: (used[x.id] ?? 0) > 0 }))
      .sort((a, b) => Number(b.found) - Number(a.found) || rank(b.x.rarity) - rank(a.x.rarity));
    this.rail.innerHTML = list
      .map(
        ({ x, found }) =>
          `<button class="lb-tile${found ? '' : ' locked'}" data-rarity="${x.rarity}">` +
          `<span class="lb-tile-art">${found ? trumpFace(x.id) : ICONS.lock}</span>` +
          `<b>${found ? tr(`tr.${x.id}`) : '???'}</b><small>${tr(`rar.${x.rarity}`)}</small></button>`,
      )
      .join('');
    this.rail.querySelectorAll<HTMLButtonElement>('.lb-tile').forEach((b) => (b.onclick = () => this.onPick('museum')));
  }

  show(v: boolean) {
    if (v) this.refresh();
    this.el.classList.toggle('hidden', !v);
  }
}

addStrings(
  {
    'lb.runSub': 'Ten halls of the casino, three tables each',
    'lb.runAt': 'World {w} · Stage {s}',
    'lb.noRun': 'A new run, from World 01',
    'lb.continue': 'CONTINUE',
    'lb.play': 'PLAY',
    'lb.freeSub': 'Free Battle: one duel against a rival',
    'lb.achN': '{n} of {all} unlocked',
    'lb.viewAll': 'View all',
    'lb.all': 'All',
    'nav.home': 'Home',
    'nav.run': 'Run',
    'nav.duel': 'Duel',
    'nav.museum': 'Museum',
    'nav.ach': 'Trophies',
  },
  {
    'lb.runSub': 'Dez salões do cassino, três mesas cada',
    'lb.runAt': 'Mundo {w} · Fase {s}',
    'lb.noRun': 'Nova jornada, do Mundo 1',
    'lb.continue': 'CONTINUAR',
    'lb.play': 'JOGAR',
    'lb.freeSub': 'Batalha livre: um duelo contra um rival',
    'lb.achN': '{n} de {all} desbloqueadas',
    'lb.viewAll': 'Ver todas',
    'lb.all': 'Todas',
    'nav.home': 'Início',
    'nav.run': 'Jornada',
    'nav.duel': 'Duelo',
    'nav.museum': 'Museu',
    'nav.ach': 'Conquistas',
  },
);
