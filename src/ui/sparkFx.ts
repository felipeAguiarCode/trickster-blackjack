/**
 * Light over a screen: sparks, glints, embers and rings on a 2D canvas laid over it. They are
 * drawn additively, so they glow where they cross. Original, no assets: each colour's glow is
 * drawn once into a small sprite and reused.
 */
export type SparkKind = 'spark' | 'glint' | 'ember' | 'ring';

interface Particle {
  kind: SparkKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  age: number;
  size: number;
  color: string;
  /** The share of its speed a particle keeps after a second (0–1). */
  drag: number;
  gravity: number;
  spin: number;
  rot: number;
  /** A ring's line width. */
  width: number;
}

export interface BurstOpts {
  /** How many particles. */
  n?: number;
  /** Their starting speed (px a second, give or take). */
  speed?: number;
  size?: number;
  /** Seconds, give or take. */
  life?: number;
  /** px/s², down (negative: they rise, like embers). */
  gravity?: number;
  /** The angle they fly at (radians, 0 right, -π/2 up) and how wide around it (2π: every way). */
  angle?: number;
  spread?: number;
  kinds?: SparkKind[];
  drag?: number;
}

const MAX = 900;
const sprites = new Map<string, HTMLCanvasElement>();
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** A soft round glow in a colour, white at the heart. */
function glow(color: string) {
  let c = sprites.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.2, rgba(color, 0.95));
  r.addColorStop(0.5, rgba(color, 0.32));
  r.addColorStop(1, rgba(color, 0));
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  sprites.set(color, c);
  return c;
}

export class SparkFx {
  readonly canvas = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  private ps: Particle[] = [];
  private raf = 0;
  private last = 0;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private ambient = { rate: 0, colors: ['#ffe39a'], acc: 0 };
  private ro: ResizeObserver;

  constructor(private host: HTMLElement) {
    this.canvas.className = 'spark-fx';
    host.appendChild(this.canvas);
    this.g = this.canvas.getContext('2d')!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.raf = requestAnimationFrame(this.tick);
  }

  private resize() {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = this.host.clientWidth;
    this.h = this.host.clientHeight;
    this.canvas.width = Math.max(1, Math.round(this.w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * this.dpr));
  }

  /** A point of an element in this layer's pixels: its centre, or (fx, fy) across it. */
  at(el: Element, fx = 0.5, fy = 0.5) {
    const a = el.getBoundingClientRect();
    const b = this.host.getBoundingClientRect();
    const k = b.width / (this.host.clientWidth || 1);
    return { x: (a.left - b.left + a.width * fx) / k, y: (a.top - b.top + a.height * fy) / k };
  }

  private add(p: Particle) {
    if (this.ps.length >= MAX) this.ps.shift();
    this.ps.push(p);
  }

  /** A burst of particles from a point. */
  burst(x: number, y: number, color: string | string[], o: BurstOpts = {}) {
    const colors = Array.isArray(color) ? color : [color];
    const kinds = o.kinds ?? ['spark', 'spark', 'glint', 'ember'];
    const n = o.n ?? 30;
    for (let i = 0; i < n; i++) {
      const kind = kinds[(Math.random() * kinds.length) | 0];
      const a = (o.angle ?? 0) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
      const sp = (o.speed ?? 320) * (0.3 + Math.random() * 0.8);
      this.add({
        kind,
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: (o.life ?? 0.9) * (0.6 + Math.random() * 0.6),
        age: 0,
        size: (o.size ?? 3) * (0.6 + Math.random() * 0.8) * (kind === 'glint' ? 1.8 : 1),
        color: colors[(Math.random() * colors.length) | 0],
        drag: o.drag ?? 0.12,
        gravity: o.gravity ?? 220,
        spin: (Math.random() - 0.5) * 6,
        rot: Math.random() * Math.PI,
        width: 0,
      });
    }
  }

  /** A ring of light widening from a point. */
  ring(x: number, y: number, color: string, radius = 120, life = 0.6, width = 4) {
    this.add({ kind: 'ring', x, y, vx: 0, vy: 0, life, age: 0, size: radius, color, drag: 1, gravity: 0, spin: 0, rot: 0, width });
  }

  /** Glints drifting up over the whole layer, `rate` a second (0: none). */
  setAmbient(rate: number, colors: string[] = ['#ffe39a']) {
    this.ambient.rate = rate;
    this.ambient.colors = colors;
  }

  /** Something was drawn on the last frame (the canvas needs clearing). */
  private dirty = false;

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016);
    this.last = now;
    const am = this.ambient;
    if (am.rate > 0 && this.w > 0) {
      am.acc += am.rate * dt;
      while (am.acc >= 1) {
        am.acc--;
        this.add({
          kind: 'glint',
          x: Math.random() * this.w,
          y: this.h * (0.15 + Math.random() * 0.8),
          vx: (Math.random() - 0.5) * 14,
          vy: -18 - Math.random() * 34,
          life: 1.6 + Math.random() * 1.6,
          age: 0,
          size: 1.1 + Math.random() * 1.9,
          color: am.colors[(Math.random() * am.colors.length) | 0],
          drag: 0.9,
          gravity: -6,
          spin: (Math.random() - 0.5) * 2,
          rot: Math.random() * Math.PI,
          width: 0,
        });
      }
    }
    // nothing to draw and nothing left on the canvas: leave it alone (no upload every frame)
    if (!this.ps.length && !this.dirty) return;
    const g = this.g;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    this.dirty = this.ps.length > 0;
    if (!this.ps.length) return;
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    const keep: Particle[] = [];
    for (const p of this.ps) {
      p.age += dt;
      if (p.age >= p.life) continue;
      keep.push(p);
      const k = Math.pow(p.drag, dt);
      p.vx *= k;
      p.vy = p.vy * k + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      const f = 1 - p.age / p.life;
      if (p.kind === 'spark') {
        // a streak along its flight, a hot head at the front
        g.globalAlpha = f;
        g.strokeStyle = p.color;
        g.lineWidth = p.size * (0.35 + 0.65 * f);
        g.beginPath();
        g.moveTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        g.lineTo(p.x, p.y);
        g.stroke();
        const s = p.size * 2.6;
        g.drawImage(glow(p.color), p.x - s, p.y - s, s * 2, s * 2);
      } else if (p.kind === 'ember') {
        g.globalAlpha = f;
        const s = p.size * 4.4 * (0.5 + 0.5 * f);
        g.drawImage(glow(p.color), p.x - s / 2, p.y - s / 2, s, s);
      } else if (p.kind === 'glint') {
        // a four-pointed twinkle that swells and fades
        const a = Math.sin(Math.PI * (p.age / p.life));
        g.globalAlpha = a;
        const s = p.size * (0.6 + 0.4 * a);
        g.drawImage(glow(p.color), p.x - s * 2, p.y - s * 2, s * 4, s * 4);
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.fillStyle = '#ffffff';
        g.fillRect(-s * 2.4, -0.5, s * 4.8, 1);
        g.fillRect(-0.5, -s * 2.4, 1, s * 4.8);
        g.restore();
      } else {
        const r = p.size * (1 - Math.pow(1 - p.age / p.life, 3));
        g.globalAlpha = f;
        g.strokeStyle = p.color;
        g.lineWidth = Math.max(0.5, p.width * f);
        g.beginPath();
        g.arc(p.x, p.y, r, 0, Math.PI * 2);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    this.ps = keep;
  };

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.canvas.remove();
    this.ps = [];
  }
}
