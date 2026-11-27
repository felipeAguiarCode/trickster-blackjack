import gsap from 'gsap';
import type { Sfx } from '../audio/sfx';
import { t } from '../core/i18n';
import { trumpFace } from '../games/trump21/cardArt';
import { CAT_ICON, catInfo } from '../games/trump21/categories';
import { deckDef, handCap, saveRun, worldColor, type RunState } from '../games/trump21/run';
import { TRUMPS, type Category, type Rarity, type TrumpId } from '../games/trump21/rules';
import { trumpInner } from '../games/trump21/trumpUi';
import { cardDataURL } from '../table/cardFaces';
import './booster.css';
import { ICONS } from './icons';
import { SparkFx } from './sparkFx';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

/** A booster pack: its Trick Cards, and the one category they all belong to (none: a Royal Table's pack of rare cards). */
export interface PackDef {
  ids: TrumpId[];
  cat?: Category;
}

/** Each rarity's light. */
const RAR: Record<Rarity, string> = { common: '#a7afba', uncommon: '#62c771', rare: '#5b95f5', epic: '#ad78f2', legendary: '#f2c14e' };
const GOLD = ['#fff1c4', '#ffd76a', '#f2c14e'];
const FIRE = ['#ff6a2a', '#ffb347', '#ffe39a'];
/** The packs to choose from stand at this size, side by side. */
const SMALL = 0.56;
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));
const info = (id: TrumpId) => TRUMPS.find((x) => x.id === id)!;

/** A crimped seal as a clip-path: a zigzag of `teeth` along the top or the bottom edge, `depth` in % of the height. */
function crimp(edge: 'top' | 'bottom', teeth: number, depth: number) {
  const n = teeth * 2;
  const pts: string[] = [];
  if (edge === 'top') {
    for (let i = 0; i <= n; i++) pts.push(`${((i / n) * 100).toFixed(2)}% ${i % 2 ? 0 : depth}%`);
    pts.push('100% 100%', '0% 100%');
  } else {
    pts.push('0% 0%', '100% 0%');
    for (let i = n; i >= 0; i--) pts.push(`${((i / n) * 100).toFixed(2)}% ${i % 2 ? 100 : 100 - depth}%`);
  }
  return `polygon(${pts.join(',')})`;
}

/**
 * A pack, standing in its place on the stage: foil in its colour (a category's, or the deck's for a
 * Royal Table's pack), a crimped seal at either end, the seam to tear near the top, and on the front
 * its emblem (the category's symbol, or a crown), its name and what it holds.
 */
function packEl(def: PackDef) {
  const cat = def.cat;
  const name = cat ? t(`cat.${cat}`) : t('bp.booster');
  // a long category name gets a smaller type, to fit across the pack
  const size = Math.min(6.6, (6.6 * 7.5) / Math.max(7.5, name.length));
  const place = h('div', 'bp-place');
  place.innerHTML =
    `<div class="bp-holder"><div class="bp-pack"${cat ? ` data-cat="${cat}"` : ''}>` +
    `<div class="bp-glow"></div>` +
    `<div class="bp-body"><i class="bp-foil"></i><i class="bp-ridges"></i>` +
    `<div class="bp-art"><span class="bp-brand">TRICKSTER</span><span class="bp-emblem">${cat ? CAT_ICON[cat] : ICONS.crown}</span>` +
    `<b style="font-size:calc(${size.toFixed(2)} * var(--u))">${name}</b><small>${t(cat ? 'bp.catSub' : 'bp.sub', { n: def.ids.length })}</small></div></div>` +
    `<div class="bp-top"><i class="bp-foil"></i><i class="bp-ridges"></i></div>` +
    `<div class="bp-tear"><i class="bp-cut"></i><i class="bp-hint"></i></div><div class="bp-seam"></div>` +
    `</div></div>`;
  place.querySelector<HTMLElement>('.bp-top')!.style.clipPath = crimp('top', 13, 24);
  place.querySelector<HTMLElement>('.bp-body')!.style.clipPath = crimp('bottom', 13, 3.4);
  return place;
}

/** A Trick Card out of the pack: its face (with a shine and, for the rarest, a holo sheen), the deck's back, its caption. */
function packCard(id: TrumpId, back: string) {
  const tr = info(id);
  const el = h('div', 'bp-card');
  el.dataset.rarity = tr.rarity;
  el.style.setProperty('--rc', RAR[tr.rarity]);
  el.innerHTML =
    `<i class="bp-aura"></i><i class="bp-beams"></i>` +
    `<div class="rp-inner">` +
    `<div class="rp-face rp-front"><div class="trump big" data-rarity="${tr.rarity}">${trumpInner({ face: trumpFace(id), name: t(`tr.${id}`), cat: catInfo(tr.category) })}</div><i class="bp-holo"></i><i class="bp-shine"></i></div>` +
    `<div class="rp-face rp-back"><img alt="" src="${back}"></div>` +
    `</div>` +
    `<div class="rp-cap"><i style="color:${RAR[tr.rarity]}">${t(`rar.${tr.rarity}`)}</i><small>${t(`tr.${id}.d`)}</small></div>`;
  return el;
}

/** A Trick Card in a slot of the hand. */
function handCard(id: TrumpId) {
  const tr = info(id);
  const el = h('div', 'trump');
  el.dataset.rarity = tr.rarity;
  el.innerHTML = trumpInner({ face: trumpFace(id), name: t(`tr.${id}`), cat: catInfo(tr.category) });
  return el;
}

/**
 * A table won opens boosters. After an ordinary table three packs stand side by side, each of one
 * category (its symbol on the front, what it is for below it): pick one and it comes forward. A
 * Royal Table leaves a single pack of rare cards. Swipe across the pack's top (or tap it) and it
 * tears open: light leaks from the seam while it shakes, the top flies off in a flash and a burst
 * of sparks, and its Trick Cards rise out of it. They turn over one by one, each in its rarity's
 * light (the last held back a moment if it is Epic or Legendary, a Legendary with a flash of its
 * own). You pick one and it flies down into your hand and locks into its slot; with a full hand you
 * first discard one of yours, which burns away, and the new card takes its place. Or keep your hand
 * as it is. `done` gets the hand to carry on with.
 */
export function showBooster(host: HTMLElement, run: RunState, title: string, packs: PackDef[], sfx: Sfx, done: (tricks: TrumpId[]) => void) {
  const choosing = packs.length > 1;
  const dk = deckDef(run);
  const cap = handCap(run);
  const hand = [...run.tricks];
  const back = cardDataURL('back', 220, dk.back, dk.pattern);
  const el = h('div', 'screen booster live');
  el.style.setProperty('--wc', worldColor(Math.max(1, run.world - 1)));
  el.style.setProperty('--dc', dk.color);
  el.innerHTML =
    `<div class="rm-sky"></div><div class="rm-stars"></div><div class="bp-rays"></div>` +
    `<div class="rr-title bp-title"><span class="rr-ribbon">${title}</span><b class="gold-text">${t(choosing ? 'bp.pickTitle' : 'bp.title')}</b><small>${t(choosing ? 'bp.pickHint' : 'bp.swipe')}</small></div>` +
    `<div class="bp-stage"></div>` +
    `<div class="bp-info"></div>` +
    `<div class="bp-handbox"><small>${t('bp.hand')} <b class="bp-count"></b></small><div class="bp-hand"></div></div>` +
    `<div class="bp-actions"><button class="vbtn gold bp-open off"><span class="face"><span class="txt">${t('bp.open')}</span></span></button>` +
    `<button class="vbtn gold bp-take off"><span class="face"><span class="txt">${t('bp.take')}</span></span></button>` +
    `<button class="vbtn gold bp-go off"><span class="face"><span class="txt">${t('run.continue')}</span></span></button>` +
    `<button class="bp-link bp-skip off">${t('bp.skip')}</button><button class="bp-link bp-back off">${t('bp.back')}</button></div>` +
    `<div class="bp-flash"></div>`;
  host.appendChild(el);
  const fx = new SparkFx(el);
  const q = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const stage = q('.bp-stage');
  const titleB = q('.bp-title b');
  const hint = q('.bp-title small');
  const infoBox = q('.bp-info');
  const count = q('.bp-count');
  const flash = q('.bp-flash');
  const openBtn = q<HTMLButtonElement>('.bp-open');
  const take = q<HTMLButtonElement>('.bp-take');
  const go = q<HTMLButtonElement>('.bp-go');
  const skip = q<HTMLButtonElement>('.bp-skip');
  const backBtn = q<HTMLButtonElement>('.bp-back');
  const show = (b: HTMLElement, on: boolean) => b.classList.toggle('off', !on);
  // the size of a unit, in px (the screen's layout unit, --u)
  const probe = h('i');
  probe.style.cssText = 'position:absolute;visibility:hidden;width:calc(100 * var(--u))';
  el.appendChild(probe);
  const u = probe.offsetWidth / 100 || el.clientWidth / 100;
  probe.remove();

  // ---- the hand: a slot for each card you may hold
  const slots: HTMLElement[] = [];
  const handEl = q('.bp-hand');
  for (let i = 0; i < cap; i++) {
    const s = h('div', 'bp-slot');
    if (hand[i]) s.appendChild(handCard(hand[i]));
    else s.classList.add('empty');
    handEl.appendChild(s);
    slots.push(s);
  }
  const counted = () => (count.textContent = `${hand.length}/${cap}`);
  counted();

  // ---- the packs on the stage
  const places = packs.map((def) => stage.appendChild(packEl(def)));
  let ids: TrumpId[] = [];
  let place!: HTMLElement;
  let holder!: HTMLElement;
  let pack!: HTMLElement;
  let top!: HTMLElement;
  let cut!: HTMLElement;
  let seam!: HTMLElement;
  /** The pack to open: the only one, or the one chosen. */
  const use = (k: number) => {
    place = places[k];
    holder = place.querySelector('.bp-holder')!;
    pack = place.querySelector('.bp-pack')!;
    top = place.querySelector('.bp-top')!;
    cut = place.querySelector('.bp-cut')!;
    seam = place.querySelector('.bp-seam')!;
    ids = packs[k].ids;
  };

  // ---- the entrance
  fx.setAmbient(6, GOLD);
  gsap.from(q('.bp-title'), { y: -30, opacity: 0, duration: 0.5, ease: 'power3.out' });
  gsap.from(q('.bp-handbox'), { y: 40, opacity: 0, duration: 0.45, delay: 0.45 });
  setTimeout(() => sfx.boosterDrop(), 350);

  let closed = false;
  const finish = (tricks: TrumpId[]) => {
    if (closed) return;
    closed = true;
    gsap.to(el, {
      opacity: 0,
      duration: 0.35,
      onComplete: () => {
        fx.destroy();
        el.remove();
      },
    });
    setTimeout(() => done(tricks), 360);
  };

  // ---- the tear: swipe across the seam (a tap, or a short swipe, tears the rest of the way)
  let progress = 0;
  let opened = false;
  let x0: number | null = null;
  const setCut = (p: number) => {
    progress = Math.max(progress, Math.min(1, p));
    cut.style.width = `${progress * 100}%`;
  };
  const sparkAtTip = (n: number) => {
    const tip = fx.at(cut, 1, 0.5);
    fx.burst(tip.x, tip.y, GOLD, { n, speed: 170, life: 0.5, gravity: 320, size: 2.4, kinds: ['spark', 'spark', 'glint'] });
  };
  const arm = () => {
    pack.addEventListener('pointerdown', (e) => {
      if (opened) return;
      x0 = e.clientX;
      pack.setPointerCapture(e.pointerId);
    });
    pack.addEventListener('pointermove', (e) => {
      if (x0 === null || opened) return;
      const w = pack.getBoundingClientRect().width;
      const p = Math.abs(e.clientX - x0) / (w * 0.85);
      if (p > progress + 0.035) {
        setCut(p);
        sparkAtTip(5);
        sfx.tearTick();
      }
      if (progress >= 1) void open();
    });
    const release = () => {
      if (x0 === null || opened) return;
      x0 = null;
      void open();
    };
    pack.addEventListener('pointerup', release);
    pack.addEventListener('pointercancel', release);
  };

  // ---- three packs to choose from (after an ordinary table): side by side, small, each its category
  const caps: HTMLElement[] = [];
  let packSel = -1;
  let packOpen = false;
  const selectPack = (k: number) => {
    if (packOpen) return;
    if (packSel === k) return void openPack();
    packSel = k;
    sfx.click();
    sfx.trumpLift();
    places.forEach((p, i) => {
      p.classList.toggle('sel', i === k);
      p.classList.toggle('dim', i !== k);
    });
    caps.forEach((c, i) => c.classList.toggle('dim', i !== k));
    show(openBtn, true);
  };
  /** The pack chosen comes forward to be opened; the others go. */
  const openPack = async () => {
    if (packSel < 0 || packOpen) return;
    packOpen = true;
    sfx.click();
    show(openBtn, false);
    use(packSel);
    places.forEach((p, i) => {
      p.onclick = null;
      if (i !== packSel) gsap.to(p, { y: 30 * u, opacity: 0, scale: 0.3, duration: 0.45, ease: 'power2.in', onComplete: () => p.remove() });
    });
    caps.forEach((c) => gsap.to(c, { opacity: 0, duration: 0.3, onComplete: () => c.remove() }));
    place.classList.remove('sel', 'dim', 'choice');
    titleB.textContent = t('bp.title');
    hint.textContent = t('bp.swipe');
    sfx.boosterDrop();
    await gsap.to(place, { x: 0, y: 0, scale: 1, duration: 0.65, ease: 'back.out(1.3)' });
    arm();
  };
  openBtn.onclick = () => void openPack();
  if (choosing) {
    const n = packs.length;
    const gap = Math.min(31, 92 / n);
    places.forEach((p, k) => {
      const x = (k - (n - 1) / 2) * gap * u;
      const cat = packs[k].cat!;
      p.classList.add('choice');
      p.querySelector<HTMLElement>('.bp-holder')!.style.animationDelay = `${-k * 1.1}s`;
      gsap.set(p, { x, y: -6 * u, scale: SMALL });
      const c = h('div', 'bp-pcap', `<b>${t(`cat.${cat}`)}</b><small>${t(`cat.${cat}.d`)}</small>`);
      c.dataset.cat = cat;
      gsap.set(c, { x });
      stage.appendChild(c);
      caps.push(c);
      p.onclick = () => selectPack(k);
      c.onclick = () => selectPack(k);
    });
    gsap.from(places, { y: -40 * u, scale: 0.2, opacity: 0, rotation: -12, duration: 0.75, stagger: 0.12, ease: 'back.out(1.5)', delay: 0.15 });
    gsap.from(caps, { opacity: 0, y: 10, duration: 0.4, stagger: 0.12, delay: 0.6 });
  } else {
    use(0);
    gsap.from(pack, { y: -140, scale: 0.55, opacity: 0, rotation: -14, duration: 0.85, ease: 'back.out(1.5)', delay: 0.15 });
    arm();
  }

  const cards: HTMLElement[] = [];
  const open = async () => {
    if (opened) return;
    opened = true;
    holder.classList.add('still');
    hint.textContent = '';
    // the rest of the seam rips, in a run of sparks
    const rip = { p: progress };
    await gsap.to(rip, {
      p: 1,
      duration: 0.06 + 0.3 * (1 - progress),
      ease: 'none',
      onUpdate: () => {
        setCut(rip.p);
        sparkAtTip(3);
      },
    });
    sfx.boosterTear();
    // light leaks out of the seam while the pack shakes harder and harder
    seam.classList.add('on');
    sfx.boosterCharge(0.75);
    fx.setAmbient(20, GOLD);
    const shake = gsap.timeline();
    for (let i = 0; i < 15; i++) {
      const k = 1 + i * 0.32;
      shake.to(pack, { x: gsap.utils.random(-1.6, 1.6) * k, rotation: gsap.utils.random(-1, 1) * k, duration: 0.05 });
    }
    gsap.to(pack.querySelector('.bp-glow'), { opacity: 1, scale: 1.3, duration: 0.75, ease: 'power2.in' });
    await wait(0.76);
    shake.kill();
    gsap.set(pack, { x: 0, rotation: 0 });

    // the top flies off: a flash, a burst of light out of the opening
    sfx.boosterBurst();
    gsap.to(top, { y: -34 * u, x: 22 * u, rotation: 40, opacity: 0, duration: 0.7, ease: 'power2.out' });
    place.querySelector<HTMLElement>('.bp-tear')!.style.opacity = '0';
    const s = fx.at(seam);
    fx.burst(s.x, s.y, GOLD, { n: 120, speed: 560, size: 3.4, life: 1.1, gravity: 260, angle: -Math.PI / 2, spread: Math.PI * 1.5 });
    fx.burst(s.x, s.y, ['#ffffff', '#fff1c4'], { n: 34, speed: 260, kinds: ['glint'], life: 1.5, gravity: 30 });
    fx.ring(s.x, s.y, '#fff1c4', 70 * u, 0.75, 6);
    gsap.fromTo(flash, { opacity: 0.95 }, { opacity: 0, duration: 0.8, ease: 'power2.out' });
    el.classList.add('opened');

    // the cards rise out of the pack, face down
    ids.forEach((id) => {
      const c = packCard(id, back);
      stage.insertBefore(c, place);
      gsap.set(c, { y: 6 * u, scale: 0.92 });
      gsap.set(c.querySelector('.rp-inner'), { rotationY: 180 });
      gsap.set(c.querySelector('.rp-cap'), { opacity: 0, y: 8 });
      cards.push(c);
    });
    sfx.play('fan', { vol: 0.8 });
    await Promise.all(cards.map((c, i) => gsap.to(c, { y: -42 * u + i * 2 * u, duration: 0.55, delay: 0.15 + i * 0.12, ease: 'power2.out' })));
    // the pack falls away; the cards come forward and spread into a row
    cards.forEach((c) => c.classList.add('front'));
    gsap.to(pack, { y: 70 * u, rotation: -10, opacity: 0, duration: 0.6, ease: 'power2.in' });
    fx.setAmbient(4, GOLD);
    sfx.play('slide', { vol: 0.7 });
    const n = cards.length;
    const gap = Math.min(31, 90 / n);
    // four cards (a deck's extra choice) stand a little smaller
    const size = n > 3 ? 0.82 : 1;
    await Promise.all(
      cards.map((c, i) => gsap.to(c, { x: (i - (n - 1) / 2) * gap * u, y: -9 * u, scale: size, rotation: (i - (n - 1) / 2) * 3, duration: 0.6, delay: i * 0.07, ease: 'back.out(1.3)' })),
    );
    place.remove();

    // ---- the reveal: one by one, each in its rarity's light
    for (let i = 0; i < n; i++) await reveal(i, i === n - 1);
    choose();
  };

  const reveal = async (i: number, last: boolean) => {
    const c = cards[i];
    const r = info(ids[i]).rarity;
    const color = RAR[r];
    const big = r === 'epic' || r === 'legendary';
    // the card glows from behind in its rarity's light and trembles (the last, a rare one, longer)
    const charge = last && big ? 1.15 : big ? 0.6 : 0.4;
    if (last && big) sfx.boosterCharge(charge);
    gsap.fromTo(c.querySelector('.bp-aura'), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.2, duration: charge, ease: 'power2.in' });
    gsap.to(c, { y: -12 * u, rotation: 0, duration: charge, ease: 'power1.in' });
    if (big) {
      const inner = c.querySelector('.rp-inner')!;
      gsap.fromTo(inner, { x: -0.4 * u }, { x: 0.4 * u, duration: 0.045, repeat: Math.round(charge / 0.045), yoyo: true, ease: 'none', onComplete: () => void gsap.set(inner, { x: 0 }) });
    }
    await wait(charge);
    // the flip, a shine across the face, a burst of its light
    gsap.to(c.querySelector('.rp-inner'), { rotationY: 0, duration: 0.5, ease: 'back.out(1.7)' });
    gsap.to(c, { y: -9 * u, duration: 0.45, ease: 'back.out(2)' });
    sfx.trumpDraw(r);
    await wait(0.14);
    c.classList.add('shown');
    const p = fx.at(c.querySelector('.rp-inner')!);
    const power = r === 'legendary' ? 1.6 : r === 'epic' ? 1.2 : r === 'rare' ? 0.9 : 0.7;
    fx.burst(p.x, p.y, [color, '#ffffff', color], { n: Math.round(55 * power * power), speed: 380 * power, life: 1, size: 3 });
    fx.ring(p.x, p.y, color, 34 * u * power, 0.65, 5);
    if (r === 'legendary') {
      // the rarest: a golden flash, the screen jolts, a shower of glints
      flash.classList.add('gold');
      gsap.fromTo(flash, { opacity: 0.75 }, { opacity: 0, duration: 0.9, ease: 'power2.out', onComplete: () => flash.classList.remove('gold') });
      gsap.fromTo(el, { x: -1.6 * u }, { x: 0, duration: 0.6, ease: 'elastic.out(3, 0.3)', clearProps: 'transform' });
      fx.burst(p.x, p.y, GOLD, { n: 46, kinds: ['glint'], speed: 230, life: 1.8, gravity: 24 });
      fx.ring(p.x, p.y, '#ffffff', 50 * u, 0.9, 3);
    } else if (r === 'epic') {
      fx.burst(p.x, p.y, ['#e2c8ff', color], { n: 22, kinds: ['glint'], speed: 180, life: 1.4, gravity: 30 });
    }
    gsap.to(c.querySelector('.bp-aura'), { opacity: big ? 0.75 : 0.45, scale: 1, duration: 0.6 });
    gsap.to(c.querySelector('.rp-cap'), { opacity: 1, y: 0, duration: 0.35, delay: 0.15 });
    await wait(r === 'legendary' ? 0.85 : big ? 0.6 : 0.42);
  };

  // ---- the pick
  let sel = -1;
  let busy = false;
  let discarding = false;
  const choose = () => {
    hint.textContent = t('bp.choose');
    show(skip, true);
    cards.forEach((c, i) => {
      c.classList.add('pickable');
      c.onclick = () => select(i);
    });
  };
  const select = (i: number) => {
    if (busy || discarding) return;
    if (sel === i) return takeIt();
    sel = i;
    sfx.click();
    sfx.trumpLift();
    cards.forEach((c, k) => {
      c.classList.toggle('sel', k === i);
      c.classList.toggle('dim', k !== i);
    });
    const name = t(`tr.${ids[i]}`);
    infoBox.innerHTML = hand.length < cap ? t('bp.room', { name }) : `<span class="warn">${t('bp.full', { name })}</span>`;
    show(take, true);
  };
  const takeIt = () => {
    if (sel < 0 || busy) return;
    sfx.click();
    if (hand.length < cap) return void lockIn(hand.length, null);
    // a full hand: one of yours goes first
    discarding = true;
    el.classList.add('discarding');
    hint.textContent = t('bp.discard');
    hint.classList.add('warn');
    infoBox.innerHTML = '';
    show(take, false);
    show(skip, false);
    show(backBtn, true);
  };
  take.onclick = () => takeIt();
  backBtn.onclick = () => {
    if (busy) return;
    sfx.click();
    discarding = false;
    el.classList.remove('discarding');
    hint.textContent = t('bp.choose');
    hint.classList.remove('warn');
    show(backBtn, false);
    show(skip, true);
    show(take, true);
  };
  slots.forEach((s, i) => {
    s.onclick = () => {
      if (discarding && !busy && hand[i]) void burn(i);
    };
  });

  /** A card of your hand burns away to make room. */
  const burn = async (i: number) => {
    busy = true;
    discarding = false;
    el.classList.remove('discarding');
    hint.classList.remove('warn');
    hint.textContent = '';
    show(backBtn, false);
    const s = slots[i];
    const old = s.firstElementChild as HTMLElement;
    const gone = hand[i];
    sfx.cardBurn();
    s.classList.add('burning');
    const p = fx.at(s);
    fx.burst(p.x, p.y, FIRE, { n: 26, speed: 90, gravity: -140, life: 1, kinds: ['ember', 'ember', 'spark'], drag: 0.35, size: 2.6 });
    await gsap.to(old, { x: 0.4 * u, duration: 0.04, repeat: 7, yoyo: true, ease: 'none' });
    fx.burst(p.x, p.y, FIRE, { n: 46, speed: 150, gravity: -190, life: 1.2, kinds: ['ember', 'ember', 'spark', 'glint'], drag: 0.4, size: 3 });
    await gsap.to(old, { scale: 0.25, y: -3 * u, opacity: 0, filter: 'brightness(2.4) sepia(1) saturate(3) hue-rotate(-25deg) blur(2px)', duration: 0.5, ease: 'power2.in' });
    old.remove();
    s.classList.remove('burning');
    s.classList.add('empty');
    await lockIn(i, gone);
  };

  /** The card picked flies down into slot `slot` of the hand and locks in (in place of `gone`, if one burnt). */
  const lockIn = async (slot: number, gone: TrumpId | null) => {
    busy = true;
    const c = cards[sel];
    const id = ids[sel];
    const r = info(id).rarity;
    show(take, false);
    show(skip, false);
    hint.textContent = '';
    infoBox.innerHTML = '';
    c.onclick = null;
    // (it keeps its lift: the flight is measured from where it stands)
    c.classList.remove('pickable');
    // the others go
    cards.forEach((o, k) => {
      if (k !== sel) gsap.to(o, { opacity: 0, y: `+=${8 * u}`, scale: 0.8, duration: 0.4, ease: 'power2.in' });
    });
    gsap.to(c.querySelector('.rp-cap'), { opacity: 0, duration: 0.2 });
    gsap.to(c.querySelector('.bp-aura'), { opacity: 0, duration: 0.3 });
    // a lift, then down into the slot, shrinking to its size
    sfx.play('slide', { vol: 0.9 });
    await gsap.to(c, { y: `-=${3 * u}`, scale: Number(gsap.getProperty(c, 'scale')) * 1.08, rotation: 0, duration: 0.22, ease: 'power2.out' });
    const s = slots[slot];
    const a = c.querySelector('.rp-inner')!.getBoundingClientRect();
    const b = s.getBoundingClientRect();
    const k = el.getBoundingClientRect().width / (el.clientWidth || 1);
    const dx = (b.left + b.width / 2 - (a.left + a.width / 2)) / k;
    const dy = (b.top + b.height / 2 - (a.top + a.height / 2)) / k;
    const to = (Number(gsap.getProperty(c, 'scale')) * b.width) / a.width;
    const tl = gsap.timeline();
    tl.to(c, { x: `+=${dx}`, duration: 0.55, ease: 'power2.inOut' }, 0);
    tl.to(c, { y: `+=${dy}`, duration: 0.55, ease: 'back.in(1.2)' }, 0);
    tl.to(c, { scale: to, duration: 0.55, ease: 'power2.in' }, 0);
    tl.to(c, { rotation: 8, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0);
    await tl;
    // it locks in: the slot flashes, a ring and sparks in its rarity's light
    c.remove();
    const m = handCard(id);
    s.replaceChildren(m);
    s.classList.remove('empty');
    s.classList.add('snap');
    hand[slot] = id;
    counted();
    // kept at once: closing the page now does not lose it
    saveRun({ ...run, tricks: [...hand] });
    gsap.fromTo(m, { scale: 1.5 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.45)' });
    gsap.fromTo(count, { scale: 1.7 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    const p = fx.at(s);
    fx.ring(p.x, p.y, RAR[r], 16 * u, 0.55, 4);
    fx.ring(p.x, p.y, '#fff1c4', 10 * u, 0.4, 2);
    fx.burst(p.x, p.y, [RAR[r], '#fff1c4'], { n: 40, speed: 260, life: 0.75, gravity: 220, size: 2.6 });
    sfx.cardSnap(r);
    const name = t(`tr.${id}`);
    infoBox.innerHTML = gone ? t('bp.swapped', { name, old: t(`tr.${gone}`) }) : t('bp.added', { name });
    show(go, true);
    gsap.from(go, { y: 3 * u, opacity: 0, duration: 0.35, ease: 'back.out(2)' });
  };

  go.onclick = () => {
    sfx.click();
    finish(hand);
  };
  skip.onclick = () => {
    if (busy) return;
    sfx.click();
    finish([...run.tricks]);
  };
}
