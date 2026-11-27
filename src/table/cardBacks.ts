import type { BackColor, BackPattern } from '../core/settings';

/**
 * Card backs: twelve original patterns in the styles of classic casino decks (a fine diamond
 * lattice, a fan medallion, ornate scrollwork, a checker, guilloché rosettes, Art Deco, pinstripe,
 * honeycomb, quatrefoil, stars, a plain casino back and the lake waves), each in any of twelve
 * colours. None carries a logo, a brand or a name: they are drawn here in canvas, line by line.
 */

export const BACK_W = 512;
export const BACK_H = 716;
const RAD = 34;

/** Two tones of each colour: the centre and the edge of the field. */
export const BACK_COLORS: Record<BackColor, [string, string]> = {
  vermelho: ['#b3141f', '#6c0a12'],
  azul: ['#1f55b3', '#0d2a66'],
  bordo: ['#7a1129', '#4a0817'],
  marinho: ['#16295a', '#0a1533'],
  esmeralda: ['#0f5a3c', '#073322'],
  petroleo: ['#11706f', '#063b3d'],
  roxo: ['#5c2c8e', '#2d1150'],
  rosa: ['#b23d72', '#62163b'],
  cobre: ['#b4581f', '#64290a'],
  dourado: ['#9c7722', '#563d0a'],
  grafite: ['#5b6271', '#262a32'],
  preto: ['#2b2b31', '#0b0b0e'],
};


type G = CanvasRenderingContext2D;
interface Field {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
}
const CX = BACK_W / 2;
const CY = BACK_H / 2;
/** The light ink of the patterns, at an alpha. */
const ink = (a: number) => `rgba(255,234,196,${a})`;
const GOLD = 'rgba(240,206,130,.88)';

function roundRect(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function paper(g: G) {
  roundRect(g, 2, 2, BACK_W - 4, BACK_H - 4, RAD);
  const grd = g.createLinearGradient(0, 0, BACK_W * 0.3, BACK_H);
  grd.addColorStop(0, '#fffef9');
  grd.addColorStop(1, '#f4efe1');
  g.fillStyle = grd;
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(60,50,30,.28)';
  g.stroke();
}

/** Small deterministic random numbers, so a pattern always draws the same. */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function frameLine(g: G, f: Field, inset: number, width: number, color = GOLD) {
  g.strokeStyle = color;
  g.lineWidth = width;
  roundRect(g, f.x + inset, f.y + inset, f.w - 2 * inset, f.h - 2 * inset, Math.max(4, f.r - inset));
  g.stroke();
}

// ---------------------------------------------------------------- the patterns (drawn clipped to the field)

/** Lake: a diagonal lattice with a little wave in every cell. */
function lake(g: G) {
  g.strokeStyle = ink(0.28);
  g.lineWidth = 2;
  const step = 30;
  for (let i = -BACK_H; i < BACK_W + BACK_H; i += step) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + BACK_H, BACK_H);
    g.moveTo(i, BACK_H);
    g.lineTo(i + BACK_H, 0);
    g.stroke();
  }
  g.strokeStyle = ink(0.42);
  g.lineWidth = 2.2;
  for (let y = 0; y < BACK_H + step; y += step) {
    for (let x = (y / step) % 2 ? step / 2 : 0; x < BACK_W + step; x += step) {
      g.beginPath();
      g.moveTo(x - 6, y + 1);
      g.quadraticCurveTo(x - 3, y - 4, x, y + 1);
      g.quadraticCurveTo(x + 3, y + 6, x + 6, y + 1);
      g.stroke();
    }
  }
}

/** Diamond: the fine diamond lattice of a casino deck, a small diamond at every crossing. */
function diamond(g: G) {
  const s = 22;
  g.strokeStyle = ink(0.42);
  g.lineWidth = 2.2;
  for (let i = -BACK_H; i < BACK_W + BACK_H; i += s) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + BACK_H, BACK_H);
    g.moveTo(i, BACK_H);
    g.lineTo(i + BACK_H, 0);
    g.stroke();
  }
  g.fillStyle = ink(0.7);
  for (let y = 0; y < BACK_H + s; y += s / 2) {
    const odd = Math.round(y / (s / 2)) % 2;
    for (let x = odd ? s / 2 : 0; x < BACK_W + s; x += s) {
      g.beginPath();
      g.moveTo(x, y - 4);
      g.lineTo(x + 4, y);
      g.lineTo(x, y + 4);
      g.lineTo(x - 4, y);
      g.closePath();
      g.fill();
    }
  }
}

/** Fan: a ground of fine arcs, a fan medallion in the centre and a quarter fan in every corner. */
function fan(g: G, f: Field) {
  g.strokeStyle = ink(0.16);
  g.lineWidth = 1.6;
  for (let r = 20; r < 900; r += 14) {
    g.beginPath();
    g.arc(CX, BACK_H + 60, r, Math.PI, 2 * Math.PI);
    g.stroke();
  }
  const rays = (x: number, y: number, r: number, a0: number, a1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const b = a0 + ((a1 - a0) * (i + 1)) / n;
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, r, a, b);
      g.closePath();
      g.fillStyle = i % 2 ? ink(0.12) : ink(0.42);
      g.fill();
    }
    g.strokeStyle = ink(0.8);
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, r, a0, a1);
    g.stroke();
    g.beginPath();
    g.arc(x, y, r * 0.32, a0, a1);
    g.stroke();
  };
  rays(CX, CY, 150, 0, Math.PI * 2, 48);
  g.fillStyle = BACK_COLORS_CURRENT[0];
  g.beginPath();
  g.arc(CX, CY, 42, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = ink(0.85);
  g.lineWidth = 3;
  g.stroke();
  g.beginPath();
  g.arc(CX, CY, 172, 0, Math.PI * 2);
  g.stroke();
  const k = 110;
  rays(f.x, f.y, k, 0, Math.PI / 2, 10);
  rays(f.x + f.w, f.y, k, Math.PI / 2, Math.PI, 10);
  rays(f.x + f.w, f.y + f.h, k, Math.PI, Math.PI * 1.5, 10);
  rays(f.x, f.y + f.h, k, Math.PI * 1.5, Math.PI * 2, 10);
}

/** Ornate: scrollwork mirrored into the four quarters around a rosette, on a dotted ground. */
function ornate(g: G) {
  g.fillStyle = ink(0.22);
  for (let y = 10; y < BACK_H; y += 16) for (let x = (y / 16) % 2 ? 18 : 10; x < BACK_W; x += 16) g.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
  const spiral = (x: number, y: number, r: number, turns: number, dir: number, rot: number) => {
    g.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r);
    const n = 40 * turns;
    for (let i = 1; i <= n; i++) {
      const a = rot + dir * (i / n) * turns * Math.PI * 2;
      const rr = r * (1 - (0.85 * i) / n);
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
  };
  const quarter = () => {
    g.beginPath();
    // the main stem from the rosette out to the corner
    g.moveTo(34, 20);
    g.bezierCurveTo(110, 10, 150, 110, 110, 160);
    g.bezierCurveTo(80, 200, 140, 250, 190, 230);
    spiral(170, 236, 22, 1.2, -1, 0.2);
    g.moveTo(110, 160);
    g.bezierCurveTo(160, 170, 200, 120, 196, 80);
    spiral(180, 78, 18, 1.1, 1, 0);
    g.moveTo(20, 40);
    g.bezierCurveTo(10, 120, 70, 170, 60, 230);
    g.bezierCurveTo(52, 280, 120, 300, 150, 290);
    spiral(132, 286, 18, 1.1, -1, 0.4);
    g.moveTo(60, 230);
    g.bezierCurveTo(20, 250, 20, 300, 40, 315);
    spiral(48, 300, 14, 1, 1, 1.2);
    g.stroke();
    // leaves along the stems
    g.beginPath();
    for (const [x, y, a] of [
      [124, 110, -0.6],
      [86, 186, 0.8],
      [44, 120, 1.9],
      [96, 270, 0.2],
      [168, 130, -1.2],
    ]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.moveTo(0, 0);
      g.quadraticCurveTo(10, -10, 24, 0);
      g.quadraticCurveTo(10, 10, 0, 0);
      g.restore();
    }
    g.fill();
  };
  g.strokeStyle = ink(0.62);
  g.fillStyle = ink(0.45);
  g.lineWidth = 3.2;
  g.lineCap = 'round';
  for (const [sx, sy] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    g.save();
    g.translate(CX, CY);
    g.scale(sx, sy);
    quarter();
    g.restore();
  }
  // the rosette
  g.save();
  g.translate(CX, CY);
  g.fillStyle = ink(0.55);
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    g.beginPath();
    g.ellipse(0, -20, 8, 18, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = ink(0.85);
  g.beginPath();
  g.arc(0, 0, 8, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** Checker: small squares in two tones inside a wide plain band. */
function checker(g: G, f: Field) {
  const s = 18;
  g.fillStyle = ink(0.2);
  for (let y = f.y; y < f.y + f.h; y += s) for (let x = f.x; x < f.x + f.w; x += s) if ((Math.round((x - f.x) / s) + Math.round((y - f.y) / s)) % 2) g.fillRect(x, y, s, s);
  // the band: the field colour over the edge, with a fine line inside it
  g.strokeStyle = BACK_COLORS_CURRENT[1];
  g.lineWidth = 52;
  roundRect(g, f.x, f.y, f.w, f.h, f.r);
  g.stroke();
  frameLine(g, f, 30, 2.4, ink(0.75));
}

/** Guilloché: overlapping rosettes like a bank note's, and a waved border. */
function guilloche(g: G, f: Field) {
  const rose = (R: number, r: number, d: number, alpha: number, rot: number) => {
    g.strokeStyle = ink(alpha);
    g.lineWidth = 1.4;
    g.beginPath();
    const n = 1400;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2 * (r / gcd(R, r));
      const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
      const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const px = CX + x * c - y * s;
      const py = CY + x * s + y * c;
      if (i) g.lineTo(px, py);
      else g.moveTo(px, py);
    }
    g.stroke();
  };
  rose(150, 36, 60, 0.5, 0);
  rose(150, 36, 60, 0.35, Math.PI / 24);
  rose(96, 24, 30, 0.6, 0);
  // waved lines along every side
  g.strokeStyle = ink(0.4);
  g.lineWidth = 1.4;
  for (let k = 0; k < 5; k++) {
    const inset = 18 + k * 7;
    g.beginPath();
    for (let x = f.x; x <= f.x + f.w; x += 3) g.lineTo(x, f.y + inset + Math.sin(x / 9 + k) * 4);
    g.stroke();
    g.beginPath();
    for (let x = f.x; x <= f.x + f.w; x += 3) g.lineTo(x, f.y + f.h - inset + Math.sin(x / 9 + k) * 4);
    g.stroke();
    g.beginPath();
    for (let y = f.y; y <= f.y + f.h; y += 3) g.lineTo(f.x + inset + Math.sin(y / 9 + k) * 4, y);
    g.stroke();
    g.beginPath();
    for (let y = f.y; y <= f.y + f.h; y += 3) g.lineTo(f.x + f.w - inset + Math.sin(y / 9 + k) * 4, y);
    g.stroke();
  }
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Art Deco: rising sun arcs from both ends, stepped lines and nested diamonds in the centre. */
function deco(g: G, f: Field) {
  g.strokeStyle = ink(0.4);
  g.lineWidth = 2.2;
  for (let r = 30; r < 300; r += 16) {
    g.beginPath();
    g.arc(CX, f.y + f.h, r, Math.PI, 2 * Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(CX, f.y, r, 0, Math.PI);
    g.stroke();
  }
  g.strokeStyle = ink(0.28);
  for (let x = f.x + 20; x < f.x + f.w; x += 20) {
    g.beginPath();
    g.moveTo(x, f.y);
    g.lineTo(x, f.y + f.h);
    g.stroke();
  }
  // the centre: nested diamonds over the field colour
  g.fillStyle = BACK_COLORS_CURRENT[0];
  g.beginPath();
  g.moveTo(CX, CY - 200);
  g.lineTo(CX + 150, CY);
  g.lineTo(CX, CY + 200);
  g.lineTo(CX - 150, CY);
  g.closePath();
  g.fill();
  for (let i = 0; i < 6; i++) {
    const k = 1 - i * 0.15;
    g.strokeStyle = ink(i ? 0.5 : 0.9);
    g.lineWidth = i ? 2 : 4;
    g.beginPath();
    g.moveTo(CX, CY - 200 * k);
    g.lineTo(CX + 150 * k, CY);
    g.lineTo(CX, CY + 200 * k);
    g.lineTo(CX - 150 * k, CY);
    g.closePath();
    g.stroke();
  }
  g.fillStyle = ink(0.7);
  for (const [dx, dy] of [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ]) {
    g.beginPath();
    g.arc(CX + dx * 30, CY + dy * 40, 6, 0, Math.PI * 2);
    g.fill();
  }
}

/** Pinstripe: fine diagonal stripes and a framed centre panel with small crosses. */
function pinstripe(g: G, f: Field) {
  g.strokeStyle = ink(0.24);
  g.lineWidth = 2;
  for (let i = -BACK_H; i < BACK_W + BACK_H; i += 12) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + BACK_H, BACK_H);
    g.stroke();
  }
  const p = { x: f.x + 78, y: f.y + 96, w: f.w - 156, h: f.h - 192 };
  g.fillStyle = BACK_COLORS_CURRENT[0];
  roundRect(g, p.x, p.y, p.w, p.h, 24);
  g.fill();
  g.strokeStyle = ink(0.85);
  g.lineWidth = 3;
  g.stroke();
  roundRect(g, p.x + 10, p.y + 10, p.w - 20, p.h - 20, 16);
  g.lineWidth = 1.6;
  g.stroke();
  g.strokeStyle = ink(0.45);
  g.lineWidth = 2;
  for (let y = p.y + 36; y < p.y + p.h - 20; y += 26)
    for (let x = p.x + 34; x < p.x + p.w - 20; x += 26) {
      g.beginPath();
      g.moveTo(x - 5, y);
      g.lineTo(x + 5, y);
      g.moveTo(x, y - 5);
      g.lineTo(x, y + 5);
      g.stroke();
    }
}

/** Honeycomb: a hexagon grid with a dot in every cell. */
function honeycomb(g: G) {
  const r = 17;
  const w = Math.sqrt(3) * r;
  g.strokeStyle = ink(0.4);
  g.lineWidth = 2;
  g.fillStyle = ink(0.3);
  for (let row = -1, y = 0; y < BACK_H + r * 2; row++, y += r * 1.5) {
    for (let x = row % 2 ? w / 2 : 0; x < BACK_W + w; x += w) {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + (i * Math.PI) / 3;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      g.closePath();
      g.stroke();
      g.beginPath();
      g.arc(x, y, 2.4, 0, Math.PI * 2);
      g.fill();
    }
  }
}

/** Quatrefoil: four-lobed tracery in a grid, a diamond between the lobes. */
function quatrefoil(g: G) {
  const s = 48;
  const r = 11;
  g.strokeStyle = ink(0.46);
  g.lineWidth = 2.2;
  g.fillStyle = ink(0.4);
  for (let y = 0; y < BACK_H + s; y += s)
    for (let x = 0; x < BACK_W + s; x += s) {
      g.beginPath();
      for (const [dx, dy] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ]) {
        g.moveTo(x + dx * r + r, y + dy * r);
        g.arc(x + dx * r, y + dy * r, r, 0, Math.PI * 2);
      }
      g.stroke();
      g.beginPath();
      const mx = x + s / 2;
      const my = y + s / 2;
      g.moveTo(mx, my - 6);
      g.lineTo(mx + 6, my);
      g.lineTo(mx, my + 6);
      g.lineTo(mx - 6, my);
      g.closePath();
      g.fill();
    }
}

/** Starlight: stars of every size scattered on the field, a few of them twinkling. */
function stars(g: G, f: Field) {
  const rnd = lcg(21);
  const star = (x: number, y: number, r: number) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.42 : r;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  };
  for (let i = 0; i < 170; i++) {
    const x = f.x + rnd() * f.w;
    const y = f.y + rnd() * f.h;
    const r = 2 + Math.pow(rnd(), 3) * 12;
    g.fillStyle = ink(0.35 + rnd() * 0.5);
    star(x, y, r);
  }
  g.strokeStyle = ink(0.75);
  g.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    const x = f.x + rnd() * f.w;
    const y = f.y + rnd() * f.h;
    g.beginPath();
    g.moveTo(x - 9, y);
    g.lineTo(x + 9, y);
    g.moveTo(x, y - 9);
    g.lineTo(x, y + 9);
    g.stroke();
  }
}

/** Casino Plain: the field colour with a double border and small corner flourishes. */
function plain(g: G, f: Field) {
  frameLine(g, f, 22, 3, ink(0.8));
  frameLine(g, f, 32, 1.4, ink(0.6));
  g.strokeStyle = ink(0.7);
  g.lineWidth = 2.4;
  for (const [x, y, sx, sy] of [
    [f.x + 32, f.y + 32, 1, 1],
    [f.x + f.w - 32, f.y + 32, -1, 1],
    [f.x + 32, f.y + f.h - 32, 1, -1],
    [f.x + f.w - 32, f.y + f.h - 32, -1, -1],
  ]) {
    g.save();
    g.translate(x, y);
    g.scale(sx, sy);
    g.beginPath();
    g.moveTo(8, 40);
    g.quadraticCurveTo(8, 8, 40, 8);
    g.moveTo(16, 30);
    g.quadraticCurveTo(18, 18, 30, 16);
    g.stroke();
    g.restore();
  }
}

/** The colour being drawn (some patterns paint panels in the field colour). */
let BACK_COLORS_CURRENT: [string, string] = BACK_COLORS.bordo;

const PATTERNS: Record<BackPattern, { draw: (g: G, f: Field) => void; margin: number; gold?: boolean }> = {
  lake: { draw: lake, margin: 22, gold: true },
  diamond: { draw: diamond, margin: 12 },
  fan: { draw: fan, margin: 22, gold: true },
  ornate: { draw: ornate, margin: 22, gold: true },
  checker: { draw: checker, margin: 18 },
  guilloche: { draw: guilloche, margin: 22, gold: true },
  deco: { draw: deco, margin: 22, gold: true },
  pinstripe: { draw: pinstripe, margin: 22, gold: true },
  honeycomb: { draw: honeycomb, margin: 22, gold: true },
  quatrefoil: { draw: quatrefoil, margin: 22, gold: true },
  stars: { draw: stars, margin: 22, gold: true },
  plain: { draw: plain, margin: 16 },
};

/** A card back: `pattern` in `color`, on the card's paper edge. */
export function renderBack(color: BackColor, pattern: BackPattern = 'lake'): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = BACK_W;
  cv.height = BACK_H;
  const g = cv.getContext('2d')!;
  const tones = BACK_COLORS[color] ?? BACK_COLORS.bordo;
  const p = PATTERNS[pattern] ?? PATTERNS.lake;
  BACK_COLORS_CURRENT = tones;
  paper(g);
  const m = p.margin;
  const f: Field = { x: m, y: m, w: BACK_W - 2 * m, h: BACK_H - 2 * m, r: RAD - m * 0.6 };
  roundRect(g, f.x, f.y, f.w, f.h, f.r);
  const grd = g.createRadialGradient(CX, CY, 40, CX, CY, 420);
  grd.addColorStop(0, tones[0]);
  grd.addColorStop(1, tones[1]);
  g.fillStyle = grd;
  g.fill();
  g.save();
  roundRect(g, f.x, f.y, f.w, f.h, f.r);
  g.clip();
  p.draw(g, f);
  g.restore();
  if (p.gold) frameLine(g, f, 12, 4);
  return cv;
}
