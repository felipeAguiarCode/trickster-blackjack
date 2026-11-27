import gsap from 'gsap';
import { cardDataURL } from '../../table/cardFaces';
import type { GameCtx } from '../types';

/**
 * The Slot Machine Trick Card's show: a cabinet with a chasing-light marquee, a lever and one 3D
 * reel per card of each hand (the rival's row above, yours below). Every reel is a drum of twelve
 * faces, the cards 1 to 11 and a card back, turned in CSS 3D; the lever drops, the reels spin and
 * stop one by one on the new cards (a hidden card stops on the back). Drawn in HTML/CSS, no assets.
 */

const FACES = 12;
const STEP = 360 / FACES;

export interface SlotRow {
  label: string;
  /** The card each reel stops on (1–11), or null for a card that stays hidden (the back). */
  values: (number | null)[];
}

const faceIndex = (v: number | null) => (v === null ? 11 : v - 1);

export async function spinSlotMachine(g: GameCtx, rows: SlotRow[]): Promise<void> {
  const { hud, sfx, settings } = g;
  const box = document.createElement('div');
  box.className = 'slotm';
  const most = Math.max(1, ...rows.map((r) => r.values.length));
  // reels shrink a little when a hand is long, so a row always fits
  const w = Math.min(11, 74 / most);
  box.style.setProperty('--rw', String(w));
  const faces = [...Array.from({ length: 11 }, (_, i) => cardDataURL(101 + i, 72)), cardDataURL('back', 72, settings.back, settings.backPattern)];
  const drums: { el: HTMLElement; to: number }[] = [];
  const rowsHtml = rows
    .map(
      (r) =>
        `<div class="sm-row"><small>${r.label}</small><div class="sm-reels">${r.values
          .map(() => `<div class="sm-reel"><div class="sm-axis"><div class="sm-drum">${faces.map((src, i) => `<img alt="" src="${src}" style="--i:${i}">`).join('')}</div></div></div>`)
          .join('')}</div></div>`,
    )
    .join('');
  box.innerHTML =
    `<div class="sm-cab"><div class="sm-top"><span class="sm-lights"></span><b>SLOT MACHINE</b><span class="sm-lights"></span></div>` +
    `<div class="sm-body">${rowsHtml}</div><div class="sm-lever"><i></i></div></div>`;
  hud.labels.appendChild(box);
  const drumEls = [...box.querySelectorAll<HTMLElement>('.sm-drum')];
  let k = 0;
  for (const r of rows)
    for (const v of r.values) {
      const el = drumEls[k++];
      // start on a random face, end several turns later on the card
      const from = Math.floor(Math.random() * FACES);
      gsap.set(el, { rotationX: -from * STEP });
      drums.push({ el, to: -(from * STEP + 360 * (3 + Math.floor(Math.random() * 2))) - ((faceIndex(v) - from + FACES) % FACES) * STEP });
    }

  gsap.from(box.querySelector('.sm-cab'), { scale: 0.6, opacity: 0, duration: 0.35, ease: 'back.out(1.6)' });
  await new Promise((r) => setTimeout(r, 380));
  // the lever drops, the reels start
  box.classList.add('pull');
  sfx.slotPull();
  const stopAt = (i: number) => 1.15 + i * 0.32;
  const spinFor = stopAt(drums.length - 1) + 0.1;
  sfx.slotSpin(spinFor);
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
  box.classList.add('done');
  await new Promise((r) => setTimeout(r, 650));
  await new Promise<void>((res) => gsap.to(box, { opacity: 0, duration: 0.3, onComplete: () => res() }));
  box.remove();
}
