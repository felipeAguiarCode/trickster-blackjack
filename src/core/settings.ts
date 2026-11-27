import type { Lang } from './i18n';

const KEY = 'tbj.settings.v1';

export type Speed = 'normal' | 'fast' | 'instant';
export type Quality = 'high' | 'low';
/** The card back's colour (table/cardBacks.ts draws them). */
export const BACK_COLOR_IDS = ['vermelho', 'azul', 'bordo', 'marinho', 'esmeralda', 'petroleo', 'roxo', 'rosa', 'cobre', 'dourado', 'grafite', 'preto'] as const;
export type BackColor = (typeof BACK_COLOR_IDS)[number];
/** The card back's pattern. */
export const BACK_PATTERN_IDS = ['lake', 'diamond', 'fan', 'ornate', 'checker', 'guilloche', 'deco', 'pinstripe', 'honeycomb', 'quatrefoil', 'stars', 'plain'] as const;
export type BackPattern = (typeof BACK_PATTERN_IDS)[number];

export interface Settings {
  volume: number;
  muted: boolean;
  speed: Speed;
  quality: Quality;
  back: BackColor;
  backPattern: BackPattern;
  lang: Lang;
}

const DEFAULTS: Settings = { volume: 0.8, muted: false, speed: 'normal', quality: 'high', back: 'bordo', backPattern: 'lake', lang: 'en' };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      // older saves carried a hints switch; the game no longer has hints
      const { hints: _gone, ...saved } = JSON.parse(raw);
      const s: Settings = { ...DEFAULTS, ...saved };
      if (!BACK_COLOR_IDS.includes(s.back)) s.back = DEFAULTS.back;
      if (!BACK_PATTERN_IDS.includes(s.backPattern)) s.backPattern = DEFAULTS.backPattern;
      return s;
    }
  } catch {
    /* ignore */
  }
  return { ...DEFAULTS };
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export const SPEED_SCALE: Record<Speed, number> = { normal: 1, fast: 1.8, instant: 5 };
