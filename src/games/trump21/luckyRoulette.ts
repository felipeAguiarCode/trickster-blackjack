import gsap from 'gsap';
import { addStrings, t } from '../../core/i18n';
import type { GameCtx } from '../types';
import { trumpFace } from './cardArt';
import { rarityOf, type Side, type TrumpId } from './rules';

/**
 * Lucky Roulette (a run's boss condition), the show: after every deal a slot machine lands its
 * three reels on one Trick Card effect, then a roulette wheel decides whose it is, yours (green)
 * or the rival's (red). The reels are CSS 3D drums of Trick Card icons in the Slot Machine's
 * cabinet; the wheel is drawn in SVG. All original, no assets.
 */

const FACES = 12;
const STEP = 360 / FACES;
const SEGMENTS = 12;
const ARC = 360 / SEGMENTS;

const shuffled = <T>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

/** The wheel: twelve wedges, yours and the rival's in turn, a gold rim, pins and a hub. */
function wheelSvg() {
  const r = 46;
  const pt = (deg: number, rad: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(Math.cos(a) * rad).toFixed(2)} ${(Math.sin(a) * rad).toFixed(2)}`;
  };
  let s = `<svg viewBox="-50 -50 100 100" class="lr-wheel">`;
  s += `<circle r="49" fill="#3a2405"/><circle r="47.6" fill="url(#lrRim)"/>`;
  s += `<defs><linearGradient id="lrRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c4"/><stop offset=".5" stop-color="#c8962e"/><stop offset="1" stop-color="#7a5212"/></linearGradient></defs>`;
  for (let i = 0; i < SEGMENTS; i++) {
    // wedge i is centred on i * ARC degrees from the top
    const mid = -90 + i * ARC;
    const a0 = mid - ARC / 2;
    const a1 = mid + ARC / 2;
    const you = i % 2 === 0;
    s += `<path d="M0 0 L${pt(a0, r)} A${r} ${r} 0 0 1 ${pt(a1, r)} Z" fill="${you ? '#1f8a4c' : '#a8182a'}" stroke="#e6c27a" stroke-width=".6"/>`;
    s += `<text transform="rotate(${i * ARC}) translate(0 -33)" text-anchor="middle" dominant-baseline="middle" class="lr-lbl">${you ? t('lr.you') : t('lr.rival')}</text>`;
    s += `<circle cx="${pt(a0, 44).split(' ')[0]}" cy="${pt(a0, 44).split(' ')[1]}" r="1.1" fill="#fff1c4"/>`;
  }
  s += `<circle r="13" fill="url(#lrRim)" stroke="#3a2405" stroke-width="1"/><circle r="8.5" fill="#0b1428"/><text text-anchor="middle" dominant-baseline="central" class="lr-hub">21</text>`;
  return s + `</svg>`;
}

/**
 * Plays the show: the reels land on `id` (the other faces come from `pool`), then the wheel lands
 * on `side`. Resolves when it is gone.
 */
export async function spinLuckyRoulette(g: GameCtx, id: TrumpId, side: Side, pool: TrumpId[]): Promise<void> {
  const { hud, sfx } = g;
  // face 0 of every drum is the effect; the other eleven come from the pool (repeated if it is short)
  const rest = shuffled(pool.filter((x) => x !== id));
  const others = Array.from({ length: FACES - 1 }, (_, i) => rest[i % Math.max(1, rest.length)] ?? id);
  const face = (x: TrumpId, i: number) => `<span class="lr-face" data-rarity="${rarityOf(x)}" style="--i:${i}">${trumpFace(x)}</span>`;
  const drum = () => `<div class="sm-reel"><div class="sm-axis"><div class="sm-drum">${[id, ...shuffled(others)].map(face).join('')}</div></div></div>`;
  const box = document.createElement('div');
  box.className = 'slotm lroul';
  box.style.setProperty('--rw', '17');
  box.innerHTML =
    `<div class="sm-cab"><div class="sm-top"><span class="sm-lights"></span><b>LUCKY ROULETTE</b><span class="sm-lights"></span></div>` +
    `<div class="sm-body"><div class="sm-row"><div class="sm-reels">${drum()}${drum()}${drum()}</div></div>` +
    `<div class="lr-pick" data-rarity="${rarityOf(id)}"><span class="lr-pick-ic">${trumpFace(id)}</span><span class="lr-pick-txt"><b>${t(`tr.${id}`)}</b><small>${t(`tr.${id}.d`)}</small></span></div>` +
    `<div class="lr-spin"><div class="lr-wheel-box"><span class="lr-pointer"></span>${wheelSvg()}</div><div class="lr-result ${side === 'player' ? 'you' : 'rival'}">${t(side === 'player' ? 'lr.resYou' : 'lr.resRival')}</div></div>` +
    `</div><div class="sm-lever"><i></i></div></div>`;
  hud.labels.appendChild(box);

  // ---------------- the reels
  const drums = [...box.querySelectorAll<HTMLElement>('.sm-drum')].map((el) => {
    const from = Math.floor(Math.random() * FACES);
    gsap.set(el, { rotationX: -from * STEP });
    return { el, to: -(from * STEP + 360 * (3 + Math.floor(Math.random() * 2))) - ((FACES - from) % FACES) * STEP };
  });
  gsap.from(box.querySelector('.sm-cab'), { scale: 0.6, opacity: 0, duration: 0.35, ease: 'back.out(1.6)' });
  await new Promise((r) => setTimeout(r, 380));
  box.classList.add('pull');
  sfx.slotPull();
  const stopAt = (i: number) => 1.1 + i * 0.38;
  sfx.slotSpin(stopAt(drums.length - 1) + 0.1);
  await Promise.all(
    drums.map(
      (d, i) =>
        new Promise<void>((res) =>
          gsap.to(d.el, {
            rotationX: d.to,
            duration: stopAt(i),
            ease: 'power3.out',
            onComplete: () => {
              d.el.closest('.sm-reel')?.classList.add('stopped');
              sfx.reelStop(i);
              res();
            },
          }),
        ),
    ),
  );
  box.classList.add('picked');
  sfx.trumpDraw(rarityOf(id), false);
  gsap.from(box.querySelector('.lr-pick'), { y: 16, opacity: 0, duration: 0.35, ease: 'back.out(1.6)' });
  await new Promise((r) => setTimeout(r, 1100));

  // ---------------- the wheel: lands on a wedge of `side` (even wedges are yours)
  box.classList.add('wheel');
  const wheel = box.querySelector<SVGElement>('.lr-wheel')!;
  gsap.from(box.querySelector('.lr-spin'), { scale: 0.7, opacity: 0, duration: 0.35, ease: 'back.out(1.6)' });
  const mine = Array.from({ length: SEGMENTS }, (_, i) => i).filter((i) => (i % 2 === 0) === (side === 'player'));
  const k = mine[Math.floor(Math.random() * mine.length)];
  const jitter = (Math.random() - 0.5) * (ARC * 0.6);
  const turn = 360 * 5 + ((360 - k * ARC) % 360) + jitter;
  let last = 0;
  await new Promise<void>((res) =>
    gsap.fromTo(
      wheel,
      { rotation: 0, transformOrigin: '50% 50%' },
      {
        rotation: turn,
        duration: 3.4,
        ease: 'power3.out',
        onUpdate() {
          // a tick for every wedge that passes the pointer
          const r = Number(gsap.getProperty(wheel, 'rotation'));
          const n = Math.floor((r + ARC / 2) / ARC);
          if (n !== last) {
            last = n;
            sfx.rouletteTick();
          }
        },
        onComplete: () => res(),
      },
    ),
  );
  box.classList.add('landed');
  if (side === 'player') sfx.win(false);
  else sfx.lose();
  gsap.from(box.querySelector('.lr-result'), { scale: 1.8, opacity: 0, duration: 0.4, ease: 'back.out(2)' });
  await new Promise((r) => setTimeout(r, 1300));
  await new Promise<void>((res) => gsap.to(box, { opacity: 0, duration: 0.3, onComplete: () => res() }));
  box.remove();
}

addStrings(
  {
    'lr.you': 'YOU',
    'lr.rival': 'RIVAL',
    'lr.resYou': 'FOR YOU!',
    'lr.resRival': 'FOR THE RIVAL!',
    'lr.forYou': 'Lucky Roulette: {name}, for you',
    'lr.forRival': 'Lucky Roulette: {name}, for the rival',
  },
  {
    'lr.you': 'VOCÊ',
    'lr.rival': 'RIVAL',
    'lr.resYou': 'PARA VOCÊ!',
    'lr.resRival': 'PARA O RIVAL!',
    'lr.forYou': 'Lucky Roulette: {name}, para você',
    'lr.forRival': 'Lucky Roulette: {name}, para o rival',
  },
);
