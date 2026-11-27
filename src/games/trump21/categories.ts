import { addStrings, t } from '../../core/i18n';
import { RARITY_SHARE, type Category, type Rarity } from './rules';

/**
 * How a Trick Card shows its rarity and its category:
 * - the rarity is the card's colour (border, glow, icon tint; hud.css `[data-rarity]`);
 * - the category is a small badge in the card's corner (`.tr-cat`), a line icon in the category's
 *   colour, and the codex groups the cards by category.
 * The icons are original line drawings on a 24×24 grid, stroked in `currentColor`.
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

const line = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

export const CAT_ICON: Record<Category, string> = {
  // two crossed swords
  attack: line('M3.5 3.5l11 11M12 17l5-5M15.5 15.5 20.5 20.5M20.5 3.5l-11 11M7 12l5 5M8.5 15.5l-5 5'),
  // a shield
  defense: line('M12 2.5l7.5 3v6c0 4.7-3.2 8.4-7.5 10-4.3-1.6-7.5-5.3-7.5-10v-6z'),
  // three sliders
  manipulation: line('M4 6h16M4 12h16M4 18h16M15 3.5v5M8.5 9.5v5M13 15.5v5'),
  // two coins
  betting:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="5.8"/><path d="M14.4 10.6a5.8 5.8 0 1 1-4 4.1M8.2 7.2 9.3 6.5V11.5"/></svg>',
  // an open eye
  intelligence: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3.1"/></svg>',
  // the scales
  ruleBreaker: line('M12 3v17M7.5 20.5h9M4.5 6.5h15M4.5 6.5 2 13a2.6 2.6 0 0 0 5 0zM19.5 6.5 17 13a2.6 2.6 0 0 0 5 0z'),
  // a stack of layers
  utility: line('M12 3.5 3 8l9 4.5L21 8zM3 12.2l9 4.5 9-4.5M3 16.4l9 4.5 9-4.5'),
  // an arrow turning back
  recovery: line('M9 14.5 4 9.5l5-5M4 9.5h10.5a5.5 5.5 0 0 1 0 11H11'),
};

/** The corner badge and the readable name of a category. */
export const catInfo = (c: Category) => ({ id: c, icon: CAT_ICON[c], name: t(`cat.${c}`) });

/** "45%" for a rarity. */
export const rarityShare = (r: Rarity) => `${Math.round(RARITY_SHARE[r] * 100)}%`;
