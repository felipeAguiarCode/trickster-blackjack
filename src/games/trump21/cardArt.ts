import { ICONS, type IconName } from '../../ui/icons';
import type { TrumpId } from './rules';

/** The art of every Trick Card: an icon, a number or its own 24×24 SVG. Original drawings. */

/** Low Swap / High Swap: two cards under a two-way arrow, an arrow cut out of each (down: low, up: high). */
function swapArt(high: boolean) {
  const mark = (x: number) => (high ? `M${x - 2.2} 17.6h4.4L${x} 13.6z` : `M${x - 2.2} 13.6h4.4L${x} 17.6z`);
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 5 5.5 1.5v2.4h13V1.5l4 3.5-4 3.5V6.1h-13v2.4z"/>' +
    `<path fill-rule="evenodd" d="M2 10h8.2v12H2z${mark(6.1)}M13.8 10H22v12h-8.2z${mark(17.9)}"/></svg>`
  );
}
/** Art of the newer trumps, drawn like the shared 24×24 icons. */
const art = (d: string, evenodd = false) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path${evenodd ? ' fill-rule="evenodd"' : ''} d="${d}"/></svg>`;
const NEW_ART = {
  // an arrow lifting a card off the hand
  lighten: art('M12 1.8l6.4 6.9H14v6.6h-4V8.7H5.6zM4 17h16v2.6H4zM6.6 20.9h10.8v1.6H6.6z'),
  // a magnet pulling the card over
  heist: art('M4 8.2h5v3.1a3 3 0 0 0 6 0V8.2h5v3.1a8 8 0 0 1-16 0zM4 3h5v4H4zM15 3h5v4h-5z'),
  // a gift box with its bow
  gift: art('M3 8.4h8v3.8H3zM13 8.4h8v3.8h-8zM4 13.4h7v7.8H4zM13 13.4h7v7.8h-7zM12 8.2c-1.6-4-6.2-4.6-5.6-1.6C6.9 8.2 12 8.2 12 8.2zM12 8.2c1.6-4 6.2-4.6 5.6-1.6C17.1 8.2 12 8.2 12 8.2z'),
  // two bolts: two cards forced on the dealer
  overload: art('M9 1.5 2.5 12.8h4.3l-1.7 9.7 7.5-12.4H8.3zM18.5 1.5 12 12.8h4.3l-1.7 9.7 7.5-12.4h-4.3z'),
  // rewind
  rewind: art('M11.6 5v14L2 12zM21.6 5v14L12 12z'),
  // a brick wall
  barrier: art('M2 3.6h9.2V8H2zM12.8 3.6H22V8h-9.2zM2 9.8h4.4v4.4H2zM8 9.8h8v4.4H8zM17.6 9.8H22v4.4h-4.4zM2 16h9.2v4.4H2zM12.8 16H22v4.4h-9.2z'),
  // a target with an arrow struck dead centre (Precision's target has no arrow)
  bullseye:
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path fill-rule="evenodd" d="M10 5.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM10 8a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM10 10.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z"/>' +
    '<path d="M9.3 13.3 18.9 3.7l1.4 1.4-9.6 9.6z M17.6 1.6l.9 2.6 2.6.9 2.1-2.1-2.3-.7-.7-2.3z"/></svg>',
  // a card with a plus: new trumps
  reinforce: art('M5 2h14v20H5zM7.2 4.2v15.6h9.6V4.2zM11 8h2v3h3v2h-3v3h-2v-3H8v-2h3z', true),
  // two cards under a two-way arrow, each marked low (down) or high (up)
  swapLow: swapArt(false),
  swapHigh: swapArt(true),
  // two fanned hands under a two-way arrow
  swapHands:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 5 5.5 1.5v2.4h13V1.5l4 3.5-4 3.5V6.1h-13v2.4z"/>' +
    '<rect x="1.3" y="11" width="7" height="11" rx="1.2" opacity=".55" transform="rotate(-12 4.8 16.5)"/><rect x="4.2" y="10.4" width="7" height="11" rx="1.2"/>' +
    '<rect x="15.7" y="11" width="7" height="11" rx="1.2" opacity=".55" transform="rotate(12 19.2 16.5)"/><rect x="12.8" y="10.4" width="7" height="11" rx="1.2"/></svg>',
  // the deck, dealing out to both sides again
  // a card with an arrow dropping into it
  restock: art('M6 9.4h12V22H6zM8.2 11.6v8.2h7.6v-8.2zM12 1.4l4 4.2h-2.6v3H10.6v-3H8z', true),
  // tally marks, crossed
  count: art('M4 4h2.2v16H4zM8.6 4h2.2v16H8.6zM13.2 4h2.2v16h-2.2zM17.8 4H20v16h-2.2zM2 14.6 22 7.4V10L2 17.2z'),
  // binoculars
  scout:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.4" cy="15.4" r="4.6"/><circle cx="17.6" cy="15.4" r="4.6"/><path d="M3.4 12.4 6.6 4h3.4v8.4zM20.6 12.4 17.4 4H14v8.4zM10 7.6h4v4.4h-4z"/></svg>',
  // two cards changing places
  trade:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="9" width="8" height="12.5" rx="1.2"/><rect x="14" y="2.5" width="8" height="12.5" rx="1.2"/>' +
    '<path d="M4.5 6.4h5V4l3.6 3.4-3.6 3.4V8.6h-5zM19.5 18.6h-5V21l-3.6-3.4 3.6-3.4v2.4h5z"/></svg>',
  // a starburst
  bustBounty: art('M12 1.5l2.2 5.6 5.8-2-2.6 5.4 5.1 3.1-5.8 1.4.9 6-4.9-3.5-3.5 4.9-.9-6L2.5 17l3.7-4.7L1.8 8.6l6 .3z'),
  // an arrow turning back over two cards
  undo: art('M8 3.4 2 8.9l6 5.5V11h6.4a3.6 3.6 0 0 1 0 7.2H9.6v3H14.4a6.6 6.6 0 0 0 0-13.2H8z'),
  // a hand mirror with a glint
  mirror:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 1.5c4.4 0 7.5 3.8 7.5 8.3S16.4 18 12 18s-7.5-3.7-7.5-8.2S7.6 1.5 12 1.5zm0 2.4c-3 0-5.1 2.6-5.1 5.9s2.1 5.8 5.1 5.8 5.1-2.5 5.1-5.8S15 3.9 12 3.9z"/>' +
    '<path d="M10.8 18h2.4v2.4H17v2.1H7v-2.1h3.8zM8.8 8.2l3.8-3 .9 1.1-3.8 3z"/></svg>',
  // a black cat's head
  jinx: art('M3.6 2.6l4.6 4.6a9.4 9.4 0 0 1 7.6 0l4.6-4.6v10c0 5.2-3.8 8.9-8.4 8.9s-8.4-3.7-8.4-8.9zM8.4 11.2l2.6 1.6-2.6 1.4zM15.6 11.2 13 12.8l2.6 1.4z', true),
  // two cards alike, an equals sign under them
  copycat:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="8" height="12.5" rx="1.2"/><rect x="13.5" y="2.5" width="8" height="12.5" rx="1.2"/><path d="M7 17.4h10v2H7zM7 20.6h10v2H7z"/></svg>',
  // a hand of two cards under a turning arrow
  mulligan:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6a10 10 0 0 1 9.1 5.9l1.9-.9-.6 5.4-4.9-2.4 1.6-.8A7.3 7.3 0 0 0 12 4.3z"/>' +
    '<rect x="3.4" y="9.6" width="7.4" height="11.4" rx="1.1" transform="rotate(-12 7.1 15.3)"/><rect x="10.6" y="9.8" width="7.4" height="11.4" rx="1.1" transform="rotate(10 14.3 15.5)"/></svg>',
  // a die
  wildTarget: art('M4.4 3h15.2c.8 0 1.4.6 1.4 1.4v15.2c0 .8-.6 1.4-1.4 1.4H4.4C3.6 21 3 20.4 3 19.6V4.4C3 3.6 3.6 3 4.4 3zM8 6.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM16 6.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM12 10.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM8 14.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM16 14.3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z', true),
  // three cards over a cross
  purge:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2.6" width="6.6" height="10" rx="1" opacity=".55" transform="rotate(-14 6.3 7.6)"/><rect x="8.7" y="1.6" width="6.6" height="10" rx="1" opacity=".8"/><rect x="14.4" y="2.6" width="6.6" height="10" rx="1" opacity=".55" transform="rotate(14 17.7 7.6)"/>' +
    '<path d="M7 14.6l1.8-1.8 3.2 3.2 3.2-3.2 1.8 1.8-3.2 3.2 3.2 3.2-1.8 1.8-3.2-3.2-3.2 3.2L7 21.8l3.2-3.2z"/></svg>',
  // three new cards fanned out, a plus under them
  windfall:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.2" y="4.6" width="6.6" height="10.4" rx="1" transform="rotate(-16 5.5 9.8)"/><rect x="8.7" y="2.6" width="6.6" height="10.4" rx="1"/><rect x="15.2" y="4.6" width="6.6" height="10.4" rx="1" transform="rotate(16 18.5 9.8)"/>' +
    '<path d="M11 15.6h2v2.6h2.6v2H13v2.6h-2v-2.6H8.4v-2H11z"/></svg>',
  // an hourglass
  suddenDeath: art('M5 2h14v2.2h-1.4c0 3.6-2.2 5.6-3.9 7.8 1.7 2.2 3.9 4.2 3.9 7.8H19V22H5v-2.2h1.4c0-3.6 2.2-5.6 3.9-7.8C8.6 9.8 6.4 7.8 6.4 4.2H5z'),
  // a cut gem
  jackpot: art('M6.4 3h11.2L22 9 12 21.6 2 9zM4.8 8.4h14.4l-.6-.9H5.4zM11.4 4.4h1.2v4h-1.2z', true),
  // a shield with a star cut out of it
  immunity: art('M12 1.5 20.5 5v6.6c0 5.2-3.6 9.6-8.5 11-4.9-1.4-8.5-5.8-8.5-11V5zM12 6.2l1.6 3.4 3.7.4-2.8 2.5.8 3.7L12 14.3l-3.3 1.9.8-3.7-2.8-2.5 3.7-.4z', true),
  // a slot machine: three reels and the lever
  slotMachine: art('M3 6h15.5v14.5H3zM5 8.4v7.6h3.2V8.4zM9.15 8.4v7.6h3.2V8.4zM13.3 8.4v7.6h3.2V8.4zM5 17.6h11.5v1.2H5zM6 2.6h9.5V5H6zM21 3.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zM20.3 6.2h1.4v7.6h-3.2v-1.4h1.8z', true),
  safeExit:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 1.8h11v5.6h-2.2V4H4.7v16h6.6v-3.4h2.2v5.6h-11z"/>' +
    '<path d="M4.7 4l5.4 1.6v14.6L4.7 20z" opacity=".55"/><path d="M11.6 10.8h6.2V7.6l4.7 4.4-4.7 4.4v-3.2h-6.2z"/></svg>',
  redeal:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="1.5" width="7" height="10" rx="1.2" opacity=".5"/><rect x="8.5" y="3.8" width="7" height="10" rx="1.2" opacity=".75"/>' +
    '<rect x="8.5" y="6.1" width="7" height="10" rx="1.2"/><path d="M7.2 18.4H4.6v2.3L1 17.6l3.6-3.1v2.3h2.6zM16.8 18.4h2.6v2.3l3.6-3.1-3.6-3.1v2.3h-2.6z"/></svg>',
};


/**
 * The third wave's art: outlined shapes with a short mark (a card, a shield, a chip, an eye) and
 * small drawings of their own, all 24×24 like the shared icons. The mark takes the icon's colour.
 */
const mark = (s: string, y: number) =>
  `<text x="12" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Cinzel, 'Barlow Condensed', serif" font-weight="900" font-size="${s.length <= 1 ? 10 : s.length === 2 ? 8 : 6}">${s}</text>`;
const marked = (shape: string, s: string, y = 12.5) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${shape}"/>${mark(s, y)}</svg>`;
const CARD = 'M5 1.5h14v21H5zM6.8 3.3v17.4h10.4V3.3z';
const SHIELD = 'M12 1.2 3.2 4.6v6.6c0 5.5 3.7 9.9 8.8 11.6 5.1-1.7 8.8-6.1 8.8-11.6V4.6zM12 3.3 5 6v5.2c0 4.5 2.9 8.1 7 9.6 4.1-1.5 7-5.1 7-9.6V6z';
const CHIP = 'M12 1.5a10.5 10.5 0 1 1 0 21a10.5 10.5 0 1 1 0-21zM12 4.3a7.7 7.7 0 1 0 0 15.4a7.7 7.7 0 1 0 0-15.4z';
const EYE = 'M12 2.5c-4.6 0-8.2 2.6-10 5.3 1.8 2.7 5.4 5.3 10 5.3s8.2-2.6 10-5.3c-1.8-2.7-5.4-5.3-10-5.3zm0 2.2a3.1 3.1 0 1 1 0 6.2 3.1 3.1 0 0 1 0-6.2z';
const card = (s: string) => marked(CARD, s);
const shield = (s: string) => marked(SHIELD, s, 12);
const chip = (s: string) => marked(CHIP, s, 12.2);
const eye = (s: string) => marked(EYE, s, 18.6);
const ART3 = {
  hourglass: art('M5.5 2h13v2.2h-1.3c0 3.2-2.2 5.4-4.1 7.8 1.9 2.4 4.1 4.6 4.1 7.8h1.3V22h-13v-2.2h1.3c0-3.2 2.2-5.4 4.1-7.8C9 9.6 6.8 7.4 6.8 4.2H5.5z'),
  weight: art('M8 3.5a4 4 0 0 1 8 0V8h-2.2V3.8a1.8 1.8 0 0 0-3.6 0V8H8zM6.5 9h11l2.5 13H4z'),
  crosshair: art('M11 1h2v3.1a8 8 0 0 1 6.9 6.9H23v2h-3.1a8 8 0 0 1-6.9 6.9V23h-2v-3.1a8 8 0 0 1-6.9-6.9H1v-2h3.1A8 8 0 0 1 11 4.1zM12 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM12 10.5a1.5 1.5 0 1 1 0 3a1.5 1.5 0 1 1 0-3z', true),
  tripwire: art('M2 20.5h20V23H2zM3.5 7h2.4v13.5H3.5zM18.1 7h2.4v13.5h-2.4zM5.9 12.2h12.2v1.6H5.9zM2.6 4.5l2.1-2.1 2.1 2.1-2.1 2.1zM17.2 4.5l2.1-2.1 2.1 2.1-2.1 2.1z'),
  anchor: art('M11 1.5h2V4h3v2h-3v12.9c2.7-.4 4.7-2.3 5.2-4.9H16l3.2-3.6 3.3 3.6h-2.2c-.6 4.4-4 7.6-8.3 7.6S4.3 18.4 3.7 14H1.5l3.3-3.6L8 14H5.8c.5 2.6 2.5 4.5 5.2 4.9V6H8V4h3z'),
  burst: art('M12 1l2.4 6 6.1-2.2-2.8 5.9L23 14l-6.4.9.9 6.4L12 17.8l-5.5 3.5.9-6.4L1 14l5.3-3.3-2.8-5.9 6.1 2.2z'),
  swipe: art('M14 3h8v12h-8zM2.5 15.5 8 10v3.6h4.5v3.8H8V21z'),
  drop: art('M12 1.5c3.3 4.8 7.2 8.7 7.2 13.2a7.2 7.2 0 0 1-14.4 0c0-4.5 3.9-8.4 7.2-13.2z'),
  skull: art('M12 2a8.5 8.5 0 0 0-8.5 8.5c0 3.1 1.7 5.7 4.2 7.1V22h8.6v-4.4c2.5-1.4 4.2-4 4.2-7.1A8.5 8.5 0 0 0 12 2zM8.8 8.6a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4zM15.2 8.6a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4zM11 14.5h2l-1 2.2z', true),
  king: art('M11 1h2v2h2v2h-2v2.1a4.3 4.3 0 0 1 3.4 4.2c0 1.8-.9 3.1-2 4.1l1.1 3.1H8.5l1.1-3.1c-1.1-1-2-2.3-2-4.1A4.3 4.3 0 0 1 11 7.1V5H9V3h2zM5.5 19.8h13V23h-13z'),
  sun: art('M12 6.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11zM11 .5h2v4h-2zM11 19.5h2v4h-2zM.5 11h4v2h-4zM19.5 11h4v2h-4zM3.3 4.7l1.4-1.4 2.8 2.8-1.4 1.4zM16.5 17.9l1.4-1.4 2.8 2.8-1.4 1.4zM3.3 19.3l2.8-2.8 1.4 1.4-2.8 2.8zM16.5 6.1l2.8-2.8 1.4 1.4-2.8 2.8z'),
  pin: art('M8.5 1.5h7v2.2l-1.2 1.1v5.4l3.2 3.3v2.3h-4.3v6.2L12 23l-1.2-1v-6.2H6.5v-2.3l3.2-3.3V4.8L8.5 3.7z'),
  pillow: art('M3.5 5.5c3.5-2.2 13.5-2.2 17 0 1.6 2.4 1.6 10.6 0 13-3.5 2.2-13.5 2.2-17 0-1.6-2.4-1.6-10.6 0-13zM6 8.3c2.8-1.3 9.2-1.3 12 0 .9 1.8.9 5.6 0 7.4-2.8 1.3-9.2 1.3-12 0-.9-1.8-.9-5.6 0-7.4z', true),
  curtain: art('M1.5 1.5h21v2.2h-21zM2.5 3.7h8.3c0 6.4-2.2 12.6-6.4 17.8H2.5zM13.2 3.7h8.3v17.8h-1.9c-4.2-5.2-6.4-11.4-6.4-17.8z'),
  thorns: art('M11 1.5h2v21h-2zM13 5.2l5.3-2.4-2 5.2zM11 10.4 5.7 8l2 5.2zM13 14.4l5.3-1.2-3.2 4.4z'),
  chapel: art('M12 1l1.1 1.1V4H15v1.6h-1.9v2.2L20.5 12v10.5H15V17a3 3 0 0 0-6 0v5.5H3.5V12l7.4-4.2V5.6H9V4h1.9V2.1z'),
  three: art('M1.5 8h6.4v13H1.5zM8.8 3h6.4v13H8.8zM16.1 8h6.4v13h-6.4z'),
  flag: art('M4.5 1.5h2.2v21H4.5zM6.7 2.5h13.8l-3.6 5 3.6 5H6.7z'),
  buoy: art('M12 1.5a10.5 10.5 0 1 1 0 21a10.5 10.5 0 1 1 0-21zM12 6.8a5.2 5.2 0 1 0 0 10.4a5.2 5.2 0 1 0 0-10.4zM10.6 1.6h2.8v5.4h-2.8zM10.6 17h2.8v5.4h-2.8zM1.6 10.6h5.4v2.8H1.6zM17 10.6h5.4v2.8H17z', true),
  shortDeck: art('M3 6h11v16H3zM5 3h11v1.6H5zM15.5 2h6v9h-6z'),
};

export const TRUMP_ICON: Record<TrumpId, { icon?: IconName; text?: string; svg?: string }> = {
  glimpse: { icon: 'eye' },
  precision: { icon: 'target' },
  feather: { icon: 'feather' },
  call1: { text: '1' },
  call2: { text: '2' },
  call3: { text: '3' },
  call4: { text: '4' },
  call5: { text: '5' },
  call6: { text: '6' },
  call7: { text: '7' },
  call8: { text: '8' },
  lighten: { svg: NEW_ART.lighten },
  twin: { icon: 'twin' },
  redraw: { icon: 'cycle' },
  recall: { icon: 'redo' },
  foresight: { icon: 'crystal' },
  reshuffle: { icon: 'shuffle' },
  line17: { text: '17' },
  line18: { text: '18' },
  line19: { text: '19' },
  line20: { text: '20' },
  reset21: { text: '21' },
  line22: { text: '22' },
  line23: { text: '23' },
  line24: { text: '24' },
  line27: { text: '27' },
  line29: { text: '29' },
  burn: { icon: 'flame' },
  switch: { icon: 'swap' },
  force: { icon: 'bolt' },
  freeze: { icon: 'snow' },
  shatter: { icon: 'crack' },
  pickpocket: { icon: 'grab' },
  blindfold: { icon: 'mask' },
  guard: { icon: 'shield' },
  fortress: { icon: 'castle' },
  stakes: { icon: 'chips' },
  bounty: { icon: 'crown' },
  heist: { svg: NEW_ART.heist },
  gift: { svg: NEW_ART.gift },
  overload: { svg: NEW_ART.overload },
  rewind: { svg: NEW_ART.rewind },
  barrier: { svg: NEW_ART.barrier },
  bullseye: { svg: NEW_ART.bullseye },
  reinforce: { svg: NEW_ART.reinforce },
  swapLow: { svg: NEW_ART.swapLow },
  swapHigh: { svg: NEW_ART.swapHigh },
  swapHands: { svg: NEW_ART.swapHands },
  redeal: { svg: NEW_ART.redeal },
  safeExit: { svg: NEW_ART.safeExit },
  restock: { svg: NEW_ART.restock },
  count: { svg: NEW_ART.count },
  raise: { text: '+1' },
  lower: { text: '−1' },
  scout: { svg: NEW_ART.scout },
  trade: { svg: NEW_ART.trade },
  lock: { icon: 'lock' },
  bustBounty: { svg: NEW_ART.bustBounty },
  undo: { svg: NEW_ART.undo },
  mirror: { svg: NEW_ART.mirror },
  jinx: { svg: NEW_ART.jinx },
  copycat: { svg: NEW_ART.copycat },
  mulligan: { svg: NEW_ART.mulligan },
  wildTarget: { svg: NEW_ART.wildTarget },
  purge: { svg: NEW_ART.purge },
  windfall: { svg: NEW_ART.windfall },
  suddenDeath: { svg: NEW_ART.suddenDeath },
  jackpot: { svg: NEW_ART.jackpot },
  immunity: { svg: NEW_ART.immunity },
  slotMachine: { svg: NEW_ART.slotMachine },
  // the third wave
  chill: { svg: ART3.hourglass },
  weigh: { svg: ART3.weight },
  snipe: { svg: ART3.crosshair },
  trip: { svg: ART3.tripwire },
  anchor: { svg: ART3.anchor },
  stun: { svg: ART3.burst },
  swipe: { svg: ART3.swipe },
  sap: { svg: ART3.drop },
  hex: { svg: ART3.skull },
  checkmate: { svg: ART3.king },
  brace: { svg: ART3.sun },
  grip: { svg: ART3.pin },
  padding: { svg: ART3.pillow },
  veil: { svg: ART3.curtain },
  sentinel: { svg: shield('1') },
  thorns: { svg: ART3.thorns },
  ward: { svg: shield('2') },
  sanctum: { svg: ART3.chapel },
  aegis: { svg: shield('3') },
  bastion: { svg: shield('∞') },
  plusOne: { svg: card('+1') },
  flip: { svg: card('⇅') },
  bump: { svg: card('↑') },
  dip: { svg: card('↓') },
  midCard: { svg: ART3.three },
  exchange: { svg: card('⇄') },
  bestOfTwo: { svg: card('2:1') },
  sculpt: { svg: card('≈') },
  alchemy: { svg: card('Au') },
  rewrite: { svg: card('★') },
  sweetener: { svg: chip('1½') },
  safetyNet: { svg: chip('½') },
  insurance: { svg: chip('=') },
  natural: { svg: chip('2') },
  closeCall: { svg: chip('±1') },
  underdog: { svg: chip('4+') },
  highRoller: { svg: chip('2½') },
  luckySeven: { svg: chip('7') },
  goldRush: { svg: chip('$') },
  motherlode: { svg: chip('×4') },
  tell: { svg: eye('?') },
  intent: { svg: eye('→') },
  tally: { svg: eye('6+') },
  sniff: { svg: eye('✦') },
  xray: { svg: eye('X') },
  forecast: { svg: eye('Σ') },
  deepScout: { svg: eye('5') },
  insight: { svg: eye('1') },
  clairvoyance: { svg: eye('3') },
  omniscience: { svg: eye('∞') },
  cardCap: { text: '≤4' },
  shortDeck: { svg: ART3.shortDeck },
  raiseTwo: { text: '+2' },
  dropTwo: { text: '−2' },
  aceHigh: { svg: card('A') },
  softLine: { text: '~' },
  ceasefire: { svg: ART3.flag },
  line25: { text: '25' },
  lowWins: { text: 'LO' },
  tailor: { text: '⊙' },
  recycle: { svg: card('⟳') },
  barter: { svg: card('⇆') },
  cache: { svg: card('+2') },
  reroll: { svg: card('⟲') },
  salvage: { svg: card('↶') },
  forge: { svg: card('2›1') },
  duplicate: { svg: card('×2') },
  treasure: { svg: card('R+') },
  vault: { svg: card('E+') },
  mastermind: { svg: card('5') },
  shave: { svg: card('−1') },
  shed: { svg: card('↓1') },
  thaw: { text: '0°' },
  trim: { svg: card('−2') },
  softLanding: { svg: card('↘') },
  cushion: { text: '±2' },
  rescue: { text: 'SOS' },
  savingThrow: { svg: card('↺') },
  rollback: { svg: card('«') },
  lifeline: { svg: ART3.buoy },
};

/** The art in the middle of a Trick Card. */
export const trumpFace = (id: TrumpId) => {
  const ic = TRUMP_ICON[id];
  return ic.svg ?? (ic.icon ? ICONS[ic.icon] : `<em>${ic.text}</em>`);
};
