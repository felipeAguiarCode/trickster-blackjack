import gsap from 'gsap';
import { addStrings, t } from '../../core/i18n';
import type { GameCtx } from '../types';
import { SparkFx } from '../../ui/sparkFx';
import type { Rarity } from './rules';
import './trumpGet.css';

/**
 * Trump cards in the hand, shared by Trump 21 and Party Trump 21:
 * - a tap plays a trump; pressing and holding it shows what it does instead (an enlarged card
 *   with its name, rarity and effect), and letting go puts it back without playing it;
 * - every Trick Card the player receives (the round's, a bonus with a hit, one a Trick Card
 *   brings) comes to the middle of the screen, shining, with what it does under it, and goes into
 *   the hand only on a tap (the dealer's stay face down).
 */

addStrings(
  {
    'tu.bonus': 'BONUS TRICK CARD!',
    'tu.bonusSub': 'Hit again: your card is still yours',
    'tu.canPlay': 'Let go, then tap to play it',
    'tu.notNow': "Can't be played right now",
    'tu.hold': 'Hold a Trick Card to see what it does',
    'tu.full': 'HAND FULL',
    'tu.fullSub': '{n} Trick Cards at most: this one is discarded',
    'tu.new': 'NEW TRICK CARD!',
    'tu.fromRival': "Out of the dealer's hand",
    'tu.tapKeep': 'Tap to add it to your hand',
    'tu.tapDiscard': 'Tap to discard it',
  },
  {
    'tu.bonus': 'TRICK CARD BÔNUS!',
    'tu.bonusSub': 'Peça de novo: sua carta continua garantida',
    'tu.canPlay': 'Solte e toque para usar',
    'tu.notNow': 'Não pode ser usada agora',
    'tu.hold': 'Segure uma Trick Card para ver o que ela faz',
    'tu.full': 'MÃO CHEIA',
    'tu.fullSub': 'No máximo {n} Trick Cards: esta é descartada',
    'tu.new': 'NOVA TRICK CARD!',
    'tu.fromRival': 'Veio da mão do dealer',
    'tu.tapKeep': 'Toque para guardar na mão',
    'tu.tapDiscard': 'Toque para descartar',
  },
);

export interface TrumpCardInfo {
  /** The card's art (an icon, a number or its own SVG). */
  face: string;
  name: string;
  desc: string;
  rarity: Rarity;
  /** Its category: the corner badge and, on the held card, its name. */
  cat?: { id: string; icon: string; name: string };
  /** A line under the rarity (e.g. "the dealer can use it too"). */
  tag?: string;
}

/** The inside of a trump card, as in the hand. */
export const trumpInner = (i: Pick<TrumpCardInfo, 'face' | 'name' | 'cat'>) =>
  `${i.cat ? `<span class="tr-cat" data-cat="${i.cat.id}">${i.cat.icon}</span>` : ''}<span class="tr-ic">${i.face}</span><span class="tr-name">${i.name}</span>`;

/** How long a press must last to read the card instead of playing it. */
const HOLD_MS = 360;

let peek: HTMLElement | null = null;

/** Hides the enlarged card (if one is shown). */
export function hideTrumpPeek() {
  if (!peek) return;
  const el = peek;
  peek = null;
  gsap.to(el, { opacity: 0, y: 8, duration: 0.12, ease: 'power1.in', onComplete: () => el.remove() });
}

/** Shows the enlarged card and what it does, above `anchor` (inside `host`). */
export function showTrumpPeek(host: HTMLElement, anchor: HTMLElement, info: TrumpCardInfo, note = '') {
  peek?.remove();
  const el = document.createElement('div');
  el.className = 'trump-peek';
  el.dataset.rarity = info.rarity;
  el.innerHTML =
    `<div class="trump big" data-rarity="${info.rarity}">${trumpInner(info)}</div>` +
    `<div class="tp-text"><b>${info.name}</b><i>${t(`rar.${info.rarity}`)}${info.tag ? ` · ${info.tag}` : ''}</i>` +
    `${info.cat ? `<span class="tp-cat" data-cat="${info.cat.id}">${info.cat.icon}${info.cat.name}</span>` : ''}<p>${info.desc}</p>${note ? `<small>${note}</small>` : ''}</div>`;
  host.appendChild(el);
  const hr = host.getBoundingClientRect();
  const ar = anchor.getBoundingClientRect();
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const x = Math.max(8, Math.min(hr.width - w - 8, ar.left + ar.width / 2 - hr.left - w / 2));
  let y = ar.top - hr.top - h - 12;
  if (y < 8) y = Math.min(hr.height - h - 8, ar.bottom - hr.top + 12);
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  gsap.from(el, { opacity: 0, y: 14, scale: 0.94, duration: 0.18, ease: 'power2.out' });
  peek = el;
  // a release anywhere (the card may have been re-rendered under the finger) closes it
  const close = () => {
    window.removeEventListener('pointerup', close);
    window.removeEventListener('pointercancel', close);
    window.removeEventListener('blur', close);
    if (peek === el) hideTrumpPeek();
  };
  window.addEventListener('pointerup', close);
  window.addEventListener('pointercancel', close);
  window.addEventListener('blur', close);
}

export interface TrumpBinding {
  host: HTMLElement;
  info: () => TrumpCardInfo;
  /** Can it be played now? (a held card says so in its note) */
  canPlay: () => boolean;
  play: () => void;
  /** A sound as the card lifts to be read. */
  onPeek?: () => void;
}

/**
 * A trump card in the player's hand: a tap plays it (when it can be played), a press held for a
 * moment shows what it does instead. The button stays focusable and a key press plays it too.
 */
export function bindTrump(btn: HTMLElement, o: TrumpBinding) {
  let timer = 0;
  let held = false;
  btn.setAttribute('aria-disabled', String(!o.canPlay()));
  btn.classList.toggle('off', !o.canPlay());
  const i = o.info();
  btn.setAttribute('aria-label', `${i.name}: ${i.desc}`);
  const stop = () => {
    if (timer) window.clearTimeout(timer);
    timer = 0;
    btn.classList.remove('peeking');
  };
  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    held = false;
    stop();
    timer = window.setTimeout(() => {
      timer = 0;
      held = true;
      btn.classList.add('peeking');
      o.onPeek?.();
      showTrumpPeek(o.host, btn, o.info(), t(o.canPlay() ? 'tu.canPlay' : 'tu.notNow'));
    }, HOLD_MS);
  });
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointercancel', stop);
  btn.addEventListener('pointerleave', stop);
  // a long press must not open the browser's menu or select text
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('click', (e) => {
    if (held) {
      // the press was a read, not a play
      held = false;
      e.preventDefault();
      return;
    }
    if (o.canPlay()) o.play();
  });
}

const css = (el: HTMLElement, s: Partial<CSSStyleDeclaration>) => Object.assign(el.style, s);

/** Centre of an element, relative to the HUD (the layer the flying cards use). */
export function centreIn(g: GameCtx, el: Element | null | undefined): { x: number; y: number } | null {
  if (!el) return null;
  const base = g.hud.root.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return null;
  return { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top };
}

export interface BonusFly {
  /** Where it lands (the dealer's trumps, a regular's fan). */
  to: HTMLElement | null;
  /** Size at landing, relative to a hand card (the face-down piles are smaller). */
  endScale?: number;
}

/**
 * A face-down trump card coming out of the shoe to its owner (the dealer's bonus). The sound is the
 * caller's (sfx.trumpDraw). The player's own cards are shown with presentTrump instead.
 */
export async function flyBonusTrump(g: GameCtx, o: BonusFly) {
  const { stage, table, hud } = g;
  const from = stage.toScreen(table.shoeMouth());
  const box = document.createElement('div');
  box.className = 'trump-fly';
  const back = document.createElement('div');
  back.className = 'trump-back';
  box.appendChild(back);
  hud.labels.appendChild(box);
  const end = centreIn(g, o.to);
  const W = hud.root.clientWidth;
  const H = hud.root.clientHeight;
  gsap.set(box, { x: from.x, y: from.y, xPercent: -50, yPercent: -50, scale: 0.3, rotation: -24, opacity: 0 });
  const tween = (v: gsap.TweenVars) => new Promise<void>((res) => gsap.to(box, { ...v, onComplete: res }));
  try {
    const to = end ?? { x: W * 0.5, y: H * 0.15 };
    await tween({ opacity: 1, duration: 0.08 });
    await tween({ x: to.x, y: to.y, scale: o.endScale ?? 0.35, rotation: 8, duration: 0.5, ease: 'power2.inOut' });
  } finally {
    box.remove();
  }
}

// ---------------------------------------------------------------- a Trick Card received
/** Each rarity's glow, and its text colour (lighter). */
const RAR_GLOW: Record<Rarity, string> = { common: '#a7afba', uncommon: '#62c771', rare: '#5b95f5', epic: '#ad78f2', legendary: '#f2c14e' };
const RAR_TEXT: Record<Rarity, string> = { common: '#c3c9d2', uncommon: '#8fe09a', rare: '#8fb8ff', epic: '#cda9ff', legendary: '#ffd76a' };
/** How strongly the rays and the sparks shine, by rarity. */
const POWER: Record<Rarity, number> = { common: 0.45, uncommon: 0.6, rare: 0.75, epic: 0.9, legendary: 1 };
/** The card's size in the middle of the screen, relative to a hand card. */
const BIG = 2.1;

export interface TrumpGet {
  info: TrumpCardInfo;
  /**
   * What it is: a new card (the round's, or one a Trick Card brought), a bonus with a hit, one out
   * of the rival's hand, or one that came with the hand full (the tap discards it).
   */
  kind?: 'new' | 'bonus' | 'rival' | 'full';
  /** Where it comes from, in the HUD (default: out of the shoe). */
  from?: { x: number; y: number } | null;
  /** Its slot in the hand (null: it goes off to the bottom right). */
  to?: HTMLElement | null;
  /** How many Trick Cards the hand holds (said when it is full). */
  cap?: number;
}

/** The received cards on the screen and their sparks (so a table that closes can take them away). */
const shown = new Map<HTMLElement, SparkFx>();

/** Takes away any received card still on the screen (the table is closing). */
export function clearTrumpGets() {
  for (const [el, fx] of shown) {
    fx.destroy();
    el.remove();
  }
  shown.clear();
}

/**
 * A Trick Card the player receives. It comes out of the shoe (or the rival's hand) to the middle
 * of the screen, turns over in a burst of light in its rarity's colour, rays turning behind it,
 * and under it its name, rarity, category and what it does. It stays there, glowing, until a tap
 * (or Enter / Space): then it flies into its slot in the hand with a snap, or, with the hand
 * full, greys and falls away. Resolves as it lands (the caller shows the slot then).
 */
export function presentTrump(g: GameCtx, o: TrumpGet): Promise<void> {
  return new Promise((resolve) => {
    const { stage, table, hud, sfx } = g;
    const root = hud.root;
    const W = root.clientWidth;
    const H = root.clientHeight;
    const u = Math.min(W, H * 0.4615) / 100;
    const info = o.info;
    const r = info.rarity;
    const kind = o.kind ?? 'new';
    const full = kind === 'full';
    const glow = RAR_GLOW[r];
    const power = POWER[r];
    const mid = { x: W * 0.5, y: H * 0.37 };

    const el = document.createElement('div');
    el.className = 'trump-get';
    el.dataset.rarity = r;
    el.style.setProperty('--rc', glow);
    el.style.setProperty('--rt', RAR_TEXT[r]);
    el.style.setProperty('--cy', `${mid.y}px`);
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', `${info.name}: ${info.desc}`);
    const [call, sub] =
      kind === 'bonus' ? [t('tu.bonus'), t('tu.bonusSub')] : full ? [t('tu.full'), t('tu.fullSub', { n: o.cap ?? 5 })] : kind === 'rival' ? [t('tu.new'), t('tu.fromRival')] : [t('tu.new'), ''];
    el.innerHTML =
      `<div class="tg-dim"></div><div class="tg-halo"></div><div class="tg-rays"></div>` +
      `<div class="tg-call${full ? ' full' : ''}"><b>${call}</b>${sub ? `<small>${sub}</small>` : ''}</div>` +
      `<div class="tg-text"><b>${info.name}</b>` +
      `<span class="tg-meta"><i>${t(`rar.${r}`)}</i>${info.cat ? `<span class="tp-cat" data-cat="${info.cat.id}">${info.cat.icon}${info.cat.name}</span>` : ''}</span>` +
      `${info.tag ? `<em>${info.tag}</em>` : ''}<p>${info.desc}</p>` +
      `<small class="tg-tap">${t(full ? 'tu.tapDiscard' : 'tu.tapKeep')}</small></div>`;
    // the card: its back, and its face under it
    const box = document.createElement('div');
    box.className = 'trump-fly';
    const back = document.createElement('div');
    back.className = 'trump-back';
    const face = document.createElement('div');
    face.className = 'trump';
    face.dataset.rarity = r;
    face.innerHTML = trumpInner(info);
    css(face, { position: 'absolute', inset: '0', width: '100%', height: '100%', boxSizing: 'border-box', visibility: 'hidden' });
    box.append(back, face);
    el.appendChild(box);
    root.appendChild(el);
    const fx = new SparkFx(el);
    shown.set(el, fx);
    const q = (s: string) => el.querySelector<HTMLElement>(s)!;
    const speed = Math.max(0.25, gsap.globalTimeline.timeScale());

    // ---- out of the shoe to the middle of the screen, and over
    const from = o.from ?? stage.toScreen(table.shoeMouth());
    gsap.set(box, { x: from.x, y: from.y, xPercent: -50, yPercent: -50, scale: 0.3, rotation: -24, opacity: 0 });
    // the line over the card is centred by GSAP, which owns its transform
    gsap.set(q('.tg-call'), { xPercent: -50, yPercent: -100 });
    gsap.set(q('.tg-halo'), { scale: 0.4 });
    sfx.trumpDraw(r, false, speed);
    let ready = false;
    const tl = gsap.timeline();
    tl.to(q('.tg-dim'), { opacity: 1, duration: 0.3 }, 0);
    tl.to(box, { x: mid.x, y: mid.y, scale: BIG, rotation: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }, 0);
    tl.to(box, { scaleX: 0, duration: 0.1, ease: 'power2.in' }, 0.42);
    tl.call(
      () => {
        face.style.visibility = 'visible';
        back.style.visibility = 'hidden';
        box.classList.add('shine', 'glow');
        // the light it turns over in: sparks and a ring in its colour (more, the rarer)
        fx.burst(mid.x, mid.y, [glow, '#ffffff', '#fff1c4'], { n: Math.round(40 + 90 * power), speed: 240 + 300 * power, life: 0.95, size: 2.8, gravity: 170 });
        fx.ring(mid.x, mid.y, glow, 30 * u * power, 0.6, 5);
        if (r === 'epic' || r === 'legendary') {
          fx.ring(mid.x, mid.y, '#ffffff', 44 * u, 0.85, 3);
          fx.burst(mid.x, mid.y, ['#fff1c4', glow], { n: 40, kinds: ['glint'], speed: 200, life: 1.6, gravity: 24 });
        }
        fx.setAmbient(4 + 10 * power, [glow, '#fff1c4']);
      },
      [],
      0.52,
    );
    tl.to(box, { scaleX: BIG, duration: 0.16, ease: 'back.out(2.4)' }, 0.52);
    tl.to(q('.tg-rays'), { opacity: 0.3 + 0.6 * power, duration: 0.5 }, 0.52);
    tl.to(q('.tg-halo'), { opacity: 0.55 + 0.45 * power, scale: 1, duration: 0.55, ease: 'power2.out' }, 0.52);
    tl.fromTo(q('.tg-call'), { opacity: 0, y: 18, scale: 0.4 }, { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(2)' }, 0.56);
    tl.fromTo(q('.tg-text'), { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }, 0.62);
    tl.call(
      () => {
        ready = true;
        el.classList.add('ready');
      },
      [],
      0.9,
    );

    // ---- a tap: into the hand (or, the hand full, away)
    let gone = false;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Escape') return;
      e.preventDefault();
      go();
    };
    const finish = () => {
      box.remove();
      resolve();
      // the last sparks die out over the table
      window.setTimeout(() => {
        fx.destroy();
        el.remove();
        shown.delete(el);
      }, 800);
    };
    const go = () => {
      if (!ready || gone) return;
      gone = true;
      el.removeEventListener('pointerdown', go);
      window.removeEventListener('keydown', onKey, true);
      el.classList.add('going');
      box.classList.remove('glow');
      fx.setAmbient(0);
      const out = gsap.timeline();
      out.to([q('.tg-text'), q('.tg-call')], { opacity: 0, y: '+=12', duration: 0.2, ease: 'power2.in' }, 0);
      out.to([q('.tg-rays'), q('.tg-halo'), q('.tg-dim')], { opacity: 0, duration: 0.35 }, 0.05);
      if (full) {
        // greyed out, it tips over and falls away
        face.style.filter = 'grayscale(1) brightness(0.55)';
        sfx.play('shove', { vol: 0.5 });
        out.to(box, { y: mid.y + H * 0.2, rotation: 28, scale: 1.3, opacity: 0, duration: 0.5, ease: 'power2.in' }, 0.05);
        out.call(finish);
        return;
      }
      const end = centreIn(g, o.to) ?? { x: W * 0.8, y: H * 0.8 };
      sfx.play('slide', { vol: 0.6 });
      out.to(box, { x: end.x, y: end.y, scale: 1, rotation: 4, duration: 0.36, ease: 'power2.in' }, 0.04);
      out.call(() => {
        sfx.cardSnap(r);
        fx.ring(end.x, end.y, glow, 11 * u, 0.45, 3);
        fx.burst(end.x, end.y, [glow, '#fff1c4'], { n: 26, speed: 190, life: 0.6, gravity: 240, size: 2.2 });
        finish();
      });
    };
    el.addEventListener('pointerdown', go);
    window.addEventListener('keydown', onKey, true);
  });
}
