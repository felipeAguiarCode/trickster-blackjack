import gsap from 'gsap';
import type { Sfx } from '../audio/sfx';
import { locale, t } from '../core/i18n';
import { trumpFace } from '../games/trump21/cardArt';
import { CAT_ICON, catInfo } from '../games/trump21/categories';
import { ACHIEVEMENTS, discovered, progress, type AchievementDef, type Tier } from '../games/trump21/progress';
import { CATEGORIES, RARITIES, TRUMPS, type Category, type TrumpId } from '../games/trump21/rules';
import { trumpInner } from '../games/trump21/trumpUi';
import { ICONS, type IconName } from './icons';

/**
 * The Museum (every Trick Card the player has played, the rest still to find) and the
 * Achievements list, both full-screen pages over the table, and the "Achievement unlocked" notice.
 */

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

/** A full-screen page with a back arrow and a title; returns its body and a closer. */
export function screen(host: HTMLElement, cls: string, title: string, sfx: Sfx, onClose?: () => void) {
  const el = h('div', `screen ${cls} live`);
  const head = h('div', 'sc-head');
  const back = h('button', 'sc-back', ICONS.chevron);
  back.setAttribute('aria-label', t('aria.close'));
  head.append(back, h('h2', 'gold-text', title));
  const body = h('div', 'sc-body');
  el.append(head, body);
  host.appendChild(el);
  gsap.from(el, { opacity: 0, y: 24, duration: 0.3, ease: 'power2.out' });
  const close = () => {
    gsap.to(el, { opacity: 0, y: 16, duration: 0.2, onComplete: () => el.remove() });
    onClose?.();
  };
  back.onclick = () => {
    sfx.click();
    close();
  };
  return { el, body, close };
}

const name = (id: TrumpId) => t(`tr.${id}`);

/** A Trick Card as the Museum shows it: its art when known, a question mark when not. */
function museumCard(id: TrumpId, known: boolean, big = false): HTMLElement {
  const tr = TRUMPS.find((x) => x.id === id)!;
  const el = h('div', `trump${big ? ' big' : ''}${known ? '' : ' unknown'}`);
  el.dataset.rarity = tr.rarity;
  el.innerHTML = known ? trumpInner({ face: trumpFace(id), name: name(id), cat: catInfo(tr.category) }) : trumpInner({ face: '<em>?</em>', name: '???', cat: catInfo(tr.category) });
  return el;
}

// ---------------------------------------------------------------- the Museum
export function openMuseum(host: HTMLElement, sfx: Sfx) {
  const s = progress.s;
  const n = discovered(s);
  const all = TRUMPS.length;
  const pct = Math.floor((n / all) * 100);
  const { body } = screen(host, 'museum', t('mus.title'), sfx);
  const top = h('div', 'mus-top');
  top.innerHTML =
    `<div class="mus-ring" style="--p:${(n / all) * 100}"><b>${pct}%</b></div>` +
    `<div class="mus-sum"><b>${t('mus.known', { n, all })}</b><small>${t('mus.goal')}</small><div class="mus-rar">${RARITIES.map((r) => {
      const of = TRUMPS.filter((tr) => tr.rarity === r);
      const k = of.filter((tr) => (s.used[tr.id] ?? 0) > 0).length;
      return `<span data-rarity="${r}"><i></i>${k}/${of.length}</span>`;
    }).join('')}</div></div>`;
  body.appendChild(top);
  // filter by category
  const tabs = h('div', 'mus-tabs');
  let cat: Category | 'all' = 'all';
  const grid = h('div', 'mus-grid');
  const draw = () => {
    grid.replaceChildren(
      ...TRUMPS.filter((tr) => cat === 'all' || tr.category === cat)
        .sort((a, b) => RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity))
        .map((tr) => {
          const known = (s.used[tr.id] ?? 0) > 0;
          const c = museumCard(tr.id, known);
          c.onclick = () => {
            sfx.trumpLift();
            zoom(tr.id);
          };
          return c;
        }),
    );
  };
  for (const c of ['all', ...CATEGORIES] as const) {
    const b = h('button', c === 'all' ? 'on' : '', c === 'all' ? `<b>${t('mus.all')}</b>` : `<span class="tab-ic" data-cat="${c}">${CAT_ICON[c]}</span>`);
    b.title = c === 'all' ? t('mus.all') : t(`cat.${c}`);
    b.onclick = () => {
      sfx.click();
      cat = c;
      tabs.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    };
    tabs.appendChild(b);
  }
  body.append(tabs, grid);
  draw();

  /** A card up close: big, with everything about it. */
  const zoom = (id: TrumpId) => {
    const tr = TRUMPS.find((x) => x.id === id)!;
    const uses = s.used[id] ?? 0;
    const known = uses > 0;
    const z = h('div', 'mus-zoom live');
    const card = museumCard(id, known, true);
    const info = h('div', 'mz-info');
    info.innerHTML =
      `<b>${known ? name(id) : t('mus.locked')}</b>` +
      `<i data-rarity="${tr.rarity}">${t(`rar.${tr.rarity}`)}</i>` +
      `<span class="tp-cat" data-cat="${tr.category}">${CAT_ICON[tr.category]}${t(`cat.${tr.category}`)}</span>` +
      `<p>${known ? t(`tr.${id}.d`) : t('mus.lockedSub')}</p>` +
      (known ? `<small>${uses === 1 ? t('mus.played1') : t('mus.played', { n: uses })}</small>` : '');
    const x = h('button', 'mz-x', ICONS.close);
    x.setAttribute('aria-label', t('aria.close'));
    z.append(x, card, info);
    // over the whole Museum, wherever it is scrolled to: the X, a tap around the card or Esc closes it
    let open = true;
    const close = () => {
      if (!open) return;
      open = false;
      sfx.click();
      window.removeEventListener('keydown', onKey);
      gsap.to(z, { opacity: 0, duration: 0.18, onComplete: () => z.remove() });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    x.onclick = close;
    z.onclick = (e) => {
      if (e.target === z) close();
    };
    window.addEventListener('keydown', onKey);
    host.appendChild(z);
    gsap.from(card, { scale: 0.4, rotationY: 180, duration: 0.5, ease: 'back.out(1.4)' });
    gsap.from(info, { opacity: 0, y: 20, duration: 0.35, delay: 0.15 });
  };
}

// ---------------------------------------------------------------- achievements
const TIER_RARE: Record<Tier, boolean> = { bronze: false, silver: false, gold: true, platinum: true };

export function achievementBadge(a: AchievementDef, earned: boolean): string {
  const icon = ICONS[a.icon as IconName] ?? ICONS.crown;
  return `<span class="abadge ${a.tier}${earned ? '' : ' locked'}"><span class="ab-ic">${icon}</span>${earned ? '' : `<span class="ab-lock">${ICONS.lock}</span>`}</span>`;
}

export function openAchievements(host: HTMLElement, sfx: Sfx) {
  const s = progress.s;
  const got = progress.unlockedCount();
  const all = ACHIEVEMENTS.length;
  const { body } = screen(host, 'achievements', t('ach.title'), sfx);
  const top = h('div', 'ach-top');
  top.innerHTML =
    `<b>${got} / ${all}</b><span>${Math.floor((got / all) * 100)}%</span>` +
    `<div class="ach-bar"><i style="width:${(got / all) * 100}%"></i></div>` +
    `<div class="ach-tiers">${(['bronze', 'silver', 'gold', 'platinum'] as Tier[])
      .map((tier) => {
        const of = ACHIEVEMENTS.filter((a) => a.tier === tier);
        return `<span class="${tier}"><i></i>${of.filter((a) => s.unlocked[a.id]).length}/${of.length}</span>`;
      })
      .join('')}</div>`;
  body.appendChild(top);
  const list = h('div', 'ach-list');
  const date = (ms: number) => new Date(ms).toLocaleDateString(locale());
  // unlocked first, then the closest to unlocking
  const order = [...ACHIEVEMENTS].sort((a, b) => {
    const ua = s.unlocked[a.id] ? 1 : 0;
    const ub = s.unlocked[b.id] ? 1 : 0;
    if (ua !== ub) return ub - ua;
    const pa = a.progress ? a.progress(s)[0] / a.progress(s)[1] : 0;
    const pb = b.progress ? b.progress(s)[0] / b.progress(s)[1] : 0;
    return pb - pa;
  });
  for (const a of order) {
    const at = s.unlocked[a.id];
    const row = h('div', `ach-row${at ? ' got' : ''}`);
    let tail = '';
    if (at) tail = `<small>${t('ach.unlocked', { date: date(at) })}</small>`;
    else if (a.progress) {
      const [now, goal] = a.progress(s);
      tail = `<div class="ach-prog"><i style="width:${Math.min(100, (now / goal) * 100)}%"></i><em>${Math.min(now, goal)} / ${goal}</em></div>`;
    }
    row.innerHTML = `${achievementBadge(a, !!at)}<div class="ach-txt"><b>${t(`ach.${a.id}`)}</b><span>${t(`ach.${a.id}.d`)}</span>${tail}</div><i class="ach-tier ${a.tier}">${t(`ach.tier.${a.tier}`)}</i>`;
    list.appendChild(row);
  }
  body.appendChild(list);
}

/** "Achievement unlocked": a pill that drops in at the top, one at a time, with its sound. */
export class AchievementToast {
  private q: Promise<void> = Promise.resolve();

  constructor(
    private host: HTMLElement,
    private sfx: Sfx,
  ) {}

  show(list: AchievementDef[]) {
    for (const a of list)
      this.q = this.q.then(async () => {
        const el = h('div', `ach-toast ${a.tier}`, `${achievementBadge(a, true)}<div class="at-txt"><small>${t('ach.toast')}</small><b>${t(`ach.${a.id}`)}</b></div>`);
        this.host.appendChild(el);
        this.sfx.achievement(TIER_RARE[a.tier]);
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        el.classList.add('show');
        await new Promise((r) => setTimeout(r, 3400));
        el.classList.remove('show');
        await new Promise((r) => setTimeout(r, 450));
        el.remove();
      });
  }
}
