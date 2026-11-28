import { addStrings, t } from '../../core/i18n';
import { RARITY_SHARE, type Category, type Rarity } from './rules';

/**
 * How a Trick Card shows its rarity and its category:
 * - the rarity is the card's colour (border, glow, icon tint; hud.css `[data-rarity]`);
 * - the category is a small badge in the card's corner (`.tr-cat`), its symbol in the category's
 *   colour, and the codex groups the cards by category.
 * The symbols are original drawings on a 24×24 grid, one family: fine lines in `currentColor`
 * (`.cat-ic`, the line weight set where they stand by `--cat-sw`) and one small filled diamond,
 * the house's mark, in each.
 */

addStrings(
  {
    'rar.common': 'Common',
    'rar.uncommon': 'Uncommon',
    'rar.rare': 'Rare',
    'rar.epic': 'Epic',
    'rar.legendary': 'Legendary',
    'rar.common.d': 'Small advantages and hand fixes.',
    'rar.uncommon.d': 'Card manipulation and tactical edges.',
    'rar.rare.d': 'Direct interference and control of the round.',
    'rar.epic.d': "Big changes to the round's conditions.",
    'rar.legendary.d': 'Extraordinary effects that can turn the outcome.',
    'cat.attack': 'Attack',
    'cat.defense': 'Defense',
    'cat.manipulation': 'Manipulation',
    'cat.betting': 'Betting',
    'cat.intelligence': 'Intelligence',
    'cat.ruleBreaker': 'Rule Breaker',
    'cat.utility': 'Utility',
    'cat.recovery': 'Recovery',
    'cat.attack.d': 'Hurt the opponent directly.',
    'cat.defense.d': 'Protect your hand and cancel attacks.',
    'cat.manipulation.d': 'Change cards and hand values.',
    'cat.betting.d': 'Change bets and rewards.',
    'cat.intelligence.d': 'Reveal hidden information.',
    'cat.ruleBreaker.d': 'Change the table rules.',
    'cat.utility.d': 'Manage and replace Trick Cards.',
    'cat.recovery.d': 'Rescue a hand in trouble.',
    'rar.share': '{n}% of the cards dealt',
  },
  {
    'rar.common': 'Comum',
    'rar.uncommon': 'Incomum',
    'rar.rare': 'Rara',
    'rar.epic': 'Épica',
    'rar.legendary': 'Lendária',
    'rar.common.d': 'Pequenas vantagens e correções de mão.',
    'rar.uncommon.d': 'Manipulação de cartas e vantagens táticas.',
    'rar.rare.d': 'Interferência direta e controle da partida.',
    'rar.epic.d': 'Alterações significativas nas condições da rodada.',
    'rar.legendary.d': 'Efeitos extraordinários capazes de mudar o desfecho.',
    'cat.attack': 'Ataque',
    'cat.defense': 'Defesa',
    'cat.manipulation': 'Manipulação',
    'cat.betting': 'Apostas',
    'cat.intelligence': 'Inteligência',
    'cat.ruleBreaker': 'Quebra-Regras',
    'cat.utility': 'Utilidade',
    'cat.recovery': 'Recuperação',
    'cat.attack.d': 'Prejudicam diretamente o adversário.',
    'cat.defense.d': 'Protegem a mão e anulam ataques.',
    'cat.manipulation.d': 'Alteram cartas e valores das mãos.',
    'cat.betting.d': 'Modificam apostas e recompensas.',
    'cat.intelligence.d': 'Revelam informações ocultas.',
    'cat.ruleBreaker.d': 'Modificam as regras da mesa.',
    'cat.utility.d': 'Gerenciam e substituem Trick Cards.',
    'cat.recovery.d': 'Recuperam mãos comprometidas.',
    'rar.share': '{n}% das cartas',
  },
);

/** A symbol: its lines (`d`, and any other shapes in `shapes`) and its filled accents (`fill`). */
export const catSvg = (d: string, fill = '', shapes = '') =>
  `<svg class="cat-ic" viewBox="0 0 24 24" aria-hidden="true">${shapes}${d ? `<path d="${d}"/>` : ''}${fill ? `<path class="f" d="${fill}"/>` : ''}</svg>`;

export const CAT_ICON: Record<Category, string> = {
  // a sword, point up: a swept guard, a diamond for a pommel
  attack: catSvg('M12 2 14.1 5.4V15.4H9.9V5.4ZM5.6 17.7Q7.7 15.4 12 15.4T18.4 17.7M12 15.4V19.6', 'M12 19.5 13.25 21.1 12 22.7 10.75 21.1Z'),
  // a shield with a diamond at its heart
  defense: catSvg('M12 2.4 19.6 5.1V11.3C19.6 15.8 16.5 19.6 12 21.6 7.5 19.6 4.4 15.8 4.4 11.3V5.1Z', 'M12 8.3 14.4 11.6 12 14.9 9.6 11.6Z'),
  // the trickster's wand and its sparkle
  manipulation: catSvg(
    'M4.94 20.94 15.34 10.54 13.86 9.06 3.46 19.46ZM12.85 13.04 11.36 11.55',
    'M18.2 1.7Q18.71 5.09 22.1 5.6 18.71 6.11 18.2 9.5 17.69 6.11 14.3 5.6 17.69 5.09 18.2 1.7ZM21.2 10.7 22.15 12 21.2 13.3 20.25 12ZM11.6 2.7 12.4 3.8 11.6 4.9 10.8 3.8Z',
  ),
  // a casino chip: its rim, its inlays, a diamond in the middle
  betting: catSvg(
    '',
    'M19.97 13.91A8.2 8.2 0 0 1 18.99 16.28L17.63 15.45A6.6 6.6 0 0 0 18.42 13.54ZM16.28 18.99A8.2 8.2 0 0 1 13.91 19.97L13.54 18.42A6.6 6.6 0 0 0 15.45 17.63ZM10.09 19.97A8.2 8.2 0 0 1 7.72 18.99L8.55 17.63A6.6 6.6 0 0 0 10.46 18.42ZM5.01 16.28A8.2 8.2 0 0 1 4.03 13.91L5.58 13.54A6.6 6.6 0 0 0 6.37 15.45ZM4.03 10.09A8.2 8.2 0 0 1 5.01 7.72L6.37 8.55A6.6 6.6 0 0 0 5.58 10.46ZM7.72 5.01A8.2 8.2 0 0 1 10.09 4.03L10.46 5.58A6.6 6.6 0 0 0 8.55 6.37ZM13.91 4.03A8.2 8.2 0 0 1 16.28 5.01L15.45 6.37A6.6 6.6 0 0 0 13.54 5.58ZM18.99 7.72A8.2 8.2 0 0 1 19.97 10.09L18.42 10.46A6.6 6.6 0 0 0 17.63 8.55ZM12 9.5 13.8 12 12 14.5 10.2 12Z',
    '<circle cx="12" cy="12" r="9.4"/><circle cx="12" cy="12" r="5.4"/>',
  ),
  // an eye under three rays, a diamond for its pupil
  intelligence: catSvg(
    'M2.4 13.6C5.4 9.1 8.5 7.1 12 7.1S18.6 9.1 21.6 13.6C18.6 18.1 15.5 20.1 12 20.1S5.4 18.1 2.4 13.6ZM12 2.3V4.9M6.3 3.7 7.6 5.9M17.7 3.7 16.4 5.9',
    'M12 11.8 13.3 13.6 12 15.4 10.7 13.6Z',
    '<circle cx="12" cy="13.6" r="3.5"/>',
  ),
  // the house's diamond, cracked in two
  ruleBreaker: catSvg('', '', '<path stroke-linejoin="miter" d="M11.1 2 9.8 7.2 12.2 10.6 10 14.6 11.8 18.2 11.1 22 2.5 12ZM12.9 2 11.6 7.2 14 10.6 11.8 14.6 13.6 18.2 12.9 22 21.5 12Z"/>'),
  // two cards fanned, a diamond on the front one
  utility: catSvg(
    'M9.9 3.76 5.43 5.04Q4.18 5.4 4.54 6.65L8.1 19.05Q8.45 20.3 9.7 19.94L9.9 19.89M11.3 5.2Q11.3 3.7 12.8 3.7H18.3Q19.8 3.7 19.8 5.2V17.7Q19.8 19.2 18.3 19.2H12.8Q11.3 19.2 11.3 17.7Z',
    'M15.55 8.95 17.25 11.45 15.55 13.95 13.85 11.45Z',
  ),
  // a circle turning back on itself, a diamond inside
  recovery: catSvg('M3.8 12.89A8.2 8.2 0 1 0 10.86 4.48M13.25 6.35 10.36 4.55 12.64 2.02', 'M12 9.8 14 12.6 12 15.4 10 12.6Z'),
};

/** The Royal Table's pack has a crown for a symbol, drawn like the categories' (a diamond on each point and on its band). */
export const CROWN_ICON = catSvg(
  'M4.4 8.6 8.3 12.4 12 6 15.7 12.4 19.6 8.6 18 17.6H6ZM6 20.4H18',
  'M4.4 5.4 5.3 6.6 4.4 7.8 3.5 6.6ZM12 2.6 12.9 3.8 12 5 11.1 3.8ZM19.6 5.4 20.5 6.6 19.6 7.8 18.7 6.6ZM12 12.4 13.4 14.4 12 16.4 10.6 14.4Z',
);

/** The corner badge and the readable name of a category. */
export const catInfo = (c: Category) => ({ id: c, icon: CAT_ICON[c], name: t(`cat.${c}`) });

/** "45%" for a rarity. */
export const rarityShare = (r: Rarity) => `${Math.round(RARITY_SHARE[r] * 100)}%`;
