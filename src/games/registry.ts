import type { GameInfo } from './types';

/** The title screen, top to bottom. `tagline` is an i18n key. Art codes: "n7" (a Trump 21 card). */
export const GAMES: GameInfo[] = [
  { id: 'run', title: 'Trickster Run', titleKey: 'run.title', tagline: 'run.tag', felt: ['#6b1a3a', '#1a0610'], art: ['n7', 'n11', 'n3'], ready: true },
  { id: 'free', title: 'Trickster Blackjack', titleKey: 'free.title', tagline: 'free.tag', felt: ['#17703d', '#073a1c'], art: ['n10', 'n11'], ready: true },
  {
    id: 'museum',
    title: 'Museum',
    titleKey: 'mus.title',
    tagline: 'mus.tag',
    felt: ['#1d4f63', '#071a22'],
    art: [],
    ready: true,
    icon: '<svg viewBox="0 0 24 24"><path d="M12 2 2 7v2h20V7zM4 10.5h2.6v7.5H4zM8.5 10.5h2.6v7.5H8.5zM12.9 10.5h2.6v7.5h-2.6zM17.4 10.5H20v7.5h-2.6zM2.5 19.5h19V22h-19z"/></svg>',
  },
  {
    id: 'achievements',
    title: 'Achievements',
    titleKey: 'ach.title',
    tagline: 'ach.tag',
    felt: ['#6b5113', '#211804'],
    art: [],
    ready: true,
    icon: '<svg viewBox="0 0 24 24"><path d="M6 2.5h12v2.2h3.2c0 3.6-1.6 5.9-4.4 6.6a6.6 6.6 0 0 1-3.6 3.3v2.9h3.4v2.2H7.4v-2.2h3.4v-2.9a6.6 6.6 0 0 1-3.6-3.3C4.4 10.6 2.8 8.3 2.8 4.7H6zM6 6.6H4.9c.3 1.6 1 2.6 1.6 3A9 9 0 0 1 6 6.6zm12 0a9 9 0 0 1-.5 3c.6-.4 1.3-1.4 1.6-3z"/><path d="M5.5 20.6h13V22h-13z"/></svg>',
  },
];
