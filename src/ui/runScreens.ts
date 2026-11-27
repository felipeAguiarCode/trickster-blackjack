import gsap from 'gsap';
import type { Sfx } from '../audio/sfx';
import { t } from '../core/i18n';
import { money } from '../core/wallet';
import { trumpFace } from '../games/trump21/cardArt';
import { catInfo } from '../games/trump21/categories';
import { TRUMPS, type TrumpId } from '../games/trump21/rules';
import { deckChanges, DECKS, DEFAULT_DECK, STAKES, WORLD_COUNT, type DeckDef, type DeckId } from '../games/trump21/progression';
import {
  BOSS,
  bossText,
  bossTitle,
  deckDef,
  deckLines,
  handCap,
  loadBest,
  minBetOf,
  rivalOf,
  RUN_LENGTH,
  saveRun,
  stageIndex,
  stageLabel,
  runMaxRarity,
  tableBankroll,
  tableName,
  TRICKSTER_TABLE,
  worldColor,
  worldDef,
  worldName,
  type RunState,
  type StakesState,
} from '../games/trump21/run';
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

/**
 * The Trump 21 cards fanned behind each stage's rival, and the felt the stage's banner is cut from
 * (the last: the boss's). The table's felt at the duel matches: green, blue, red (FELTS).
 */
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

/** One table of the world as a banner: the rival, the bankrolls and where the run stands. */
function stageBanner(run: RunState, i: number) {
  const boss = i === BOSS;
  const state = i < run.stage ? 'done' : i === run.stage ? 'now' : 'locked';
  const rival = rivalOf(run, run.world, i);
  const rule = boss ? run.bosses[run.world] : null;
  const name = tableName(run.world, i);
  const label = boss ? '♛' : name.replace('Table ', '');
  // a Royal Table (its ribbon says so) is a Trickster Table: its random effect, by name
  const sub = rule ? `<i class="rs-tt">${TRICKSTER_TABLE}</i> ${bossTitle(run)}` : name;
  const bet = t('run.baseBet', { n: money(minBetOf(run)) });
  const info = rule ? bossText(run) : state === 'now' ? t('run.stacks', { a: money(run.player), b: money(run.rival) }) : bet;
  const stack = state === 'now' ? money(run.rival) : money(tableBankroll(run.world, i, run.stake));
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
    (boss ? `<span class="rs-royal">ROYAL TABLE</span>` : '') +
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
  const worlds = Array.from({ length: WORLD_COUNT }, (_, i) => `<i class="${i + 1 < run.world ? 'done' : i + 1 === run.world ? 'now' : ''}"></i>`).join('');
  const stages = Array.from({ length: BOSS + 1 }, (_, i) => stageBanner(run, i)).join('');
  const wd = worldDef(run.world);
  const stake = STAKES[(run.stake ?? 1) - 1];
  const battle = stageIndex(run.world, run.stage) + 1;
  el.innerHTML =
    `<div class="rm-sky"></div><div class="rm-stars"></div><div class="rm-stars two"></div>` +
    `<div class="rm-head"><button class="sc-back rm-back">${ICONS.chevron}</button>` +
    `<div class="rm-title"><small style="color:${deckDef(run).color}">${t(`deck.${deckDef(run).id}`)}${(run.stake ?? 1) > 1 ? ` · <i style="color:${stake.color}">${stake.name}</i>` : ''}</small>` +
    `<b class="gold-text">${t('run.world', { n: String(run.world).padStart(2, '0') })}</b><em>${worldName(run.world)}</em>` +
    `<span class="rm-tags"><i class="rm-diff">${t(wd.difficulty)}</i><i>${t(`spec.${wd.specialty}`)}</i>${rarityTag(run)}</span><span class="rm-worlds">${worlds}</span></div>` +
    `<div class="rm-prog"><span>${t('run.progress', { i: battle, n: RUN_LENGTH })}</span><i style="--p:${((battle - 1) / RUN_LENGTH) * 100}%"></i>` +
    `<em>${best ? t('run.best', { s: stageLabel(best.world, best.stage) }) : t('run.noBest')}</em></div></div>` +
    `<div class="rm-list">${stages}</div>` +
    // the Trick Cards you carry to the next table (five at most)
    `<div class="rm-foot"><div class="rm-tricks"><small>${t('run.yourTricks')} <b>${run.tricks.length}/${handCap(run)}</b></small><div class="rm-hand"></div></div>` +
    `<button class="vbtn ${boss ? 'red' : 'green'} rm-play"><span class="face"><span class="txt">${t(boss ? 'run.fight' : 'run.play')}</span></span></button><button class="rm-abandon">${t('run.abandon')}</button></div>`;
  const hand = el.querySelector('.rm-hand')!;
  if (run.tricks.length) for (const id of run.tricks) hand.appendChild(card(id));
  else hand.innerHTML = `<span class="rm-none">${t('run.none')}</span>`;
  host.appendChild(el);
  fitTitles(el);

  // World Start: a new hall opens with its name, its difficulty and its Royal Table's boss
  if (run.stage === 0 && run.seenWorld !== run.world) {
    run.seenWorld = run.world;
    saveRun(run);
    worldIntro(el, run, sfx);
  }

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

/** A table condition, as a tag: the rarest Trick Card dealt at this world's tables (to both sides; the deck may shift it). */
const rarityTag = (run: RunState) => {
  const r = runMaxRarity(run);
  return `<i class="rm-rar" data-rarity="${r}">${t('run.maxRarity', { r: t(`rar.${r}`) })}</i>`;
};

/** World Start: the hall's opening card over the map (tap, or it goes by itself). */
function worldIntro(map: HTMLElement, run: RunState, sfx: Sfx) {
  const wd = worldDef(run.world);
  const box = h('div', 'rm-intro');
  box.style.setProperty('--wc', wd.color);
  box.innerHTML =
    `<div class="ri-card"><small>${t('run.world', { n: String(run.world).padStart(2, '0') })}</small><b class="gold-text">${wd.hall}</b>` +
    `<span class="ri-tags"><i class="rm-diff">${t(wd.difficulty)}</i><i>${t(`spec.${wd.specialty}`)}</i>${rarityTag(run)}</span>` +
    `<em>${t('run.worldBoss', { boss: wd.boss })}</em>` +
    (run.bosses[run.world] ? `<span class="ri-tt"><i>${TRICKSTER_TABLE}</i>${bossTitle(run)}</span>` : '') +
    `<span class="ri-tap">${t('run.tapGo')}</span></div>`;
  map.appendChild(box);
  sfx.bossIntro();
  gsap.from(box.querySelector('.ri-card'), { scale: 0.6, opacity: 0, duration: 0.5, ease: 'back.out(1.6)' });
  let gone = false;
  const go = () => {
    if (gone) return;
    gone = true;
    gsap.to(box, { opacity: 0, duration: 0.35, onComplete: () => box.remove() });
  };
  box.onclick = () => {
    sfx.click();
    go();
  };
  setTimeout(go, 3600);
}

/** A Trick Card as a real card: its face (art, name, category, rarity) and, behind it, the deck's back. */
function rewardCard(id: TrumpId, back: string) {
  const tr = TRUMPS.find((x) => x.id === id)!;
  const el = h('div', 'rp-card');
  el.dataset.rarity = tr.rarity;
  el.dataset.id = id;
  el.innerHTML =
    `<div class="rp-inner">` +
    `<div class="rp-face rp-front"><div class="trump big" data-rarity="${tr.rarity}">${trumpInner({ face: trumpFace(id), name: t(`tr.${id}`), cat: catInfo(tr.category) })}</div></div>` +
    `<div class="rp-face rp-back"><img alt="" src="${back}"></div>` +
    `</div>` +
    `<div class="rp-cap"><i data-rarity="${tr.rarity}">${t(`rar.${tr.rarity}`)}</i><small>${t(`tr.${id}.d`)}</small></div>`;
  return el;
}

/**
 * After a table: the Trick Cards to choose from are shown face up for a moment, then turned over
 * and shuffled on the table like a street dealer's cards; you pick one face down and it is yours
 * (the others turn over to show what they were). With a full hand they are only shown.
 */
export function showReward(host: HTMLElement, run: RunState, title: string, choices: TrumpId[], sfx: Sfx, done: (id: TrumpId | null) => void) {
  const full = run.tricks.length >= handCap(run);
  const dk = deckDef(run);
  const back = cardDataURL('back', 220, dk.back, dk.pattern);
  const el = h('div', 'screen runreward live');
  el.style.setProperty('--wc', worldColor(run.world));
  el.innerHTML =
    `<div class="rm-sky"></div><div class="rm-stars"></div><div class="rr-burst"></div>` +
    `<div class="rr-title"><span class="rr-ribbon">${title}</span><b class="gold-text">${t('run.pickTitle')}</b><small class="${full ? 'warn' : ''}">${full ? t('run.handFull') : t('run.memorize')}</small><span class="rp-timer"><i></i></span></div>` +
    `<div class="rp-table"></div>` +
    `<div class="rp-got"></div>` +
    `<div class="rr-actions"><button class="vbtn gold rp-go" disabled><span class="face"><span class="txt">${t('run.continue')}</span></span></button></div>`;
  const table = el.querySelector<HTMLElement>('.rp-table')!;
  const hint = el.querySelector<HTMLElement>('.rr-title small')!;
  const got = el.querySelector<HTMLElement>('.rp-got')!;
  const go = el.querySelector<HTMLButtonElement>('.rp-go')!;
  const cards = choices.map((id) => rewardCard(id, back));
  cards.forEach((c) => table.appendChild(c));
  host.appendChild(el);

  // where each of the slots sits on the table (the cards move between them)
  const n = cards.length;
  const w = cards[0].offsetWidth;
  // four choices or more (a deck's extra one) are dealt a little smaller, so the row fits the table
  const fit = Math.min(1, (table.clientWidth * 0.96) / (w * (1.14 * (n - 1) + 1)));
  if (fit < 1) gsap.set(cards, { scale: fit });
  const slotX = (i: number) => (i - (n - 1) / 2) * w * 1.14 * fit;
  const inner = (c: HTMLElement) => c.querySelector<HTMLElement>('.rp-inner')!;
  let picked: TrumpId | null = null;
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    gsap.to(el, { opacity: 0, duration: 0.3, onComplete: () => el.remove() });
    setTimeout(() => done(picked), 320);
  };
  go.onclick = () => {
    sfx.click();
    finish();
  };

  // 1) dealt face up, to be remembered
  cards.forEach((c, i) => gsap.set(c, { x: slotX(i) }));
  gsap.from(el.querySelector('.rr-title'), { scale: 0.5, opacity: 0, duration: 0.5, ease: 'back.out(1.8)' });
  gsap.from(cards, { y: -260, rotation: () => gsap.utils.random(-25, 25), opacity: 0, duration: 0.55, stagger: 0.14, ease: 'back.out(1.3)', delay: 0.25 });
  sfx.play('fan', { vol: 0.6 });
  if (full) {
    // a full hand: nothing to take, the cards are only shown
    go.disabled = false;
    el.querySelector('.rp-timer')!.remove();
    return;
  }
  const memo = 3.2;
  gsap.fromTo(el.querySelector('.rp-timer i'), { scaleX: 1 }, { scaleX: 0, duration: memo, ease: 'none', delay: 0.9 });

  const wait = (sec: number) => new Promise((r) => setTimeout(r, sec * 1000));
  void (async () => {
    await wait(0.9 + memo);
    if (over) return;
    // 2) turned over (the memory bar has run out: it goes)
    el.querySelector('.rp-timer')?.remove();
    el.classList.add('hidden-faces');
    sfx.play('fan', { vol: 0.7 });
    await Promise.all(cards.map((c, i) => new Promise<void>((r) => gsap.to(inner(c), { rotationY: 180, duration: 0.45, delay: i * 0.12, ease: 'power2.inOut', onComplete: () => r() }))));
    await wait(0.25);
    // 3) shuffled: pairs of cards change places, faster and faster
    hint.textContent = t('run.shuffling');
    sfx.play('shuffle', { vol: 0.6 });
    const order = cards.map((_, i) => i);
    const swaps = 6 + Math.floor(Math.random() * 3);
    for (let k = 0; k < swaps; k++) {
      const a = Math.floor(Math.random() * n);
      let b = Math.floor(Math.random() * (n - 1));
      if (b >= a) b++;
      const ca = cards[order[a]];
      const cb = cards[order[b]];
      [order[a], order[b]] = [order[b], order[a]];
      const dur = Math.max(0.16, 0.34 - k * 0.025);
      sfx.play('slide', { vol: 0.5 });
      await Promise.all([
        new Promise<void>((r) => gsap.to(ca, { x: slotX(b), duration: dur, ease: 'power2.inOut', onComplete: () => r() })),
        new Promise<void>((r) => gsap.to(cb, { x: slotX(a), duration: dur, ease: 'power2.inOut', onComplete: () => r() })),
        gsap.to(ca, { y: -18, duration: dur / 2, yoyo: true, repeat: 1, ease: 'sine.out' }),
        gsap.to(cb, { y: 18, duration: dur / 2, yoyo: true, repeat: 1, ease: 'sine.out' }),
      ]);
    }
    if (over) return;
    // 4) your pick
    hint.textContent = t('run.pickNow');
    cards.forEach((c) => {
      c.classList.add('pickable');
      c.onclick = () => {
        if (picked || over) return;
        picked = c.dataset.id as TrumpId;
        const tr = TRUMPS.find((x) => x.id === picked)!;
        cards.forEach((x) => {
          x.classList.remove('pickable');
          x.onclick = null;
        });
        c.classList.add('chosen');
        sfx.trumpDraw(tr.rarity, false);
        gsap.to(inner(c), { rotationY: 360, duration: 0.6, ease: 'back.out(1.4)' });
        gsap.to(c, { y: -14, scale: 1.08 * fit, duration: 0.4, ease: 'back.out(2)' });
        // the others show what they were
        cards
          .filter((x) => x !== c)
          .forEach((x, i) => {
            x.classList.add('missed');
            gsap.to(inner(x), { rotationY: 360, duration: 0.5, delay: 0.7 + i * 0.12, ease: 'power2.out' });
          });
        el.classList.remove('hidden-faces');
        hint.textContent = '';
        got.innerHTML = `<b>${t('run.youGot', { name: t(`tr.${picked}`) })}</b><small>${t(`tr.${picked}.d`)}</small>`;
        gsap.from(got, { y: 16, opacity: 0, duration: 0.35, delay: 0.3 });
        go.disabled = false;
      };
    });
    gsap.fromTo(cards, { y: 0 }, { y: -6, duration: 0.5, yoyo: true, repeat: 3, stagger: 0.12, ease: 'sine.inOut' });
  })();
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

/** The run won: The Joker beaten, the Stake it was won at, and the next Stake if one opened. */
export function showRunWon(host: HTMLElement, run: RunState, opened: boolean, sfx: Sfx, on: { again: () => void; title: () => void }) {
  const tier = run.stake ?? 1;
  const st = STAKES[tier - 1];
  const next = STAKES[tier];
  const el = h('div', 'screen runover won runwon live');
  el.innerHTML =
    `<div class="rr-burst"></div>` +
    `<div class="ro-title"><b>${t('run.wonTitle')}</b><small>${t('run.wonSub')}</small></div>` +
    `<div class="rw-stake" style="--sc:${st.color}"><i>${st.roman}</i>${t('run.wonStake', { name: st.name })}</div>` +
    `<div class="ro-best">${t('run.chipsLeft', { n: money(run.player) })}</div>` +
    (opened && next ? `<div class="ro-best new">${t('run.newStake', { name: next.name })}</div>` : '') +
    `<div class="ro-actions"><button class="vbtn green ro-again"><span class="face"><span class="txt">${t('run.again')}</span></span></button><button class="vbtn blue ro-title-btn"><span class="face"><span class="txt">${t('run.toTitle')}</span></span></button></div>`;
  host.appendChild(el);
  sfx.win(true);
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

/** A deck's box in CSS 3D: its back on the front and the rear, its colour on the sides, a tuck on top. */
function deckBox(d: DeckDef) {
  const art = cardDataURL('back', 200, d.back, d.pattern);
  const face = (cls: string) => `<div class="dk-face ${cls}"><img alt="" src="${art}"><span class="dk-band">TRICKSTER<small>${t(`deck.${d.id}`)}</small></span></div>`;
  return (
    `<div class="dk-box" style="--dc:${d.color}">` +
    face('dk-front') +
    face('dk-rear') +
    `<div class="dk-face dk-side dk-right"><span>TRICKSTER BLACKJACK</span></div>` +
    `<div class="dk-face dk-side dk-left"><span>TRICKSTER BLACKJACK</span></div>` +
    `<div class="dk-face dk-top"></div><div class="dk-face dk-bottom"></div>` +
    `</div>`
  );
}

/**
 * Before a new run: the deck to play it with, one at a time as a floating, turning deck box (the
 * arrows, or a swipe, show the next ones: the Normal Deck first, then the easiest to the hardest), its effects on
 * your bankroll, your Trick Cards, the rival and the table spelled out below, and, once one above
 * Bronze is open, the Stake.
 */
export function showRunSetup(host: HTMLElement, st: StakesState, sfx: Sfx, on: { start: (deck: DeckId, stake: number) => void; back: () => void }) {
  const el = h('div', 'screen stakepick runsetup live');
  let at = Math.max(0, DECKS.findIndex((d) => d.id === DEFAULT_DECK));
  let stake = st.unlocked;
  el.innerHTML =
    `<div class="sc-head"><button class="sc-back sp-back">${ICONS.chevron}</button><h2 class="gold-text">${t('run.chooseDeck')}</h2></div>` +
    `<div class="sp-body">` +
    `<div class="dk-stage"><button class="dk-arrow prev" aria-label="‹">${ICONS.chevron}</button><div class="dk-float"><div class="dk-spin"></div><div class="dk-shadow"></div></div><button class="dk-arrow next" aria-label="›">${ICONS.chevron}</button></div>` +
    `<div class="dk-dots">${DECKS.map((d) => `<i style="--dc:${d.color}"></i>`).join('')}</div>` +
    `<div class="dk-detail"></div>` +
    (st.unlocked > 1 ? `<div class="dk-stakes"><small>${t('run.stakes')}</small><div class="dk-chips"></div><b class="dk-stake-name"></b><em class="dk-stake-text"></em></div>` : '') +
    `</div><div class="sp-foot"><button class="vbtn green rs-start"><span class="face"><span class="txt">${t('run.start')}</span></span></button></div>`;
  const spin = el.querySelector<HTMLElement>('.dk-spin')!;
  const float = el.querySelector<HTMLElement>('.dk-float')!;
  const detail = el.querySelector<HTMLElement>('.dk-detail')!;
  const dots = [...el.querySelectorAll<HTMLElement>('.dk-dots i')];
  const pips = (d: DeckDef) => Array.from({ length: 5 }, (_, i) => `<i class="${i < d.difficulty ? 'on' : ''}"></i>`).join('');
  /** The deck, aspect by aspect: your bankroll, your Trick Cards, the rival, the table (what it changes, lit). */
  const describe = (d: DeckDef) => {
    const row = (icon: string, label: string, text: string, changed: boolean) =>
      `<div class="dk-row${changed ? ' on' : ''}"><span class="dk-ic">${icon}</span><b>${label}</b><span>${text}</span></div>`;
    const on = deckChanges(d);
    const txt = deckLines(d);
    const none = !on.bank && !on.tricks && !on.rival && !on.table;
    detail.style.setProperty('--dc', d.color);
    detail.innerHTML =
      `<div class="dk-head"><b>${t(`deck.${d.id}`)}</b><span class="dk-pips">${pips(d)}</span><em>${t(`deck.diff.${d.difficulty}`)}</em></div>` +
      row(ICONS.chips, t('deck.aspect.bank'), txt.bank, on.bank) +
      row(ICONS.deal, t('deck.aspect.tricks'), txt.tricks, on.tricks) +
      row(ICONS.crown, t('deck.aspect.rival'), txt.rival, on.rival) +
      row(ICONS.target, t('deck.aspect.table'), txt.table, on.table) +
      (none ? `<div class="dk-none">${t('deck.none')}</div>` : '');
  };
  const show = () => {
    const d = DECKS[at];
    spin.innerHTML = deckBox(d);
    el.style.setProperty('--dc', d.color);
    dots.forEach((x, i) => x.classList.toggle('on', i === at));
    el.querySelector<HTMLButtonElement>('.dk-arrow.prev')!.disabled = at === 0;
    el.querySelector<HTMLButtonElement>('.dk-arrow.next')!.disabled = at === DECKS.length - 1;
    describe(d);
  };
  /** The next deck to the left (easier) or right (harder): the box slides away and the next slides in. */
  let moving = false;
  const go = (dir: number) => {
    const to = at + dir;
    if (moving || to < 0 || to >= DECKS.length) return;
    moving = true;
    sfx.play('slide', { vol: 0.6 });
    gsap.to(float, {
      x: -dir * 140,
      opacity: 0,
      duration: 0.2,
      ease: 'power2.in',
      onComplete: () => {
        at = to;
        show();
        gsap.fromTo(float, { x: dir * 140, opacity: 0 }, { x: 0, opacity: 1, duration: 0.32, ease: 'back.out(1.4)', onComplete: () => void (moving = false) });
        gsap.from(detail, { y: 10, opacity: 0, duration: 0.25 });
      },
    });
  };
  el.querySelector<HTMLButtonElement>('.dk-arrow.prev')!.onclick = () => go(-1);
  el.querySelector<HTMLButtonElement>('.dk-arrow.next')!.onclick = () => go(1);
  dots.forEach((x, i) => (x.onclick = () => go(i - at)));
  // a swipe on the stage: drag left for the next deck, right for the one before
  const stageEl = el.querySelector<HTMLElement>('.dk-stage')!;
  let x0: number | null = null;
  stageEl.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('.dk-arrow')) return;
    x0 = e.clientX;
  });
  const end = (e: PointerEvent) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 30) go(dx < 0 ? 1 : -1);
  };
  stageEl.addEventListener('pointerup', end);
  stageEl.addEventListener('pointerleave', end);
  show();

  const chips = el.querySelector('.dk-chips');
  if (chips) {
    const showStake = () => {
      const s = STAKES[stake - 1];
      el.querySelector('.dk-stake-name')!.textContent = s.name;
      el.querySelector<HTMLElement>('.dk-stake-name')!.style.color = s.color;
      el.querySelector('.dk-stake-text')!.textContent = t(s.text);
    };
    for (const s of STAKES) {
      const open = s.tier <= st.unlocked;
      const c = h('button', `dk-chip${open ? '' : ' locked'}${s.tier === stake ? ' on' : ''}`, open ? s.roman : ICONS.lock);
      c.style.setProperty('--sc', s.color);
      c.onclick = () => {
        if (!open) return;
        sfx.click();
        stake = s.tier;
        chips.querySelectorAll('.dk-chip').forEach((x) => x.classList.toggle('on', x === c));
        showStake();
      };
      chips.appendChild(c);
    }
    showStake();
  }
  host.appendChild(el);
  gsap.from(float, { y: -80, opacity: 0, duration: 0.6, ease: 'back.out(1.5)' });
  const close = () => gsap.to(el, { opacity: 0, duration: 0.25, onComplete: () => el.remove() });
  el.querySelector<HTMLButtonElement>('.rs-start')!.onclick = () => {
    sfx.click();
    close();
    on.start(DECKS[at].id, stake);
  };
  el.querySelector<HTMLButtonElement>('.sp-back')!.onclick = () => {
    sfx.click();
    close();
    on.back();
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

