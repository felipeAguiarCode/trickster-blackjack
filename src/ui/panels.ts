import { version } from '../../package.json';
import { addStrings, getLang, t, type Lang } from '../core/i18n';
import { BACK_COLOR_IDS, BACK_PATTERN_IDS, type BackColor, type BackPattern, type Settings, type Speed } from '../core/settings';
import { BACK_COLORS, renderBack } from '../table/cardBacks';
import type { Hud } from './hud';
import { ICONS } from './icons';

type Opt<T> = [value: T, html: string, aria: string];

/** Segmented control made of icon buttons. */
function seg<T extends string>(opts: Opt<T>[], value: T, onPick: (v: T) => void): HTMLElement {
  const s = document.createElement('div');
  s.className = 'seg';
  for (const [v, html, aria] of opts) {
    const b = document.createElement('button');
    b.innerHTML = html;
    b.setAttribute('aria-label', aria);
    b.title = aria;
    b.className = v === value ? 'on' : '';
    b.onclick = () => {
      s.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      onPick(v);
    };
    s.appendChild(b);
  }
  return s;
}

const swatch = (c: BackColor) => `<i class="swatch" style="background:linear-gradient(135deg, ${BACK_COLORS[c][0]}, ${BACK_COLORS[c][1]})"></i>`;

/** A small picture of a card back. */
function backThumb(color: BackColor, pattern: BackPattern): string {
  const src = renderBack(color, pattern);
  const cv = document.createElement('canvas');
  cv.width = 96;
  cv.height = Math.round((96 * src.height) / src.width);
  const g = cv.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/png');
}

/**
 * Card back picker: a grid of the patterns, drawn in the chosen colour, and a grid of colours.
 * Picking either redraws the cards on the table at once.
 */
function backPicker(s: Settings, apply: (s: Settings) => void): HTMLElement {
  const box = document.createElement('div');
  box.className = 'backpick';
  const pats = document.createElement('div');
  pats.className = 'bp-patterns';
  const name = document.createElement('div');
  name.className = 'bp-name';
  const cols = document.createElement('div');
  cols.className = 'bp-colors';
  const drawPatterns = () => {
    pats.replaceChildren(
      ...BACK_PATTERN_IDS.map((p) => {
        const b = document.createElement('button');
        b.className = p === s.backPattern ? 'on' : '';
        b.setAttribute('aria-label', t(`back.${p}`));
        b.title = t(`back.${p}`);
        b.innerHTML = `<img alt="" src="${backThumb(s.back, p)}">`;
        b.onclick = () => {
          s.backPattern = p;
          apply(s);
          pats.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
          name.textContent = `${t(`back.${p}`)} · ${t(`backc.${s.back}`)}`;
        };
        return b;
      }),
    );
    name.textContent = `${t(`back.${s.backPattern}`)} · ${t(`backc.${s.back}`)}`;
  };
  cols.replaceChildren(
    ...BACK_COLOR_IDS.map((c) => {
      const b = document.createElement('button');
      b.className = c === s.back ? 'on' : '';
      b.setAttribute('aria-label', t(`backc.${c}`));
      b.title = t(`backc.${c}`);
      b.innerHTML = swatch(c);
      b.onclick = () => {
        s.back = c;
        apply(s);
        cols.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        drawPatterns();
      };
      return b;
    }),
  );
  drawPatterns();
  box.append(pats, name, cols);
  return box;
}

/** A big switch: green with a tick when on, dark with a cross when off. */
function toggle(on: boolean, aria: string, onFlip: (on: boolean) => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = `tog${on ? ' on' : ''}`;
  b.setAttribute('role', 'switch');
  b.setAttribute('aria-label', aria);
  b.setAttribute('aria-checked', String(on));
  b.innerHTML = `<span class="tog-yes">${ICONS.check}</span><span class="tog-no">${ICONS.close}</span><span class="tog-knob"></span>`;
  b.onclick = () => {
    on = !on;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
    onFlip(on);
  };
  return b;
}

const h = (tag: string, cls: string, html = '') => {
  const e = document.createElement(tag);
  e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

/** One line of the panel: an icon, a name and its control on the right. */
function line(icon: string, label: string, control: HTMLElement) {
  const r = h('div', 'set-row');
  r.append(h('span', 'set-ic', icon), h('span', 'set-lbl', label), control);
  return r;
}

/** A big bevelled button with an icon, like the table's buttons. */
function bigButton(icon: string, label: string, extra = '') {
  return h('button', 'set-big', `<span class="face"><span class="set-big-ic">${icon}</span><span class="set-big-txt">${label}</span>${extra}</span>`) as HTMLButtonElement;
}

export interface SettingsLinks {
  rules: () => void;
  credits: () => void;
}

const LANGS: Lang[] = ['en', 'pt'];
const LANG_NAME: Record<Lang, string> = { en: 'English', pt: 'Português' };

/**
 * The settings panel: a felt band with the title and the close button; the big buttons (how to
 * play, language, card back) and the switches (sound, volume, animations, HD graphics); then the
 * credits, the play-chips and privacy notes and the version. Language and card back open a page
 * of their own inside the panel.
 */
export function openSettings(hud: Hud, s: Settings, apply: (s: Settings) => void, links: SettingsLinks) {
  const click = () => hud.sfx.click();
  const m = h('div', 'modal live setmodal');
  const p = h('div', 'setpanel');
  const head = h('header', 'set-head');
  const back = h('button', 'set-backbtn', ICONS.chevron) as HTMLButtonElement;
  back.setAttribute('aria-label', t('set.back'));
  const title = h('h2', 'gold-text', t('settings.title'));
  const x = h('button', 'set-x', ICONS.close) as HTMLButtonElement;
  x.setAttribute('aria-label', t('aria.close'));
  head.append(back, title, x);
  const main = h('div', 'set-main');
  const page = h('div', 'set-page');
  p.append(head, main, page);
  m.appendChild(p);

  // ---------------- the top: big buttons and switches
  const top = h('section', 'set-top');
  const howto = bigButton(ICONS.book, t('set.howto'));
  howto.onclick = () => {
    click();
    links.rules();
  };
  const lang = bigButton(ICONS.globe, t('settings.lang'), `<span class="set-big-val">${LANG_NAME[getLang()]}</span>`);
  const thumb = () => `<img class="set-big-thumb" alt="" src="${backThumb(s.back, s.backPattern)}">`;
  const cards = bigButton(ICONS.deal, t('set.cardBack'), thumb());
  const vol = document.createElement('input');
  vol.type = 'range';
  vol.className = 'set-range';
  vol.min = '0';
  vol.max = '1';
  vol.step = '0.05';
  vol.value = String(s.volume);
  vol.setAttribute('aria-label', t('settings.volume'));
  const paintVol = () => vol.style.setProperty('--v', `${Math.round(Number(vol.value) * 100)}%`);
  paintVol();
  vol.oninput = () => {
    s.volume = Number(vol.value);
    paintVol();
    apply(s);
  };
  const volRow = line(ICONS.levels, t('settings.volume'), vol);
  volRow.classList.toggle('dim', s.muted);
  const speed = seg<Speed>(
    [
      ['normal', ICONS.speed1, 'Normal'],
      ['fast', ICONS.speed2, 'Fast'],
      ['instant', ICONS.speed3, 'Turbo'],
    ],
    s.speed,
    (v) => {
      click();
      s.speed = v;
      apply(s);
    },
  );
  speed.classList.add('set-seg');
  top.append(
    howto,
    lang,
    cards,
    line(
      ICONS.speaker,
      t('settings.sound'),
      toggle(!s.muted, t('settings.sound'), (on) => {
        s.muted = !on;
        volRow.classList.toggle('dim', s.muted);
        apply(s);
        click();
      }),
    ),
    volRow,
    line(ICONS.speed2, t('settings.speed'), speed),
    line(
      ICONS.sparkle,
      t('set.hd'),
      toggle(s.quality === 'high', t('set.hd'), (on) => {
        click();
        s.quality = on ? 'high' : 'low';
        apply(s);
      }),
    ),
  );

  // ---------------- the bottom: credits, the notes, the version
  const bottom = h('section', 'set-bottom');
  const credits = h('button', 'set-out', t('menu.credits'));
  credits.onclick = () => {
    click();
    links.credits();
  };
  const pills = h('div', 'set-pills');
  const chips = h('button', 'set-pill', t('set.chips'));
  chips.onclick = () => {
    click();
    hud.modal(t('splash.notice.title'), `<p>${t('splash.notice.body')}</p><p class="set-note">${t('splash.notice.small')}</p>`);
  };
  const privacy = h('button', 'set-pill', t('set.privacy'));
  privacy.onclick = () => {
    click();
    hud.modal(t('set.privacyTitle'), `<p>${t('set.privacyBody')}</p>`);
  };
  pills.append(chips, privacy);
  bottom.append(credits, pills, h('div', 'set-ver', `Trickster Blackjack · v${version}`));
  main.append(top, bottom);

  // ---------------- the pages inside the panel: language and card back
  const open = (name: string, body: HTMLElement) => {
    click();
    title.textContent = name.toUpperCase();
    page.replaceChildren(body);
    // the panel keeps its size while a page is open
    page.style.minHeight = `${main.offsetHeight}px`;
    p.classList.add('paged');
  };
  const shut = () => {
    title.textContent = t('settings.title');
    p.classList.remove('paged');
    cards.querySelector('.set-big-thumb')!.outerHTML = thumb();
  };
  lang.onclick = () => {
    const list = h('div', 'set-langs');
    for (const l of LANGS) {
      const b = h('button', `set-lang${l === getLang() ? ' on' : ''}`, `<b>${l.toUpperCase()}</b><span>${LANG_NAME[l]}</span>${ICONS.check}`);
      b.onclick = () => {
        click();
        if (l === getLang()) return shut();
        s.lang = l;
        // the game reloads in the new language
        apply(s);
      };
      list.appendChild(b);
    }
    open(t('settings.lang'), list);
  };
  cards.onclick = () => open(t('set.cardBack'), backPicker(s, apply));
  back.onclick = () => {
    click();
    shut();
  };

  const close = () => {
    m.remove();
  };
  x.onclick = () => {
    click();
    close();
  };
  m.addEventListener('click', (e) => {
    if (e.target === m) close();
  });
  hud.root.appendChild(m);
  return close;
}

addStrings(
  {
    'set.howto': 'HOW TO PLAY',
    'set.cardBack': 'CARD BACK',
    'set.hd': 'HD Graphics',
    'set.back': 'Back',
    'set.chips': 'Play chips',
    'set.privacy': 'Privacy',
    'set.privacyTitle': 'PRIVACY',
    'set.privacyBody':
      'Trickster Blackjack has no accounts, no ads and no tracking. Your settings, your run, the Museum and your achievements are kept only in this browser, on this device: the game sends them nowhere. Clearing the site’s data erases them.',
  },
  {
    'set.howto': 'COMO JOGAR',
    'set.cardBack': 'VERSO DAS CARTAS',
    'set.hd': 'Gráficos HD',
    'set.back': 'Voltar',
    'set.chips': 'Fichas fictícias',
    'set.privacy': 'Privacidade',
    'set.privacyTitle': 'PRIVACIDADE',
    'set.privacyBody':
      'O Trickster Blackjack não tem contas, anúncios nem rastreamento. Seus ajustes, sua jornada, o Museu e suas conquistas ficam só neste navegador, neste aparelho: o jogo não os envia para lugar nenhum. Apagar os dados do site apaga tudo isso.',
  },
);

const CREDITS_EN = `
  <p>Trickster Blackjack is played with <b>fictional chips</b> only: no real money, no real-money gambling and no purchases. "Trickster Blackjack" and Trump 21 are original names, not affiliated with any real casino or game.</p>
  <h4>Engine</h4>
  <p>"Card Engine" splash: original, made for this game.</p>
  <h4>Sound</h4>
  <p>Casino Audio — Kenney (kenney.nl), <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a>.</p>
  <h4>Textures</h4>
  <p>Felt: "Felt Backgrounds" — jbp4444, OpenGameArt.org, CC0.</p>
  <h4>Cards</h4>
  <p>Court cards (Jack, Queen, King): "English pattern playing cards" — Dmitry Fomin, Wikimedia Commons, CC0. Indices, suits, aces, the 1–11 cards, the card back (no logo), the deck box, the trump cards and the chips were drawn for this game.</p>
  <h4>Fonts</h4>
  <p>Cinzel — Natanael Gama · Barlow Condensed — Jeremy Tribby. SIL Open Font License 1.1.</p>
  <h4>Code</h4>
  <p>three.js (MIT) · GSAP ("Standard No Charge" license).</p>`;

const CREDITS_PT = `
  <p>Trickster Blackjack é jogado só com <b>fichas fictícias</b>: sem dinheiro real, apostas reais ou compras. "Trickster Blackjack" e Trump 21 são nomes originais, sem vínculo com cassinos ou jogos reais.</p>
  <h4>Engine</h4>
  <p>Splash "Card Engine": original, feita para este jogo.</p>
  <h4>Sons</h4>
  <p>Casino Audio — Kenney (kenney.nl), <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a>.</p>
  <h4>Texturas</h4>
  <p>Feltro: "Felt Backgrounds" — jbp4444, OpenGameArt.org, CC0.</p>
  <h4>Cartas</h4>
  <p>Figuras (Valete, Dama, Rei): "English pattern playing cards" — Dmitry Fomin, Wikimedia Commons, CC0. Índices, naipes, ases, as cartas de 1 a 11, o verso (sem logo), o estojo do baralho, as cartas de trunfo e as fichas foram desenhados para o jogo.</p>
  <h4>Fontes</h4>
  <p>Cinzel — Natanael Gama · Barlow Condensed — Jeremy Tribby. SIL Open Font License 1.1.</p>
  <h4>Código</h4>
  <p>three.js (MIT) · GSAP (licença gratuita "Standard No Charge").</p>`;

export const creditsHtml = () => (getLang() === 'pt' ? CREDITS_PT : CREDITS_EN);
