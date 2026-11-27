import type { GameInfo } from './types';

/** Lobby order. `tagline` is an i18n key. Art codes: "As", "jk" (joker), "n7" (Trump 21 card). */
export const GAMES: GameInfo[] = [
  { id: 'trump21', title: 'Trump 21', tagline: 'game.trump21.tag', felt: ['#4a3d5c', '#120e18'], art: ['n10', 'n11'], ready: true },
];
