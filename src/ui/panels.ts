import { getLang, t } from '../core/i18n';
import { BACK_COLOR_IDS, BACK_PATTERN_IDS, type BackColor, type BackPattern, type Quality, type Settings, type Speed } from '../core/settings';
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

/** A row whose control takes the full width under its label. */
function stackRow(icon: string, label: string, control: HTMLElement): HTMLElement {
  const r = row(icon, label, control);
  r.classList.add('stack');
  return r;
}

function row(icon: string, label: string, control: HTMLElement): HTMLElement {
  const r = document.createElement('div');
  r.className = 'row';
  const l = document.createElement('span');
  l.className = 'row-label';
  l.innerHTML = `${icon}<span>${label}</span>`;
  r.append(l, control);
  return r;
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

export function openSettings(hud: Hud, s: Settings, apply: (s: Settings) => void, resetWallet: () => void) {
  const body = document.createElement('div');
  const vol = document.createElement('input');
  vol.type = 'range';
  vol.min = '0';
  vol.max = '1';
  vol.step = '0.05';
  vol.value = String(s.volume);
  vol.setAttribute('aria-label', t('settings.volume'));
  vol.oninput = () => {
    s.volume = Number(vol.value);
    apply(s);
  };
  body.append(
    row(
      ICONS.speaker,
      t('settings.sound'),
      seg<'on' | 'off'>(
        [
          ['on', ICONS.speaker, 'On'],
          ['off', ICONS.mute, 'Off'],
        ],
        s.muted ? 'off' : 'on',
        (v) => {
          s.muted = v === 'off';
          apply(s);
        },
      ),
    ),
    row('', t('settings.volume'), vol),
    row(
      ICONS.speed2,
      t('settings.speed'),
      seg<Speed>(
        [
          ['normal', ICONS.speed1, 'Normal'],
          ['fast', ICONS.speed2, 'Fast'],
          ['instant', ICONS.speed3, 'Turbo'],
        ],
        s.speed,
        (v) => {
          s.speed = v;
          apply(s);
        },
      ),
    ),
    row(
      ICONS.sparkle,
      t('settings.quality'),
      seg<Quality>(
        [
          ['high', ICONS.sparkle, 'High'],
          ['low', ICONS.leaf, 'Battery saver'],
        ],
        s.quality,
        (v) => {
          s.quality = v;
          apply(s);
        },
      ),
    ),
    stackRow(ICONS.deal, t('settings.back'), backPicker(s, apply)),
    row(
      ICONS.globe,
      t('settings.lang'),
      seg<'en' | 'pt'>(
        [
          ['en', '<b>EN</b>', 'English'],
          ['pt', '<b>PT</b>', 'Português'],
        ],
        getLang(),
        (v) => {
          s.lang = v;
          apply(s);
        },
      ),
    ),
  );
  const reset = document.createElement('button');
  reset.className = 'vbtn dark';
  reset.setAttribute('aria-label', t('settings.reset'));
  reset.innerHTML = `<span class="face">${ICONS.redo}</span><span class="lbl">${t('settings.reset')}</span>`;
  let armed = false;
  reset.onclick = () => {
    if (!armed) {
      armed = true;
      reset.className = 'vbtn red';
      reset.querySelector('.lbl')!.textContent = t('settings.resetConfirm');
      return;
    }
    resetWallet();
    reset.className = 'vbtn green';
    reset.querySelector('.face')!.innerHTML = ICONS.check;
    reset.disabled = true;
  };
  const ar = document.createElement('div');
  ar.className = 'actions-row';
  ar.appendChild(reset);
  body.appendChild(ar);
  hud.modal(t('settings.title'), body);
}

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
