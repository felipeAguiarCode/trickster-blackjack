import gsap from 'gsap';
import type { Sfx } from '../audio/sfx';
import { t } from '../core/i18n';
import { money } from '../core/wallet';
import { trumpFace } from '../games/trump21/cardArt';
import { catInfo } from '../games/trump21/categories';
import { MAX_TRUMPS, RARITIES, TRUMPS, type TrumpId } from '../games/trump21/rules';
import { BOSS, bossText, bossTitle, loadBest, rivalOf, stageLabel, worldColor, worldName, type RunState } from '../games/trump21/run';
import { trumpInner } from '../games/trump21/trumpUi';
import { cardDataURL } from '../table/cardFaces';
import { ICONS } from './icons';
import { artCard } from './lobby';

/**
 * The run's pages: the world map (the world's three battles as banners, the boss third, the next one lit up), the reward after a
 * stage (one Trick Card out of three) and the end of a run (the stage reached, the record).
 */

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

const card = (id: TrumpId, big = false) => {
  const tr = TRUMPS.find((x) => x.id === id)!;
  const el = h('div', `trump${big ? ' big' : ''}`);
  el.dataset.rarity = tr.rarity;
  el.innerHTML = trumpInner({ face: trumpFace(id), name: t(`tr.${id}`), cat: catInfo(tr.category) });
  return el;
};

/** Initials on a coloured disc: the rival's portrait (a crown for a boss). */
function avatar(nameStr: string, boss: boolean) {
  let hsh = 0;
  for (const c of nameStr) hsh = (hsh * 31 + c.charCodeAt(0)) >>> 0;
  const hue = hsh % 360;
  const ini = nameStr
    .replace(/^The /, '')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2);
  return `<span class="rm-avatar${boss ? ' boss' : ''}" style="--hue:${hue}">${boss ? ICONS.crown : `<b>${ini}</b>`}</span>`;
}

/** The Trump 21 cards fanned behind each stage's rival, and the felt the stage's banner is cut from (the last: the boss's). */
const STAGE_ART = [
  ['n4', 'n7'],
  ['n9', 'n2'],
  ['n6', 'n10'],
  ['n10', 'n11'],
];
const STAGE_FELT = [
  ['#23a058', '#06301a'],
  ['#2c63b8', '#07173d'],
  ['#7a3bb0', '#1c0a33'],
  ['#d0303a', '#2a0408'],
];
const FELT_URL = `url("${import.meta.env.BASE_URL}assets/felt/felt_grey_1k.jpg")`;
const artUrls = new Map<string, string>();
const artUrl = (code: string) => {
  if (!artUrls.has(code)) artUrls.set(code, cardDataURL(artCard(code), 96));
  return artUrls.get(code)!;
};

export interface MapHandlers {
  onPlay: () => void;
  onBack: () => void;
  onAbandon: () => void;
}

/** One stage of the world as a banner: the rival, the stacks and where the run stands. */
function stageBanner(run: RunState, i: number) {
  const boss = i === BOSS;
  const state = i < run.stage ? 'done' : i === run.stage ? 'now' : 'locked';
  const rival = rivalOf(run, run.world, i);
  const rule = boss ? run.bosses[run.world] : null;
  const label = boss ? t('run.boss') : `${run.world}-${i + 1}`;
  const sub = rule ? `${t('run.boss')} · ${bossTitle(run)}` : t('run.stage', { s: `${run.world}-${i + 1}` });
  const info = rule ? bossText(run) : state === 'now' ? t('run.stacks', { a: money(run.player), b: money(run.rival) }) : t('run.win');
  const stack = state === 'now' ? money(run.rival) : boss ? money(10000) : `${money(3000)}–${money(5000)}`;
  let pills = '';
  if (state === 'done') pills = `<span class="rs-pill ok">${ICONS.check}</span>`;
  else {
    pills = `<span class="rs-pill chips">${ICONS.chip}${stack}</span>`;
    pills += state === 'now' ? `<span class="rs-pill go">${t(boss ? 'run.fight' : 'run.play')}${ICONS.play}</span>` : `<span class="rs-pill lock">${ICONS.lock}</span>`;
  }
  // the boss always wears the last look: red felt, the 10 and the 11
  const look = boss ? STAGE_ART.length - 1 : i;
  const [f1, f2] = STAGE_FELT[look];
  return (
    `<button class="rm-stage ${state}${boss ? ' boss' : ''}" data-i="${i}" style="--s1:${f1};--s2:${f2}">` +
    `<span class="rs-bg"><span class="rs-mark">${label}</span></span>` +
    `<span class="rs-art">${boss ? '<span class="rs-flame"></span>' : ''}${STAGE_ART[look].map((c) => `<img alt="" src="${artUrl(c)}">`).join('')}${avatar(rival, boss)}</span>` +
    (state === 'done' ? `<span class="rs-stamp">${t('run.cleared')}</span>` : '') +
    `<span class="rs-text"><b class="rs-title">${rival}</b><small class="rs-sub">${sub}</small><em class="rs-info">${info}</em></span>` +
    `<span class="rs-pills">${pills}</span></button>`
  );
}

/** Shrinks a banner's title until it fits on one line. */
function fitTitles(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('.rs-title').forEach((b) => {
    let k = 6.6;
    while (b.scrollWidth > b.clientWidth + 1 && k > 3.6) {
      k -= 0.2;
      b.style.fontSize = `calc(${k.toFixed(1)} * var(--u))`;
    }
  });
}

export function showRunMap(host: HTMLElement, run: RunState, sfx: Sfx, on: MapHandlers) {
  const best = loadBest();
  const boss = run.stage === BOSS;
  const el = h('div', 'screen runmap live');
  el.style.setProperty('--wc', worldColor(run.world));
  el.style.setProperty('--felt', FELT_URL);
  const worlds = Array.from({ length: 8 }, (_, i) => `<i class="${i + 1 < run.world ? 'done' : i + 1 === run.world ? 'now' : ''}"></i>`).join('');
  const stages = Array.from({ length: BOSS + 1 }, (_, i) => stageBanner(run, i)).join('');
  el.innerHTML =
    `<div class="rm-sky"></div><div class="rm-stars"></div><div class="rm-stars two"></div>` +
    `<div class="rm-head"><button class="sc-back rm-back">${ICONS.chevron}</button>` +
    `<div class="rm-title"><small>${t('run.title')}</small><b class="gold-text">${t('run.world', { n: run.world })}</b><em>${worldName(run.world)}</em><span class="rm-worlds">${worlds}</span></div>` +
    `<div class="rm-best">${best ? t('run.best', { s: stageLabel(best.world, best.stage) }) : t('run.noBest')}</div></div>` +
    `<div class="rm-list">${stages}</div>` +
    `<div class="rm-foot"><div class="rm-tricks"><small>${t('run.yourTricks')} <b>${run.tricks.length}/${MAX_TRUMPS}</b></small><div class="rm-hand"></div></div>` +
    `<button class="vbtn ${boss ? 'red' : 'green'} rm-play"><span class="face"><span class="txt">${t(boss ? 'run.fight' : 'run.play')}</span></span></button><button class="rm-abandon">${t('run.abandon')}</button></div>`;
  const hand = el.querySelector('.rm-hand')!;
  if (run.tricks.length) for (const id of run.tricks) hand.appendChild(card(id));
  else hand.innerHTML = `<span class="rm-none">${t('run.none')}</span>`;
  host.appendChild(el);
  fitTitles(el);

  // the stage being played sits in the middle of the list
  const list = el.querySelector<HTMLElement>('.rm-list')!;
  const now = list.querySelector<HTMLElement>('.rm-stage.now');
  if (now) list.scrollTop = Math.max(0, now.offsetTop - (list.clientHeight - now.offsetHeight) / 2);

  // the entrance: the title drops in, the banners slide in one by one, the footer rises
  const tl = gsap.timeline();
  tl.from(el.querySelector('.rm-title'), { y: -30, opacity: 0, duration: 0.5, ease: 'power3.out' });
  tl.from(el.querySelectorAll('.rm-stage'), { x: 110, opacity: 0, duration: 0.55, stagger: 0.11, ease: 'back.out(1.3)', clearProps: 'transform,opacity' }, 0.15);
  tl.from(el.querySelector('.rm-foot'), { y: 40, opacity: 0, duration: 0.45, clearProps: 'transform,opacity' }, 0.5);
  sfx.play('fan', { vol: 0.5 });

  const close = () => {
    gsap.to(el, { opacity: 0, duration: 0.25, onComplete: () => el.remove() });
  };
  const play = () => {
    sfx.click();
    close();
    on.onPlay();
  };
  el.querySelector<HTMLButtonElement>('.rm-back')!.onclick = () => {
    sfx.click();
    close();
    on.onBack();
  };
  el.querySelector<HTMLButtonElement>('.rm-play')!.onclick = play;
  el.querySelectorAll<HTMLButtonElement>('.rm-stage').forEach((b) => {
    b.onclick = () => {
      if (Number(b.dataset.i) === run.stage) return play();
      // a stage already won, or one still locked: the banner just shakes
      gsap.fromTo(b, { x: -6 }, { x: 0, duration: 0.45, ease: 'elastic.out(3, 0.3)', clearProps: 'transform' });
    };
  });
  const ab = el.querySelector<HTMLButtonElement>('.rm-abandon')!;
  let sure = false;
  ab.onclick = () => {
    sfx.click();
    if (!sure) {
      sure = true;
      ab.textContent = t('run.abandonSure');
      ab.classList.add('sure');
      return;
    }
    close();
    on.onAbandon();
  };
  return close;
}

/** One Trick Card to choose, as a shield: the rarity's frame, ribbon and light, the art, the name. */
function rewardBadge(id: TrumpId) {
  const tr = TRUMPS.find((x) => x.id === id)!;
  const cat = catInfo(tr.category);
  const level = RARITIES.indexOf(tr.rarity) + 1;
  const pips = Array.from({ length: 5 }, (_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('');
  const b = h('button', 'rb');
  b.dataset.rarity = tr.rarity;
  b.dataset.id = id;
  b.innerHTML =
    `<span class="rb-beam"></span>` +
    `<span class="rb-lift"><span class="rb-frame"><span class="rb-shield"><span class="rb-in">` +
    `<span class="rb-art">${trumpFace(id)}</span>` +
    `<span class="rb-pips">${pips}</span>` +
    `<span class="rb-body"><span class="rb-cat" data-cat="${cat.id}">${cat.icon}${cat.name}</span><b class="rb-name">${t(`tr.${id}`)}</b><small class="rb-desc">${t(`tr.${id}.d`)}</small></span>` +
    `</span></span></span>` +
    `<span class="rb-ribbon">${t(`rar.${tr.rarity}`)}</span>` +
    `<span class="rb-check">${ICONS.check}</span></span>`;
  return b;
}

/**
 * After a stage: three Trick Cards to choose from. Tap one to pick it (tap it again, or TAKE IT, to
 * keep it), shuffle them once for three new ones, or skip. With a full hand they can only be looked at.
 */
export function showReward(host: HTMLElement, run: RunState, title: string, choices: TrumpId[], sfx: Sfx, done: (id: TrumpId | null) => void, reroll?: () => TrumpId[]) {
  const full = run.tricks.length >= MAX_TRUMPS;
  let picked: TrumpId | null = null;
  let shuffles = reroll && !full ? 1 : 0;
  let over = false;
  const el = h('div', 'screen runreward live');
  el.style.setProperty('--wc', worldColor(run.world));
  el.innerHTML =
    `<div class="rm-sky"></div><div class="rm-stars"></div><div class="rr-burst"></div>` +
    `<div class="rr-title"><span class="rr-ribbon">${title}</span><b class="gold-text">${t('run.pickTitle')}</b><small class="${full ? 'warn' : ''}">${full ? t('run.handFull') : t('run.pickHint')}</small></div>` +
    `<div class="rr-cards${full ? ' full' : ''}"></div>` +
    `<div class="rr-actions">` +
    `<button class="vbtn gold rr-take" disabled><span class="face">${ICONS.deal}<span class="txt">${t('run.take')}</span></span></button>` +
    `<div class="rr-row">` +
    `<button class="vbtn gold rr-reroll"${shuffles ? '' : ' disabled'}><span class="face">${ICONS.dice}<span class="txt">${t('run.reroll')}</span></span><em class="rr-count">${shuffles}</em></button>` +
    `<button class="vbtn blue rr-skip"><span class="face"><span class="txt">${t('run.skip')}</span></span></button>` +
    `</div></div>`;
  const row = el.querySelector<HTMLElement>('.rr-cards')!;
  const take = el.querySelector<HTMLButtonElement>('.rr-take')!;
  const shuffle = el.querySelector<HTMLButtonElement>('.rr-reroll')!;

  const finish = (id: TrumpId | null) => {
    if (over) return;
    over = true;
    const chosen = id ? row.querySelector<HTMLElement>(`.rb[data-id="${id}"]`) : null;
    if (chosen) gsap.to(chosen, { y: -90, scale: 1.15, opacity: 0, duration: 0.5, ease: 'power2.in' });
    gsap.to(el, { opacity: 0, duration: 0.3, delay: chosen ? 0.45 : 0, onComplete: () => el.remove() });
    setTimeout(() => done(id), chosen ? 700 : 300);
  };
  const select = (id: TrumpId | null) => {
    picked = id;
    row.classList.toggle('has-sel', !!id);
    row.querySelectorAll<HTMLElement>('.rb').forEach((b) => b.classList.toggle('sel', b.dataset.id === id));
    take.disabled = !id;
  };
  const deal = (ids: TrumpId[]) => {
    select(null);
    row.replaceChildren(
      ...ids.map((id) => {
        const b = rewardBadge(id);
        const tr = TRUMPS.find((x) => x.id === id)!;
        b.onclick = () => {
          if (over) return;
          if (full) {
            gsap.fromTo(b, { x: -5 }, { x: 0, duration: 0.45, ease: 'elastic.out(3, 0.3)', clearProps: 'transform' });
            return;
          }
          if (picked === id) {
            sfx.trumpDraw(tr.rarity, false);
            return finish(id);
          }
          sfx.click();
          select(id);
        };
        return b;
      }),
    );
    gsap.from(row.children, { y: 80, rotationY: 180, opacity: 0, duration: 0.6, stagger: 0.15, ease: 'back.out(1.4)', clearProps: 'transform,opacity' });
  };

  take.onclick = () => {
    if (!picked || over) return;
    sfx.trumpDraw(TRUMPS.find((x) => x.id === picked)!.rarity, false);
    finish(picked);
  };
  shuffle.onclick = () => {
    if (!reroll || shuffles <= 0 || over) return;
    shuffles--;
    shuffle.disabled = true;
    shuffle.querySelector('.rr-count')!.textContent = String(shuffles);
    sfx.play('shuffle', { vol: 0.6 });
    select(null);
    // the three cards turn away and three new ones are dealt (never the same three)
    let next = reroll();
    for (let i = 0; i < 6 && next.every((id) => choices.includes(id)); i++) next = reroll();
    choices = next;
    gsap.to(row.children, { rotationY: -90, opacity: 0, duration: 0.25, stagger: 0.06, ease: 'power2.in', onComplete: () => deal(next) });
  };
  el.querySelector<HTMLButtonElement>('.rr-skip')!.onclick = () => {
    sfx.click();
    finish(null);
  };

  host.appendChild(el);
  deal(choices);
  gsap.from(el.querySelector('.rr-title'), { scale: 0.5, opacity: 0, duration: 0.5, ease: 'back.out(1.8)' });
  gsap.from(el.querySelector('.rr-actions'), { y: 40, opacity: 0, duration: 0.45, delay: 0.6, clearProps: 'transform,opacity' });
}

/** The end of a Free Battle: victory or defeat, then another duel or the menu. */
export function showDuelResult(host: HTMLElement, won: boolean, foe: string, sfx: Sfx, on: { again: () => void; title: () => void }) {
  const el = h('div', `screen runover${won ? ' won' : ''} live`);
  el.innerHTML =
    `<div class="ro-title"><b>${t(won ? 'free.win' : 'free.lose')}</b><small>${t(won ? 'free.beat' : 'free.lost', { name: foe })}</small></div>` +
    `<div class="ro-actions"><button class="vbtn green ro-again"><span class="face"><span class="txt">${t('free.again')}</span></span></button><button class="vbtn blue ro-title-btn"><span class="face"><span class="txt">${t('free.menu')}</span></span></button></div>`;
  host.appendChild(el);
  gsap.from(el.querySelector('.ro-title'), { scale: 1.6, opacity: 0, duration: 0.6, ease: 'power3.out' });
  const close = () => gsap.to(el, { opacity: 0, duration: 0.25, onComplete: () => el.remove() });
  el.querySelector<HTMLButtonElement>('.ro-again')!.onclick = () => {
    sfx.click();
    close();
    on.again();
  };
  el.querySelector<HTMLButtonElement>('.ro-title-btn')!.onclick = () => {
    sfx.click();
    close();
    on.title();
  };
}

/** The end of a run: how far it got, and the record. */
export function showRunOver(host: HTMLElement, run: RunState, newBest: boolean, sfx: Sfx, on: { again: () => void; title: () => void }) {
  const best = loadBest();
  // the Trick Cards the run carried (with any set aside for a Short Hands boss) are lost with it
  const gone = [...run.tricks, ...run.stash];
  const lost = gone.length;
  const hand = lost ? `<div class="ro-hand">${gone.map((id) => card(id).outerHTML).join('')}</div>` : '';
  const el = h('div', 'screen runover live');
  el.innerHTML =
    `<div class="ro-title"><b>${t('run.over')}</b><small>${t('run.reached', { s: stageLabel(run.world, run.stage) })} · ${worldName(run.world)}</small></div>` +
    (newBest ? `<div class="ro-best new">${t('run.newBest')}</div>` : best ? `<div class="ro-best">${t('run.best', { s: stageLabel(best.world, best.stage) })}</div>` : '') +
    `<div class="ro-reset"><span>${t('run.reset')}</span><span>${lost ? (lost === 1 ? t('run.lostOne') : t('run.lostHand', { n: lost })) : t('run.lostNone')}</span>${hand}</div>` +
    `<div class="ro-actions"><button class="vbtn green ro-again"><span class="face"><span class="txt">${t('run.again')}</span></span></button><button class="vbtn blue ro-title-btn"><span class="face"><span class="txt">${t('run.toTitle')}</span></span></button></div>`;
  host.appendChild(el);
  gsap.from(el.querySelector('.ro-title'), { scale: 1.6, opacity: 0, duration: 0.6, ease: 'power3.out' });
  if (newBest) gsap.from(el.querySelector('.ro-best'), { scale: 0, duration: 0.5, delay: 0.5, ease: 'back.out(2.2)' });
  const close = () => gsap.to(el, { opacity: 0, duration: 0.25, onComplete: () => el.remove() });
  el.querySelector<HTMLButtonElement>('.ro-again')!.onclick = () => {
    sfx.click();
    close();
    on.again();
  };
  el.querySelector<HTMLButtonElement>('.ro-title-btn')!.onclick = () => {
    sfx.click();
    close();
    on.title();
  };
}

