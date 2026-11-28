import gsap from 'gsap';

/** The height of a card in a pile. */
export const STEP = 0.0026;

export const all = (ps: unknown[]) => Promise.all(ps).then(() => undefined);
export const rnd = (a: number) => (Math.random() - 0.5) * a;

/**
 * Every tween of the opening show goes through here, so the show can run faster than the rest of
 * the game (and speed up on a tap) without touching the global timeline — changing the global time
 * scale mid-game left the next animation scheduled in the future.
 */
export const show = { rate: 1, live: new Set<gsap.core.Tween>() };

export const tw = (target: object, vars: gsap.TweenVars) => {
  const tween = gsap.to(target, vars);
  tween.timeScale(show.rate);
  show.live.add(tween);
  return tween.then(() => {
    show.live.delete(tween);
  });
};

export const wait = (s: number) => tw({ t: 0 }, { t: 1, duration: s, ease: 'none' });
