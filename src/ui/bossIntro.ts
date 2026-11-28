import gsap from 'gsap';
import type { Sfx } from '../audio/sfx';
import './bossIntro.css';

export interface BossCard {
  /** Over the name: where the fight is (World 01 · Royal Table). */
  kicker: string;
  name: string;
  /** Under the name, on a black plate: who the boss is (Host of The Lounge). */
  epithet?: string;
  /** Under it: the table's condition, its label (Trickster Table), its name and what it does. */
  ruleLabel: string;
  rule: string;
  ruleText: string;
}

/** A ragged brush stroke across a 100 × 30 box (an SVG path): rough top and bottom edges, frayed ends. */
function brush() {
  const top: string[] = [];
  const bot: string[] = [];
  for (let x = 0; x <= 100; x += 2.5) {
    const fray = x < 7 || x > 93 ? 5 + Math.random() * 5 : 0;
    top.push(`${x},${(2.5 + Math.random() * 3 + fray).toFixed(1)}`);
  }
  for (let x = 100; x >= 0; x -= 2.5) {
    const fray = x < 7 || x > 93 ? 5 + Math.random() * 5 : 0;
    bot.push(`${x},${(27.5 - Math.random() * 3 - fray).toFixed(1)}`);
  }
  return `M${top.join(' L')} L${bot.join(' L')} Z`;
}

/**
 * A boss's entrance, at the end of the dragons (after the boss intros of brawler games): the scene
 * freezes into grey, a flash, a red brush stroke tears across the screen, the boss's initial looms
 * behind it in red ink, and the name strikes on the stroke with a great drum, who the boss is
 * sliding in under it on a black plate; under the stroke, stamped, the Trickster Table's condition. It holds a moment (a tap moves on) and slides away.
 * `scene` is the 3D canvas, greyed while the card is up.
 */
export function bossTitleCard(host: HTMLElement, scene: HTMLElement, o: BossCard, sfx: Sfx): Promise<void> {
  return new Promise((resolve) => {
    const words = o.name.split(' ');
    // "The Gentleman": "THE" small over it, "GENTLEMAN" as big as it fits
    const lead = words.length > 1 && /^(the|o|a|el|la)$/i.test(words[0]) ? words.shift()! : '';
    const main = words.join(' ');
    const size = Math.min(14, 86 / (main.length * 0.9));
    const seed = 1 + Math.floor(Math.random() * 90);
    const splats = Array.from({ length: 14 }, () => {
      const r = 0.6 + Math.random() * 2.4;
      const x = 4 + Math.random() * 92;
      const y = 26 + Math.random() * 26;
      return `<i class="bc-splat" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:calc(${r.toFixed(1)} * var(--u));height:calc(${r.toFixed(1)} * var(--u))"></i>`;
    }).join('');
    const el = document.createElement('div');
    el.className = 'boss-card';
    el.innerHTML =
      `<svg class="bc-defs" aria-hidden="true"><defs>` +
      `<filter id="bc-ink" x="-10%" y="-25%" width="120%" height="150%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>` +
      `<linearGradient id="bc-red" x1="0" x2="1" y1="0" y2="0.3"><stop offset="0" stop-color="#3d0309"/><stop offset=".16" stop-color="#9c0f1b"/><stop offset=".6" stop-color="#c8172a"/><stop offset=".9" stop-color="#8a0b17"/><stop offset="1" stop-color="#3d0309"/></linearGradient>` +
      `</defs></svg>` +
      `<div class="bc-flash"></div>` +
      `<div class="bc-glyph">${main.charAt(0)}</div>` +
      `<div class="bc-band"><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${brush()}" fill="url(#bc-red)"/><path d="${brush()}" fill="rgba(0,0,0,.32)" transform="translate(0 15) scale(1 .5)"/></svg></div>` +
      `<div class="bc-splats">${splats}</div>` +
      `<div class="bc-text"><small class="bc-kicker">${o.kicker}</small>${lead ? `<span class="bc-lead">${lead}</span>` : ''}<b class="bc-name" style="font-size:calc(${size.toFixed(2)} * var(--u))">${main}</b>${o.epithet ? `<span class="bc-epithet" style="font-size:calc(${Math.min(3.3, 70 / (o.epithet.length * 0.86)).toFixed(2)} * var(--u))">${o.epithet}</span>` : ''}</div>` +
      `<div class="bc-rule"><i>${o.ruleLabel}</i><strong>${o.rule}</strong><em>${o.ruleText}</em></div>`;
    host.appendChild(el);
    const q = (s: string) => el.querySelector<HTMLElement>(s)!;
    const band = q('.bc-band');
    const text = q('.bc-text');
    const name = q('.bc-name');
    const glyph = q('.bc-glyph');
    const rule = q('.bc-rule');
    gsap.set([band, text], { rotation: -7 });

    // the scene freezes into grey; the flash; the stroke; the name strikes
    scene.style.transition = 'filter .2s';
    scene.style.filter = 'grayscale(.88) brightness(.42) contrast(1.25)';
    sfx.bossTitle();
    const tl = gsap.timeline();
    tl.fromTo(q('.bc-flash'), { opacity: 0.95 }, { opacity: 0, duration: 0.5, ease: 'power2.out' }, 0);
    tl.fromTo(band, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.3, ease: 'power4.out' }, 0.02);
    tl.fromTo(glyph, { scale: 1.9, opacity: 0, rotation: -24 }, { scale: 1, opacity: 0.9, rotation: -9, duration: 0.6, ease: 'power3.out' }, 0.04);
    tl.from(el.querySelectorAll('.bc-splat'), { scale: 0, opacity: 0, duration: 0.2, stagger: 0.012, ease: 'back.out(3)' }, 0.1);
    tl.from(q('.bc-kicker'), { x: -40, opacity: 0, duration: 0.35, ease: 'power3.out' }, 0.16);
    if (lead) tl.from(q('.bc-lead'), { x: -50, opacity: 0, duration: 0.3, ease: 'power3.out' }, 0.2);
    tl.fromTo(name, { scale: 2.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.32, ease: 'power4.in' }, 0.12);
    // the impact: the card jolts
    tl.fromTo(el, { x: -14 }, { x: 0, duration: 0.55, ease: 'elastic.out(3, 0.28)' }, 0.44);
    if (o.epithet) tl.from(q('.bc-epithet'), { x: 70, opacity: 0, duration: 0.38, ease: 'power3.out' }, 0.4);
    tl.from(rule, { y: 30, opacity: 0, duration: 0.45, ease: 'power3.out' }, 0.5);
    tl.fromTo(q('.bc-rule i'), { scale: 2.4, rotation: -24, opacity: 0 }, { scale: 1, rotation: -5, opacity: 1, duration: 0.3, ease: 'back.out(2.2)' }, 0.62);

    const t0 = performance.now();
    let gone = false;
    const leave = () => {
      if (gone) return;
      gone = true;
      scene.style.filter = '';
      gsap
        .timeline({
          onComplete: () => {
            el.remove();
            scene.style.transition = '';
            resolve();
          },
        })
        .to([band, text, q('.bc-splats')], { x: '+=60%', opacity: 0, duration: 0.38, ease: 'power3.in' }, 0)
        .to(glyph, { opacity: 0, scale: 1.25, duration: 0.38 }, 0)
        .to(rule, { y: 30, opacity: 0, duration: 0.32, ease: 'power2.in' }, 0);
    };
    setTimeout(leave, 3400);
    el.addEventListener('pointerdown', () => {
      if (performance.now() - t0 > 700) leave();
    });
  });
}
