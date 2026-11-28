import * as THREE from 'three';
import gsap from 'gsap';
import { addStrings, t } from '../../core/i18n';
import './trickText3';
import { collectCards, dealCard, flipCard, slideCard, wait } from '../../table/anim';
import { CARD_H, REST_Y, type Card3D } from '../../table/cardMesh';
import { FONT, GOLD, INK_SOFT, tablePrint } from '../../table/prints';
import type { Pin } from '../../ui/hud';
import { highlightCards, type SpotDef } from '../kit';
import { TableGame } from '../tableGame';
import type { FeltKey } from '../../table/table';
import type { GameCtx } from '../types';
import { cardValue, CATEGORIES, categoryOf, Duel, RARITIES, rarityOf, TRUMPS, type DuelEvent, type Side, type TrumpId } from './rules';
import { CAT_ICON, catInfo, rarityShare } from './categories';
import { trumpFace } from './cardArt';
import { progress } from './progress';
import { spinSlotMachine } from './slotMachine';
import { cardDataURL } from '../../table/cardFaces';
import { bindTrump, centreIn, clearTrumpGets, flyBonusTrump, presentTrump, trumpInner, type TrumpCardInfo } from './trumpUi';

addStrings(
  {
    't21.bet': 'BET',
    't21.stakes': 'STAKES UP',
    't21.print1': 'TRICKSTER 21',
    't21.print2': 'Eleven cards · closest to the target wins',
    't21.target': 'TARGET',
    't21.needBet': 'Place a BET',
    't21.dealerTrump': 'Dealer plays {name}',
    't21.gain': 'New Trick Card: {name}',
    't21.dealerStands': 'Dealer stands',
    't21.dealerHits': 'Dealer draws',
    't21.noFunds': 'Not enough chips for Stakes Up',
    't21.bothBust': 'BOTH BUST',
    't21.dealerCards': 'TRICKS',
    'tr.glimpse': 'Glimpse',
    'tr.glimpse.d': "Reveal the dealer's hidden card",
    'tr.precision': 'Precision',
    'tr.precision.d': 'Draw the best card left in the deck',
    'tr.call3': 'Call 3',
    'tr.call3.d': 'Draw the 3, if it is still in the deck',
    'tr.call5': 'Call 5',
    'tr.call5.d': 'Draw the 5, if it is still in the deck',
    'tr.call7': 'Call 7',
    'tr.call7.d': 'Draw the 7, if it is still in the deck',
    'tr.line17': 'Line 17',
    'tr.line17.d': 'The target becomes 17 this round',
    'tr.line18': 'Line 18',
    'tr.line18.d': 'The target becomes 18 this round',
    'tr.line19': 'Line 19',
    'tr.line19.d': 'The target becomes 19 this round',
    'tr.line20': 'Line 20',
    'tr.line20.d': 'The target becomes 20 this round',
    'tr.line22': 'Line 22',
    'tr.line22.d': 'The target becomes 22 this round',
    'tr.line23': 'Line 23',
    'tr.line23.d': 'The target becomes 23 this round',
    'tr.line29': 'Line 29',
    'tr.line29.d': 'The target becomes 29 this round',
    'tr.line24': 'Line 24',
    'tr.line24.d': 'The target becomes 24 this round',
    'tr.recall': 'Recall',
    'tr.recall.d': 'Return your last card to the deck',
    'tr.switch': 'Switch',
    'tr.switch.d': "Swap your last card with the dealer's last card",
    'tr.burn': 'Burn',
    'tr.burn.d': "Send the dealer's last card back to the deck",
    'tr.guard': 'Guard',
    'tr.guard.d': 'If you lose this round, half your bet comes back',
    'tr.stakes': 'Stakes Up',
    'tr.stakes.d': 'Double your bet for this round',
    'tr.feather': 'Feather',
    'tr.feather.d': 'Draw the lowest card left in the deck',
    'tr.call2': 'Call 2',
    'tr.call2.d': 'Draw the 2, if it is still in the deck',
    'tr.call4': 'Call 4',
    'tr.call4.d': 'Draw the 4, if it is still in the deck',
    'tr.call6': 'Call 6',
    'tr.call6.d': 'Draw the 6, if it is still in the deck',
    'tr.twin': 'Twin Draw',
    'tr.twin.d': 'Draw two cards at once',
    'tr.redraw': 'Redraw',
    'tr.redraw.d': 'Draw a new card, then return your previous last card',
    'tr.foresight': 'Foresight',
    'tr.foresight.d': 'See the next card of the deck',
    'tr.reshuffle': 'Reshuffle',
    'tr.reshuffle.d': 'Shuffle the cards left in the deck',
    'tr.line27': 'Line 27',
    'tr.line27.d': 'The target becomes 27 this round',
    'tr.reset21': 'Reset 21',
    'tr.reset21.d': 'The target goes back to 21',
    'tr.force': 'Forced Hit',
    'tr.force.d': 'Your opponent must draw a card',
    'tr.freeze': 'Freeze',
    'tr.freeze.d': 'Your opponent must stand on the next turn',
    'tr.shatter': 'Disarm',
    'tr.shatter.d': "Discard a random Trick Card from your opponent's hand",
    'tr.pickpocket': 'Pickpocket',
    'tr.pickpocket.d': "Steal a random Trick Card from your opponent's hand",
    'tr.blindfold': 'Blindfold',
    'tr.blindfold.d': "The dealer can't play Trick Cards this round",
    'tr.fortress': 'Fortress',
    'tr.fortress.d': 'If you lose this round, your whole bet comes back',
    'tr.bounty': 'Bounty',
    'tr.bounty.d': 'A win this round pays 2 to 1',
    'tr.call1': 'Call 1',
    'tr.call1.d': 'Draw the 1, if it is still in the deck',
    'tr.call8': 'Call 8',
    'tr.call8.d': 'Draw the 8, if it is still in the deck',
    'tr.lighten': 'Lighten',
    'tr.lighten.d': 'Return your highest card to the deck',
    'tr.heist': 'Heist',
    'tr.heist.d': "Take your opponent's last card into your hand",
    'tr.gift': 'Gift',
    'tr.gift.d': 'Give your last card to the dealer',
    'tr.overload': 'Overload',
    'tr.overload.d': 'The dealer takes the top two cards of the deck',
    'tr.rewind': 'Rewind',
    'tr.rewind.d': 'You and the dealer each return your last card to the deck',
    'tr.barrier': 'Barrier',
    'tr.barrier.d': "Blocks your opponent's next attack Trick Card this round",
    'tr.bullseye': 'Bullseye',
    'tr.bullseye.d': 'Win right on the target this round and it pays 3 to 1',
    'tr.reinforce': 'Reinforce',
    'tr.reinforce.d': 'Draw two new Trick Cards',
    'tr.restock': 'Restock',
    'tr.restock.d': 'Draw a new Trick Card',
    'tr.count': 'Count',
    'tr.count.d': 'See how many of the cards you can\'t see would keep you at or under the target',
    'tr.raise': 'Raise the Bar',
    'tr.raise.d': 'The target goes up by 1',
    'tr.lower': 'Lower the Bar',
    'tr.lower.d': 'The target goes down by 1',
    'tr.scout': 'Scout',
    'tr.scout.d': 'See the next three cards of the deck',
    'tr.trade': 'Trade',
    'tr.trade.d': 'Swap a random Trick Card of yours for a random one of the dealer\'s',
    'tr.lock': 'Lock',
    'tr.lock.d': 'Your Trick Cards can\'t be discarded or stolen this round',
    'tr.bustBounty': 'Bust Bounty',
    'tr.bustBounty.d': 'If the dealer goes over the target, your win pays one more',
    'tr.undo': 'Undo',
    'tr.undo.d': 'Return your last two cards to the deck',
    'tr.mirror': 'Mirror',
    'tr.mirror.d': 'Turns the dealer\'s next attack back on the dealer',
    'tr.jinx': 'Jinx',
    'tr.jinx.d': 'The dealer\'s next card is the highest one left in the deck',
    'tr.copycat': 'Copycat',
    'tr.copycat.d': 'Copy a random Trick Card from the dealer\'s hand',
    'tr.mulligan': 'Mulligan',
    'tr.mulligan.d': 'Your hand goes back to the deck and you are dealt two new cards',
    'tr.wildTarget': 'Wild Target',
    'tr.wildTarget.d': 'The target becomes a random number from 17 to 25',
    'tr.purge': 'Purge',
    'tr.purge.d': 'The dealer discards all its Trick Cards',
    'tr.windfall': 'Windfall',
    'tr.windfall.d': 'Draw three new Trick Cards',
    'tr.suddenDeath': 'Sudden Death',
    'tr.suddenDeath.d': 'The round ends now: no more cards for anyone',
    'tr.jackpot': 'Jackpot',
    'tr.jackpot.d': 'A win this round pays 5 to 1',
    'tr.immunity': 'Immunity',
    'tr.immunity.d': 'The dealer\'s attacks do nothing to you this round',
    't21.count': '{safe} of the {of} cards you can\'t see keep you in',
    't21.scout': 'Next cards: {list}',
    't21.trade': 'You gave {gave} and got {got}',
    't21.reflect': 'Mirror! {name} turns back on the dealer',
    't21.purge': 'The dealer lost {n} Trick Cards',
    't21.sudden': 'Sudden Death: the round ends now',
    't21.slotsYou': 'YOU',
    't21.slotsRival': 'RIVAL',
    'tr.slotMachine': 'Slot Machine',
    'tr.slotMachine.d': 'Both hands go back and the reels spin new ones of the same size, for you and the dealer',
    't21.immune': 'Immunity! {name} does nothing',
    't21.locked': 'Lock! Your Trick Cards are safe from {name}',
    'tr.safeExit': 'Safe Exit',
    'tr.safeExit.d': 'Leave the round now and lose only half your bet',
    'tr.swapLow': 'Low Swap',
    'tr.swapLow.d': "Swap your lowest card for the dealer's lowest card",
    'tr.swapHigh': 'High Swap',
    'tr.swapHigh.d': "Swap your highest card for the dealer's highest card",
    'tr.swapHands': 'Hand Swap',
    'tr.swapHands.d': "Swap your whole hand for the dealer's hand",
    'tr.redeal': 'Redeal',
    'tr.redeal.d': 'Both hands go back into the deck and each of you is dealt as many cards again, one at a time, taking turns (you first)',
    't21.overflow': 'Hand full: {name} was discarded',
    't21.redealt': 'Both hands dealt again',
    't21.bonusToast': '{name}: bonus Trick Card! HIT again for your card',
    't21.dealerBonus': "A Trick Card came out with the dealer's card",
    't21.blocked': 'Barrier! {name} was blocked',
    't21.rarities': 'Rarities',
    't21.codex': 'All Trick Cards',
    't21.exit': 'Safe Exit: half your bet comes back',
    't21.exitBanner': 'SAFE EXIT',
    't21.dealerOnly': 'dealer can use it too',
    't21.next': 'Next card: {n}',
    't21.shuffled': 'The deck was reshuffled',
    't21.frozenYou': 'Frozen! You must stand this turn',
    't21.frozenDealer': 'The dealer is frozen',
    't21.lostTrump': 'The dealer discarded your {name}',
    't21.stole': 'You stole {name}',
    't21.shattered': "Discarded the dealer's {name}",
    't21.rules': `
      <p>An original duel version of blackjack. The deck has only <b>eleven cards, numbered 1 to 11</b> — one of each. You and the dealer each get two cards; the dealer's first card stays face down, and he can't see your first card either.</p>
      <h4>Turns</h4>
      <p>Take turns to <b>hit</b> or <b>stand</b>. The round ends when you stand and the dealer stands right after. Going over the target is a bust, but the round goes on — a Trick Card may still save you.</p>
      <h4>Winning</h4>
      <p>Closest to the <b>target</b> (21 unless a Trick Card changes it) without going over wins 1:1. If both bust, the lower total wins. <b>A tie is a push:</b> nobody wins and every bet comes back. <b>Safe Exit</b> ends the round at once and half your bet comes back.</p>
      <h4>Trick Cards</h4>
      <p>Each round you and the dealer get a new Trick Card, and a hit may turn up a bonus one (up to <b>five</b> in hand, kept between rounds; one that comes with your hand full is discarded at once, until you play one). In a run, the ones you don't play go on with you to the next table. Every Trick Card you get shines in the middle of the screen with what it does under it: tap the screen to put it in your hand. Tap a Trick Card in your hand to play it any time on your turn; <b>press and hold it to read what it does</b> without playing it. There are {n} of them. Each has a <b>rarity</b>, its colour, which sets how often it is dealt, and a <b>category</b>, the badge in its corner, which tells what it is for.</p>
      <p><b>Bonus Trick Cards:</b> about one hit in five turns up a Trick Card instead of your card. It shows in the middle of the screen like any new one, the turn stays yours, and your next hit is a sure card, so the bonus never costs you your draw. The dealer's cards can bring a Trick Card along too.</p>
      <p>The dealer plays Trick Cards too! A <b>Barrier</b> blocks the next attack Trick Card played against its owner.</p>
      <p>Target cards set the line to 17, 18, 19, 20, 21, 22, 23, 24, 27 or 29.</p>`,
  },
  {
    't21.stakes': 'DOBRO',
    't21.print2': 'Onze cartas · vence quem chegar mais perto do alvo',
    't21.target': 'ALVO',
    't21.needBet': 'Faça uma APOSTA',
    't21.dealerTrump': 'Dealer usa {name}',
    't21.gain': 'Nova Trick Card: {name}',
    't21.dealerStands': 'Dealer para',
    't21.dealerHits': 'Dealer compra',
    't21.noFunds': 'Fichas insuficientes para o Dobro',
    't21.bothBust': 'OS DOIS ESTOURARAM',
    't21.dealerCards': 'TRICKS',
    'tr.glimpse': 'Espiar',
    'tr.glimpse.d': 'Revela a carta escondida do dealer',
    'tr.precision': 'Precisão',
    'tr.precision.d': 'Compra a melhor carta que restou no baralho',
    'tr.call3': 'Chamar 3',
    'tr.call3.d': 'Compra o 3, se ainda estiver no baralho',
    'tr.call5': 'Chamar 5',
    'tr.call5.d': 'Compra o 5, se ainda estiver no baralho',
    'tr.call7': 'Chamar 7',
    'tr.call7.d': 'Compra o 7, se ainda estiver no baralho',
    'tr.line17': 'Linha 17',
    'tr.line17.d': 'O alvo vira 17 nesta rodada',
    'tr.line18': 'Linha 18',
    'tr.line18.d': 'O alvo vira 18 nesta rodada',
    'tr.line19': 'Linha 19',
    'tr.line19.d': 'O alvo vira 19 nesta rodada',
    'tr.line20': 'Linha 20',
    'tr.line20.d': 'O alvo vira 20 nesta rodada',
    'tr.line22': 'Linha 22',
    'tr.line22.d': 'O alvo vira 22 nesta rodada',
    'tr.line23': 'Linha 23',
    'tr.line23.d': 'O alvo vira 23 nesta rodada',
    'tr.line29': 'Linha 29',
    'tr.line29.d': 'O alvo vira 29 nesta rodada',
    'tr.line24': 'Linha 24',
    'tr.line24.d': 'O alvo vira 24 nesta rodada',
    'tr.recall': 'Recolher',
    'tr.recall.d': 'Devolve sua última carta ao baralho',
    'tr.switch': 'Trocar',
    'tr.switch.d': 'Troca sua última carta com a última do dealer',
    'tr.burn': 'Queimar',
    'tr.burn.d': 'Devolve a última carta do dealer ao baralho',
    'tr.guard': 'Escudo',
    'tr.guard.d': 'Se perder a rodada, metade da aposta volta',
    'tr.stakes': 'Dobro',
    'tr.stakes.d': 'Dobra sua aposta nesta rodada',
    'tr.feather': 'Pluma',
    'tr.feather.d': 'Compra a menor carta que restou no baralho',
    'tr.call2': 'Chamar 2',
    'tr.call2.d': 'Compra o 2, se ainda estiver no baralho',
    'tr.call4': 'Chamar 4',
    'tr.call4.d': 'Compra o 4, se ainda estiver no baralho',
    'tr.call6': 'Chamar 6',
    'tr.call6.d': 'Compra o 6, se ainda estiver no baralho',
    'tr.twin': 'Compra Dupla',
    'tr.twin.d': 'Compra duas cartas de uma vez',
    'tr.redraw': 'Refazer',
    'tr.redraw.d': 'Compra uma carta nova e devolve a sua última carta anterior',
    'tr.foresight': 'Vidência',
    'tr.foresight.d': 'Mostra a próxima carta do baralho',
    'tr.reshuffle': 'Reembaralhar',
    'tr.reshuffle.d': 'Embaralha as cartas que restam no baralho',
    'tr.line27': 'Linha 27',
    'tr.line27.d': 'O alvo vira 27 nesta rodada',
    'tr.reset21': 'Volta 21',
    'tr.reset21.d': 'O alvo volta para 21',
    'tr.force': 'Compra Forçada',
    'tr.force.d': 'Obriga o adversário a comprar uma carta',
    'tr.freeze': 'Congelar',
    'tr.freeze.d': 'O oponente é obrigado a parar no próximo turno',
    'tr.shatter': 'Desarmar',
    'tr.shatter.d': 'Descarta uma Trick Card aleatória do adversário',
    'tr.pickpocket': 'Batedor',
    'tr.pickpocket.d': 'Rouba uma Trick Card aleatória do adversário',
    'tr.blindfold': 'Venda',
    'tr.blindfold.d': 'O dealer não pode usar Trick Cards nesta rodada',
    'tr.fortress': 'Fortaleza',
    'tr.fortress.d': 'Se perder a rodada, a aposta inteira volta',
    'tr.bounty': 'Recompensa',
    'tr.bounty.d': 'Uma vitória nesta rodada paga 2 para 1',
    'tr.call1': 'Chamar 1',
    'tr.call1.d': 'Compra o 1, se ainda estiver no baralho',
    'tr.call8': 'Chamar 8',
    'tr.call8.d': 'Compra o 8, se ainda estiver no baralho',
    'tr.lighten': 'Aliviar',
    'tr.lighten.d': 'Devolve sua carta mais alta ao baralho',
    'tr.heist': 'Furto',
    'tr.heist.d': 'Pega a última carta do oponente para a sua mão',
    'tr.gift': 'Presente',
    'tr.gift.d': 'Dá a sua última carta ao dealer',
    'tr.overload': 'Sobrecarga',
    'tr.overload.d': 'O dealer pega as duas cartas do topo do baralho',
    'tr.rewind': 'Rebobinar',
    'tr.rewind.d': 'Você e o dealer devolvem a última carta ao baralho',
    'tr.barrier': 'Barreira',
    'tr.barrier.d': 'Bloqueia a próxima Trick Card de ataque do oponente nesta rodada',
    'tr.bullseye': 'Na Mosca',
    'tr.bullseye.d': 'Vencer cravando o alvo nesta rodada paga 3 para 1',
    'tr.reinforce': 'Reforço',
    'tr.reinforce.d': 'Ganha duas Trick Cards novas',
    'tr.restock': 'Reabastecer',
    'tr.restock.d': 'Ganha uma Trick Card nova',
    'tr.count': 'Contagem',
    'tr.count.d': 'Mostra quantas das cartas que você não vê te manteriam dentro do alvo',
    'tr.raise': 'Subir a Linha',
    'tr.raise.d': 'O alvo sobe 1',
    'tr.lower': 'Baixar a Linha',
    'tr.lower.d': 'O alvo desce 1',
    'tr.scout': 'Reconhecimento',
    'tr.scout.d': 'Mostra as próximas três cartas do baralho',
    'tr.trade': 'Escambo',
    'tr.trade.d': 'Troca uma Trick Card sua, ao acaso, por uma do dealer',
    'tr.lock': 'Cadeado',
    'tr.lock.d': 'Suas Trick Cards não podem ser descartadas nem roubadas nesta rodada',
    'tr.bustBounty': 'Prêmio de Estouro',
    'tr.bustBounty.d': 'Se o dealer passar do alvo, sua vitória paga um a mais',
    'tr.undo': 'Desfazer',
    'tr.undo.d': 'Devolve suas duas últimas cartas ao baralho',
    'tr.mirror': 'Espelho',
    'tr.mirror.d': 'Devolve ao dealer o próximo ataque dele',
    'tr.jinx': 'Azar',
    'tr.jinx.d': 'A próxima carta do dealer é a mais alta que restou no baralho',
    'tr.copycat': 'Imitador',
    'tr.copycat.d': 'Copia uma Trick Card do dealer, ao acaso',
    'tr.mulligan': 'Mão Nova',
    'tr.mulligan.d': 'Sua mão volta ao baralho e você recebe duas cartas novas',
    'tr.wildTarget': 'Alvo Surpresa',
    'tr.wildTarget.d': 'O alvo vira um número ao acaso de 17 a 25',
    'tr.purge': 'Expurgo',
    'tr.purge.d': 'O dealer descarta todas as Trick Cards dele',
    'tr.windfall': 'Bonança',
    'tr.windfall.d': 'Ganha três Trick Cards novas',
    'tr.suddenDeath': 'Morte Súbita',
    'tr.suddenDeath.d': 'A rodada acaba agora: ninguém compra mais cartas',
    'tr.jackpot': 'Jackpot',
    'tr.jackpot.d': 'Uma vitória nesta rodada paga 5 para 1',
    'tr.immunity': 'Imunidade',
    'tr.immunity.d': 'Os ataques do dealer não fazem nada com você nesta rodada',
    't21.count': '{safe} das {of} cartas que você não vê te mantêm dentro',
    't21.scout': 'Próximas cartas: {list}',
    't21.trade': 'Você deu {gave} e levou {got}',
    't21.reflect': 'Espelho! {name} volta para o dealer',
    't21.purge': 'O dealer perdeu {n} Trick Cards',
    't21.sudden': 'Morte Súbita: a rodada acaba agora',
    't21.slotsYou': 'VOCÊ',
    't21.slotsRival': 'RIVAL',
    'tr.slotMachine': 'Slot Machine',
    'tr.slotMachine.d': 'As duas mãos voltam e os rolos sorteiam mãos novas do mesmo tamanho, para você e para o dealer',
    't21.immune': 'Imunidade! {name} não faz nada',
    't21.locked': 'Cadeado! Suas Trick Cards estão a salvo de {name}',
    'tr.safeExit': 'Saída Segura',
    'tr.safeExit.d': 'Encerra voluntariamente a participação, perdendo apenas 50% da aposta',
    'tr.swapLow': 'Troca Baixa',
    'tr.swapLow.d': 'Troca a sua carta mais baixa pela carta mais baixa do dealer',
    'tr.swapHigh': 'Troca Alta',
    'tr.swapHigh.d': 'Troca a sua carta mais alta pela carta mais alta do dealer',
    'tr.swapHands': 'Troca de Mãos',
    'tr.swapHands.d': 'Troca a sua mão inteira pela mão do dealer',
    'tr.redeal': 'Redistribuir',
    'tr.redeal.d': 'As cartas das duas mãos voltam ao baralho e cada um recebe de novo a mesma quantidade, uma de cada vez, alternando (você primeiro)',
    't21.overflow': 'Mão cheia: {name} foi descartada',
    't21.redealt': 'As duas mãos foram distribuídas de novo',
    't21.bonusToast': '{name}: Trick Card bônus! PEÇA de novo para receber sua carta',
    't21.dealerBonus': 'Saiu uma Trick Card com a carta do dealer',
    't21.blocked': 'Barreira! {name} foi bloqueada',
    't21.rarities': 'Raridades',
    't21.codex': 'Todas as Trick Cards',
    't21.exit': 'Saída Segura: metade da aposta volta',
    't21.exitBanner': 'SAÍDA SEGURA',
    't21.dealerOnly': 'o dealer também usa',
    't21.next': 'Próxima carta: {n}',
    't21.shuffled': 'O baralho foi reembaralhado',
    't21.frozenYou': 'Congelado! Você precisa parar neste turno',
    't21.frozenDealer': 'O dealer está congelado',
    't21.lostTrump': 'O dealer descartou sua {name}',
    't21.stole': 'Você roubou {name}',
    't21.shattered': 'Você descartou a {name} do dealer',
    't21.rules': `
      <p>Uma versão original de blackjack em duelo. O baralho tem só <b>onze cartas, numeradas de 1 a 11</b> — uma de cada. Você e o dealer recebem duas cartas; a primeira do dealer fica virada, e ele também não vê a sua primeira.</p>
      <h4>Turnos</h4>
      <p>Revezem entre <b>pedir</b> e <b>parar</b>. A rodada acaba quando você para e o dealer para logo depois. Passar do alvo é estourar, mas a rodada continua — uma Trick Card ainda pode te salvar.</p>
      <h4>Vitória</h4>
      <p>Quem chegar mais perto do <b>alvo</b> (21, a não ser que uma Trick Card mude) sem passar ganha 1:1. Se os dois estourarem, vence o total menor. <b>Empate devolve as apostas:</b> ninguém ganha e as fichas voltam para cada lado. A <b>Saída Segura</b> encerra a rodada na hora e metade da aposta volta.</p>
      <h4>Trick Cards</h4>
      <p>A cada rodada você e o dealer ganham uma Trick Card nova, e um pedido pode trazer uma bônus (até <b>cinco</b> na mão, guardadas entre rodadas; uma que chega com a sua mão cheia é descartada na hora, até você usar alguma). Na Jornada, as que você não usar vão com você para a próxima mesa. Toda Trick Card que você recebe brilha no meio da tela com o que ela faz embaixo: toque na tela para guardá-la na mão. Toque numa Trick Card da mão para usá-la no seu turno; <b>segure-a para ler o que ela faz</b> sem usá-la. São {n}. Cada uma tem uma <b>raridade</b>, a sua cor, que define com que frequência ela sai, e uma <b>categoria</b>, o selo no canto, que diz para que ela serve.</p>
      <p><b>Trick Cards bônus:</b> mais ou menos um pedido em cada cinco tira uma Trick Card no lugar da sua carta. Ela aparece no meio da tela como qualquer outra nova, o turno continua seu e o próximo pedido é carta garantida, então o bônus nunca custa o seu saque. As cartas do dealer também podem trazer uma Trick Card junto.</p>
      <p>O dealer também usa Trick Cards! A <b>Barreira</b> bloqueia a próxima Trick Card de ataque usada contra quem a jogou.</p>
      <p>As Trick Cards de alvo levam a linha para 17, 18, 19, 20, 21, 22, 23, 24, 27 ou 29.</p>`,
  },
);

const V = { dealer: 0.245, target: 0.372, player: 0.5 };

type TurnPick = 'hit' | 'stand' | { trump: TrumpId };

export class Trump21View extends TableGame {
  readonly id: string = 'trump21';
  readonly title: string = 'Trump 21';
  protected felt: FeltKey = 'trump21';
  protected duel = new Duel();
  /** Cards that stay face down until the end of the round (a run's boss conditions). */
  protected cover = { own: false, rival: false };
  /** Dark Draw (a run's boss): after the opening deal every card drawn comes face down, for both sides. */
  protected coverDraws = false;
  /** The round's opening deal is down (Dark Draw covers what is drawn after it). */
  private dealt = false;
  /** Hits and Trick Cards allowed a round (0: no limit; a run's boss condition). */
  protected moveLimit = 0;
  private movesLeft = 0;
  private movesPin: Pin | null = null;
  private c3 = new Map<number, Card3D>();
  private targetPin: Pin | null = null;
  private dealerPin: Pin | null = null;
  private nextPin: Pin | null = null;
  private bubbles: Record<Side, Pin | null> = { player: null, dealer: null };
  private rowEl: HTMLElement | null = null;
  private resolveTurn: ((p: TurnPick) => void) | null = null;
  private myTurn = false;
  private shown = new Set<number>();

  constructor(g: GameCtx) {
    super(g, 1);
  }

  rules() {
    // the five rarities, with their share of the deal
    const legend = RARITIES.map(
      (r) =>
        `<div class="rar-row" data-rarity="${r}"><span class="rar-dot"></span><b>${t(`rar.${r}`)}</b><em>${rarityShare(r)}</em><small>${t(`rar.${r}.d`)}</small></div>`,
    ).join('');
    // the codex, by category, rarest last in each
    const row = (tr: (typeof TRUMPS)[number]) =>
      `<div class="codex-row" data-rarity="${tr.rarity}"><span class="trump mini" data-rarity="${tr.rarity}"><span class="tr-ic">${trumpFace(tr.id)}</span></span>` +
      `<span><b>${this.trumpName(tr.id)}</b> <i>${t(`rar.${tr.rarity}`)}${tr.dealer ? ` · ${t('t21.dealerOnly')}` : ''}</i><br>${t(`tr.${tr.id}.d`)}</span></div>`;
    const groups = CATEGORIES.map((c) => {
      const cards = TRUMPS.filter((tr) => tr.category === c).sort((a, b) => RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity));
      return (
        `<div class="codex-cat" data-cat="${c}"><span class="cc-ic">${CAT_ICON[c]}</span><b>${t(`cat.${c}`)}</b><small>${t(`cat.${c}.d`)}</small></div>` +
        cards.map(row).join('')
      );
    }).join('');
    return (
      `${t('t21.rules', { n: TRUMPS.length })}<h4>${t('t21.rarities')}</h4><div class="rar-legend">${legend}</div>` +
      `<h4>${t('t21.codex')}</h4><p>${t('tu.hold')}</p><div class="codex">${groups}</div>`
    );
  }

  protected spotDefs(): SpotDef[] {
    return [
      { id: 'bet', label: t('t21.bet'), u: 0.33, v: 0.668, size: 0.6, max: 2500 },
      { id: 'stakes', label: t('t21.stakes'), u: 0.67, v: 0.668, size: 0.6, auto: true },
    ];
  }

  protected defaultBets() {
    return { bet: 25 };
  }

  protected decorate() {
    const { table, hud } = this.g;
    table.addDecal(
      tablePrint(
        [
          { text: t('t21.print1'), y: 76, R: 1400, font: FONT.title(62), spacing: 10, color: GOLD },
          { text: t('t21.print2'), y: 130, R: 1400, font: FONT.italic(34), color: INK_SOFT },
        ],
        160,
      ),
      0.56,
      0.372,
      3.25,
    );
    this.targetPin = hud.pin('t21-target');
    this.targetPin.el.innerHTML = `<small>${t('t21.target')}</small><b>21</b>`;
    this.dealerPin = hud.pin('t21-dtrumps');
    this.nextPin = hud.pin('t21-next');
    this.bubbles.player = hud.pin('bubble');
    this.bubbles.dealer = hud.pin('bubble');
    this.rowEl = document.createElement('div');
    this.rowEl.className = 'trumprow';
    hud.root.appendChild(this.rowEl);
    this.renderTrumps();
  }

  protected cleanup() {
    clearTrumpGets();
    this.incoming = 0;
    this.targetPin?.remove();
    this.dealerPin?.remove();
    this.movesPin?.remove();
    this.movesPin = null;
    this.nextPin?.remove();
    this.nextPin = null;
    this.bubbles.player?.remove();
    this.bubbles.dealer?.remove();
    this.rowEl?.remove();
    this.targetPin = this.dealerPin = this.rowEl = null;
    this.bubbles = { player: null, dealer: null };
    this.c3.clear();
  }

  protected validate() {
    if ((this.spots.amounts().bet ?? 0) < 5) return t('t21.needBet');
    return '';
  }

  // ---------------------------------------------------------------- HUD
  private trumpName(id: TrumpId) {
    return t(`tr.${id}`);
  }

  /** A trump's card and what it does (for the held card and the bonus flight). */
  private trumpInfo(id: TrumpId): TrumpCardInfo {
    const dealer = TRUMPS.find((x) => x.id === id)?.dealer;
    return { face: trumpFace(id), name: this.trumpName(id), desc: t(`tr.${id}.d`), rarity: rarityOf(id), cat: catInfo(categoryOf(id)), tag: dealer ? t('t21.dealerOnly') : undefined };
  }

  /** The player's trumps: a tap plays one on your turn, a press held shows what it does. */
  protected renderTrumps() {
    const el = this.rowEl;
    if (!el) return;
    const ids = this.duel.trumps.player;
    // six or seven cards overlap a little, like a hand of cards, to fit the row
    el.classList.toggle('crowd', ids.length > 5);
    el.style.setProperty('--n', String(Math.max(1, ids.length)));
    el.replaceChildren(
      ...ids.map((id, i) => {
        const b = document.createElement('button');
        b.className = 'trump live';
        // a card received but not yet tapped into the hand keeps its slot, empty
        if (i >= ids.length - this.incoming) b.style.visibility = 'hidden';
        b.dataset.id = id;
        b.dataset.rarity = rarityOf(id);
        b.dataset.i = String(i);
        b.innerHTML = trumpInner({ face: trumpFace(id), name: this.trumpName(id), cat: catInfo(categoryOf(id)) });
        const usable = () => this.myTurn && !!this.resolveTurn && this.hasMove() && this.duel.canUse('player', id) && (id !== 'stakes' || this.g.wallet.canAfford(this.spots.get('bet').amount));
        bindTrump(b, {
          host: this.g.hud.root,
          info: () => this.trumpInfo(id),
          canPlay: usable,
          onPeek: () => this.g.sfx.trumpLift(),
          play: () => {
            const r = this.resolveTurn;
            if (!r) return;
            this.g.sfx.click();
            this.resolveTurn = null;
            // the card lifts off the hand before its effect plays
            b.classList.add('used');
            setTimeout(() => r({ trump: id }), 260);
          },
        });
        return b;
      }),
    );
    if (this.dealerPin) {
      const n = this.duel.trumps.dealer.length;
      // the dealer's Barrier, while it stands
      const shield = this.duel.barrier.dealer ? `<em class="t21-shield">${trumpFace('barrier')}</em>` : '';
      this.dealerPin.el.innerHTML = n || shield ? `<small>${t('t21.dealerCards')}</small><b>${'<i></i>'.repeat(n)}${shield}</b>` : '';
      this.dealerPin.show(n > 0 || !!shield);
    }
  }

  /** Animation speed (the sounds that run on their own clock follow it). */
  private get speed() {
    return Math.max(0.25, gsap.globalTimeline.timeScale());
  }

  /** Player's Trick Cards received in the events being played and not yet tapped into the hand. */
  private incoming = 0;

  /**
   * A Trick Card the player receives: it shines in the middle of the screen with what it does
   * under it, and goes into its slot in the hand on a tap (the new cards are the last ones of the
   * hand; the ones still to come keep their slots empty).
   */
  private async receive(id: TrumpId, kind: 'new' | 'bonus' | 'rival') {
    this.renderTrumps();
    const n = this.duel.trumps.player.length;
    const at = n - Math.max(1, this.incoming);
    const slot = (this.rowEl?.children[at] as HTMLElement | undefined) ?? null;
    const from = kind === 'rival' ? centreIn(this.g, this.dealerPin?.el) : null;
    await presentTrump(this.g, { info: this.trumpInfo(id), kind, from, to: centreIn(this.g, slot) ? slot : null });
    this.incoming = Math.max(0, this.incoming - 1);
    this.renderTrumps();
    (this.rowEl?.children[at] as HTMLElement | undefined)?.classList.add('landed');
  }

  /**
   * A bonus trump from the deck. The player's is received (see receive); the dealer's goes face
   * down to his pile.
   */
  private async bonusFlight(side: Side, id: TrumpId) {
    const { sfx, hud } = this.g;
    if (side === 'dealer') {
      sfx.trumpDraw(rarityOf(id), true, this.speed);
      await flyBonusTrump(this.g, { to: this.dealerPin?.el.querySelector('i:last-child') ?? this.dealerPin?.el ?? null, endScale: 0.32 });
      this.renderTrumps();
      this.dealerPin?.pop();
      hud.toast(t('t21.dealerBonus'), 1300);
      return;
    }
    await this.receive(id, 'bonus');
    hud.toast(t('t21.bonusToast', { name: this.trumpName(id) }), 2200);
  }

  /** Shows the top card of the deck while the player knows it (Foresight). */
  private updateNext() {
    const p = this.nextPin;
    if (!p) return;
    const n = this.duel.nextCard;
    if (n === null) {
      p.show(false);
      return;
    }
    p.el.innerHTML = `<small>${t('t21.next', { n: '' }).replace(/[:\s]+$/, '')}</small><img alt="${n}" src="${cardDataURL(100 + n, 90)}">`;
    p.pop();
    p.show(true);
  }

  private setTarget(n: number, pop = true) {
    const b = this.targetPin?.el.querySelector('b');
    if (!b) return;
    b.textContent = String(n);
    this.targetPin!.el.classList.toggle('changed', n !== 21);
    if (pop) this.targetPin!.pop();
  }

  /** The totals of the cards on the table (while a hand is being dealt, only the cards already down). */
  protected hasMove() {
    return !this.moveLimit || this.movesLeft > 0;
  }

  /** The moves left this round, when the round counts them. */
  private showMoves() {
    if (!this.moveLimit) {
      this.movesPin?.show(false);
      return;
    }
    if (!this.movesPin) this.movesPin = this.g.hud.pin('t21-moves');
    this.movesPin.el.innerHTML = `<b>${t('run.moves', { n: Math.max(0, this.movesLeft) })}</b>`;
    this.movesPin.show(true);
  }

  private updateBubbles() {
    const d = this.duel;
    const down = (side: Side) => d[side].filter((v) => this.c3.has(v));
    const sum = (vs: number[]) => vs.reduce((a, b) => a + cardValue(b), 0);
    const mine = down('player');
    const p = sum(mine) + d.bonus('player');
    const pb = this.bubbles.player;
    if (pb) {
      if ((this.cover.own || this.coverDraws) && mine.some((v) => !this.shown.has(v))) pb.set(`? / ${d.target}`, 'bubble up');
      else pb.set(`${p} / ${d.target}`, `bubble up${p > d.target ? ' bust' : p === d.target ? ' bj' : ''}`);
      pb.show(mine.length > 0);
    }
    const db = this.bubbles.dealer;
    if (db) {
      const his = down('dealer');
      const hidden = his.length > 0 && his[0] === d.dealer[0] && !this.shown.has(d.dealer[0]);
      if ((this.cover.rival && his.some((v) => !this.shown.has(v))) || (this.coverDraws && his.slice(1).some((v) => !this.shown.has(v)))) {
        db.set(`? / ${d.target}`, 'bubble down');
        db.show(his.length > 0);
        return;
      }
      const vis = sum(his.slice(hidden ? 1 : 0)) + d.mod.dealer;
      const tot = sum(his) + d.bonus('dealer');
      db.set(hidden ? `? + ${vis}` : `${tot} / ${d.target}`, `bubble down${!hidden && tot > d.target ? ' bust' : ''}`);
      db.show(his.length > 0);
    }
  }

  protected onSync() {
    const { stage } = this.g;
    const tmp = new THREE.Vector3();
    const tp = stage.toScreen(stage.screenToTable(0.13, V.target));
    this.targetPin?.place(tp.x, tp.y);
    this.targetPin?.show(this.phase === 'playing');
    const dp = stage.toScreen(stage.screenToTable(0.86, V.dealer - 0.085));
    this.dealerPin?.place(dp.x, dp.y);
    const np = stage.toScreen(stage.screenToTable(0.87, V.target));
    this.nextPin?.place(np.x, np.y);
    const mp = stage.toScreen(stage.screenToTable(0.13, V.target + 0.075));
    this.movesPin?.place(mp.x, mp.y);
    const pz = stage.screenToTable(0.5, V.player).z;
    const dz = stage.screenToTable(0.5, V.dealer).z;
    const a = stage.toScreen(tmp.set(0, 0, pz + CARD_H / 2 + 0.2));
    this.bubbles.player?.place(a.x, a.y);
    const b = stage.toScreen(tmp.set(0, 0, dz - CARD_H / 2 - 0.27));
    this.bubbles.dealer?.place(b.x, b.y);
    this.rowEl?.classList.toggle('hidden', this.phase !== 'playing');
  }

  // ---------------------------------------------------------------- 3D cards
  private rowPlaces(side: Side) {
    const vals = this.duel[side];
    const z = this.g.stage.screenToTable(0.5, side === 'player' ? V.player : V.dealer).z;
    const n = vals.length;
    const gap = Math.min(0.62, 3.0 / Math.max(1, n));
    return vals.map((v, i) => ({ v, pos: new THREE.Vector3((i - (n - 1) / 2) * gap, REST_Y + i * 0.004, z), yaw: (((v * 37) % 7) - 3) * 0.004 }));
  }

  /** Slides a hand's cards to their places (`across`: some cross the table, slower and lifted higher). */
  private relayoutRow(side: Side, except?: number, across = false) {
    return Promise.all(
      this.rowPlaces(side)
        .filter((p) => p.v !== except)
        .map((p) => {
          const c = this.c3.get(p.v);
          return c ? (across ? slideCard(c, { pos: p.pos, yaw: p.yaw }, 0.55, 0.35) : slideCard(c, { pos: p.pos, yaw: p.yaw }, 0.3)) : Promise.resolve();
        }),
    );
  }

  protected async applyEvents(evs: DuelEvent[]) {
    const { sfx, hud, cards, table, fx } = this.g;
    // the player's new Trick Cards are already in the hand: they show one by one, as each is tapped in
    this.incoming = evs.filter((e) => e.t === 'gain' && e.side === 'player').length;
    for (const e of evs) {
      switch (e.t) {
        case 'draw': {
          const c = cards.create(100 + cardValue(e.value));
          c.obj.visible = false;
          this.c3.set(e.value, c);
          this.cardsT.all.push(c);
          const covered = (e.side === 'player' ? this.cover.own : this.cover.rival) || (this.coverDraws && this.dealt);
          const faceUp = !covered && (e.side === 'player' || this.duel.dealer[0] !== e.value || this.duel.glimpsed);
          if (faceUp) this.shown.add(e.value);
          this.relayoutRow(e.side, e.value);
          const pl = this.rowPlaces(e.side).find((p) => p.v === e.value)!;
          sfx.play('slide', { vol: 0.8 });
          await dealCard(c, table.shoeMouth(), table.shoeYaw, { pos: pl.pos, yaw: pl.yaw }, { faceUp, dur: 0.48, onLand: () => sfx.play('place', { vol: 0.5 }) });
          this.updateBubbles();
          break;
        }
        case 'back': {
          const c = this.c3.get(e.value);
          if (c) {
            sfx.play('shove', { vol: 0.6 });
            this.c3.delete(e.value);
            this.cardsT.all.splice(this.cardsT.all.indexOf(c), 1);
            await collectCards([c], table.shoeMouth(), table.shoeYaw, () => cards.destroy(c));
            this.shown.delete(e.value);
          }
          await this.relayoutRow(e.side);
          this.updateBubbles();
          break;
        }
        case 'switch': {
          sfx.play('fan', { vol: 0.6 });
          await Promise.all([this.relayoutRow('player'), this.relayoutRow('dealer')]);
          const a = this.c3.get(e.a);
          const b = this.c3.get(e.b);
          if (b && !b.faceUp) await flipCard(b, { dur: 0.4 });
          if (a && !a.faceUp) await flipCard(a, { dur: 0.4 });
          this.shown.add(e.a);
          this.shown.add(e.b);
          this.updateBubbles();
          break;
        }
        case 'target': {
          this.setTarget(e.n);
          sfx.play('chips', { vol: 0.5 });
          this.updateBubbles();
          break;
        }
        case 'reveal': {
          const c = this.c3.get(this.duel.dealer[0]);
          if (c && !c.faceUp) {
            sfx.play('fan', { vol: 0.5 });
            await flipCard(c, { dur: 0.55 });
          }
          this.shown.add(this.duel.dealer[0]);
          this.updateBubbles();
          break;
        }
        case 'trump': {
          if (e.side === 'dealer') {
            sfx.play('chips', { vol: 0.6 });
            await hud.banner(this.trumpName(e.id).toUpperCase(), t('t21.dealerTrump', { name: this.trumpName(e.id) }), 'small lose', 1100);
          } else {
            progress.trick(e.id);
            hud.toast(t(`tr.${e.id}.d`), 1600);
            const pz = this.g.stage.screenToTable(0.5, V.player).z;
            if (e.id === 'guard' || e.id === 'barrier') fx.glow(new THREE.Vector3(0, 0, pz), 2.4, 1.6, 1.4, '#8fd0ff');
            if (e.id === 'bullseye') fx.glow(new THREE.Vector3(0, 0, pz), 2.4, 1.6, 1.4, '#ffd76a');
          }
          this.renderTrumps();
          break;
        }
        case 'gain': {
          if (e.bonus) {
            // a trump card out of the deck with a hit: it flies in before it joins the hand
            await this.bonusFlight(e.side, e.id);
            break;
          }
          // the player's shines in the middle of the screen until a tap puts it in the hand
          if (e.side === 'player') await this.receive(e.id, e.from === 'rival' ? 'rival' : 'new');
          else this.renderTrumps();
          break;
        }
        case 'move': {
          // Heist / Gift: the card slides across to its new hand, face up
          sfx.play('fan', { vol: 0.6 });
          const c = this.c3.get(e.value);
          await Promise.all([this.relayoutRow('player'), this.relayoutRow('dealer')]);
          if (!(e.to === 'player' ? this.cover.own : this.cover.rival)) {
            if (c && !c.faceUp) await flipCard(c, { dur: 0.35 });
            this.shown.add(e.value);
          }
          this.updateBubbles();
          break;
        }
        case 'swap': {
          // Low / High Swap, Hand Swap: the cards cross the table to their new places
          sfx.play('fan', { vol: 0.7 });
          await Promise.all([this.relayoutRow('player', undefined, true), this.relayoutRow('dealer', undefined, true)]);
          // what came over to your hand turns face up (the dealer's face-down card included)
          if (!this.cover.own && !this.coverDraws) {
            const down = this.duel.player.map((v) => this.c3.get(v)).filter((c): c is Card3D => !!c && !c.faceUp);
            if (down.length) await Promise.all(down.map((c) => flipCard(c, { dur: 0.4 })));
            for (const v of this.duel.player) this.shown.add(v);
          }
          if (this.duel.glimpsed && this.duel.dealer.length) this.shown.add(this.duel.dealer[0]);
          this.updateBubbles();
          break;
        }
        case 'redeal': {
          // every card back into the shoe; the draws that follow deal the hands again
          const all = [...this.c3.values()];
          this.c3.clear();
          this.shown.clear();
          for (const c of all) this.cardsT.all.splice(this.cardsT.all.indexOf(c), 1);
          this.updateBubbles();
          sfx.play('shove', { vol: 0.7 });
          await collectCards(all, table.shoeMouth(), table.shoeYaw, (c) => cards.destroy(c));
          sfx.play('shuffle', { vol: 0.6 });
          hud.toast(t('t21.redealt'), 1400);
          await wait(0.3);
          break;
        }
        case 'exit': {
          // Safe Exit: the player walks away from the round
          sfx.play('chips', { vol: 0.5 });
          hud.toast(t('t21.exit'), 1800);
          await wait(0.4);
          break;
        }
        case 'overflow': {
          // a new trump with the hand full: it shows, then goes to the discard
          if (e.side !== 'player') break;
          await presentTrump(this.g, { info: this.trumpInfo(e.id), kind: 'full', cap: this.duel.cap('player'), from: e.from === 'rival' ? centreIn(this.g, this.dealerPin?.el) : null });
          hud.toast(t('t21.overflow', { name: this.trumpName(e.id) }), 1800);
          break;
        }
        case 'blocked': {
          // a Barrier takes the hit
          sfx.barrier();
          const z = this.g.stage.screenToTable(0.5, e.side === 'player' ? V.player : V.dealer).z;
          fx.glow(new THREE.Vector3(0, 0, z), 2.8, 1.6, 1.5, '#8fd0ff');
          fx.burst(new THREE.Vector3(0, 0.25, z), 50, '#cfefff');
          const by = e.by === 'immunity' ? 't21.immune' : e.by === 'lock' ? 't21.locked' : 't21.blocked';
          if (e.side === 'player') progress.bump('blocks');
          hud.toast(e.with ? t('t21.defended', { def: this.trumpName(e.with), name: this.trumpName(e.id) }) : t(by, { name: this.trumpName(e.id) }), 1700);
          this.renderTrumps();
          break;
        }
        case 'count':
          sfx.play('fan', { vol: 0.5 });
          hud.toast(t('t21.count', { safe: e.safe, of: e.of }), 2600);
          break;
        case 'scout':
          sfx.play('fan', { vol: 0.5 });
          hud.toast(t('t21.scout', { list: e.values.join(' · ') }), 2800);
          this.updateNext();
          break;
        case 'trade':
          sfx.play('shove', { vol: 0.5 });
          this.renderTrumps();
          hud.toast(t('t21.trade', { gave: this.trumpName(e.gave), got: this.trumpName(e.got) }), 2200);
          break;
        case 'reflect': {
          progress.bump('reflects');
          sfx.barrier();
          const z = this.g.stage.screenToTable(0.5, V.dealer).z;
          fx.glow(new THREE.Vector3(0, 0, z), 2.8, 1.6, 1.5, '#e8d8ff');
          hud.toast(t('t21.reflect', { name: this.trumpName(e.id) }), 1900);
          break;
        }
        case 'purge': {
          const you = e.side === 'player';
          if (!you) progress.purged(e.n);
          sfx.play('shove', { vol: 0.7 });
          this.renderTrumps();
          const z = this.g.stage.screenToTable(0.5, you ? V.player : V.dealer).z;
          fx.burst(new THREE.Vector3(0, 0.25, z), 70, '#c9a0ff');
          hud.toast(t(you ? 't21.purgedYou' : 't21.purge', { n: e.n }), 1900);
          break;
        }
        case 'slots': {
          // every card back into the shoe, then the reels spin the new hands
          const all = [...this.c3.values()];
          this.c3.clear();
          this.shown.clear();
          for (const c of all) this.cardsT.all.splice(this.cardsT.all.indexOf(c), 1);
          this.updateBubbles();
          sfx.play('shove', { vol: 0.7 });
          await collectCards(all, table.shoeMouth(), table.shoeYaw, (c) => cards.destroy(c));
          await spinSlotMachine(this.g, [
            { label: t('t21.slotsRival'), values: e.dealer.map((v, i) => (i === 0 || this.cover.rival || this.coverDraws ? null : cardValue(v))) },
            { label: t('t21.slotsYou'), values: e.player.map((v) => (this.cover.own || this.coverDraws ? null : cardValue(v))) },
          ]);
          break;
        }
        case 'sudden':
          sfx.play('chips', { vol: 0.6 });
          hud.toast(t('t21.sudden'), 1900);
          break;
        case 'stand':
          if (e.side === 'dealer') hud.toast(t('t21.dealerStands'), 900);
          break;
        case 'foresee':
          sfx.play('fan', { vol: 0.5 });
          hud.toast(t('t21.next', { n: e.value }), 2200);
          this.updateNext();
          break;
        case 'shuffle':
          sfx.play('shuffle', { vol: 0.6 });
          hud.toast(t('t21.shuffled'), 1300);
          this.updateNext();
          break;
        case 'freeze': {
          sfx.play('chips', { vol: 0.5 });
          hud.toast(e.side === 'player' ? t('t21.frozenYou') : t('t21.frozenDealer'), 1700);
          const z = this.g.stage.screenToTable(0.5, e.side === 'player' ? V.player : V.dealer).z;
          fx.glow(new THREE.Vector3(0, 0, z), 2.6, 1.5, 1.6, '#9fe3ff');
          fx.burst(new THREE.Vector3(0, 0.25, z), 60, '#cfefff');
          break;
        }
        // ---- the third wave's news
        case 'mod': {
          sfx.play('chips', { vol: 0.4 });
          const z = this.g.stage.screenToTable(0.5, e.side === 'player' ? V.player : V.dealer).z;
          fx.glow(new THREE.Vector3(0, 0, z), 2.2, 1.4, 1.2, e.side === 'player' ? '#8fe0a0' : '#ff9d8a');
          this.updateBubbles();
          break;
        }
        case 'tell':
          sfx.play('fan', { vol: 0.5 });
          hud.toast(t(e.high ? 't21.tellHigh' : 't21.tellLow'), 2400);
          await wait(0.6);
          break;
        case 'intent':
          hud.toast(t(e.hit ? 't21.intentHit' : 't21.intentStand'), 2200);
          await wait(0.6);
          break;
        case 'tally':
          sfx.play('fan', { vol: 0.5 });
          hud.toast(t('t21.tally', { n: e.n, of: e.of }), 2400);
          await wait(0.6);
          break;
        case 'sniff':
          hud.toast(e.ids.length ? t('t21.sniff', { list: e.ids.map((x) => this.trumpName(x)).join(' · ') }) : t('t21.sniffNone'), 3000);
          await wait(1.1);
          break;
        case 'forecast':
          hud.toast(t('t21.forecast', { n: e.sum }), 2400);
          await wait(0.6);
          break;
        case 'thaw':
          sfx.play('chips', { vol: 0.5 });
          hud.toast(t('t21.thaw'), 1600);
          break;
        case 'cut':
          sfx.play('shove', { vol: 0.5 });
          hud.toast(t('t21.cut', { n: e.value }), 2000);
          break;
        case 'lose': {
          this.renderTrumps();
          if (e.by === 'self') hud.toast(t('t21.spent', { name: this.trumpName(e.id) }), 1400);
          else if (e.side === 'player') hud.toast(t('t21.lostTrump', { name: this.trumpName(e.id) }), 1800);
          else if (e.by === 'shatter') hud.toast(t('t21.shattered', { name: this.trumpName(e.id) }), 1600);
          else hud.toast(t('t21.stole', { name: this.trumpName(e.id) }), 1600);
          sfx.play('shove', { vol: 0.5 });
          break;
        }
      }
    }
    if (this.incoming) {
      this.incoming = 0;
      this.renderTrumps();
    }
    this.updateNext();
  }

  // ---------------------------------------------------------------- round
  private playerTurn(): Promise<TurnPick> {
    return new Promise((res) => {
      this.myTurn = true;
      this.resolveTurn = res;
      this.renderTrumps();
      const done = (p: TurnPick) => {
        if (!this.resolveTurn) return;
        this.resolveTurn = null;
        this.g.sfx.click();
        res(p);
      };
      this.actions([
        { id: 'stand', label: t('btn.stand'), color: 'red', icon: 'stand', onClick: () => done('stand') },
        { id: 'hit', label: t('btn.hit'), color: 'green', icon: 'hit', enabled: this.duel.canHit('player') && !this.duel.frozen.player && this.hasMove(), onClick: () => done('hit') },
      ]);
    }).then((p) => {
      this.myTurn = false;
      this.actions(null);
      this.renderTrumps();
      return p as TurnPick;
    });
  }

  /** Called once the round's opening deal is down, before the first turn (a run's boss may add a show). */
  protected async afterDeal() {}

  protected async playRound() {
    const { fx, sfx, hud } = this.g;
    const d = this.duel;
    this.c3.clear();
    this.shown.clear();
    this.setTarget(d.baseTarget, false);
    this.movesLeft = this.moveLimit;
    this.showMoves();
    this.dealt = false;
    await this.applyEvents(d.start());
    this.dealt = true;
    this.updateBubbles();
    await this.afterDeal();
    let guard = 0;
    while (!d.over && guard++ < 60) {
      const pick = await this.playerTurn();
      if (this.moveLimit && pick !== 'stand') {
        this.movesLeft--;
        this.showMoves();
      }
      if (typeof pick === 'object') {
        if (pick.trump === 'stakes') {
          const bet = this.spots.get('bet').amount;
          if (!this.g.wallet.canAfford(bet)) {
            hud.toast(t('t21.noFunds'));
            continue;
          }
          await this.applyEvents(d.useTrump('player', 'stakes'));
          await this.place('stakes', bet);
        } else await this.applyEvents(d.useTrump('player', pick.trump));
        continue; // trumps don't end the turn
      }
      await this.applyEvents(pick === 'hit' ? d.hit('player') : d.stand('player'));
      // a bonus trump came out instead of the card: still your turn, and your card is still to come
      if (pick === 'hit' && d.lastHitBonus) continue;
      if (d.over) break;
      await wait(0.45);
      await this.applyEvents(d.dealerTurn());
      this.updateBubbles();
    }
    // reveal and score: every covered card turns over first
    if (this.cover.own || this.cover.rival || this.coverDraws) {
      const down = [...d.player, ...d.dealer].filter((v) => v !== d.dealer[0]).map((v) => this.c3.get(v)).filter((c): c is Card3D => !!c && !c.faceUp);
      if (down.length) {
        sfx.play('fan', { vol: 0.6 });
        await Promise.all(down.map((c) => flipCard(c, { dur: 0.45 })));
      }
      for (const v of [...d.player, ...d.dealer]) if (v !== d.dealer[0]) this.shown.add(v);
      this.updateBubbles();
    }
    if (!this.shown.has(d.dealer[0])) await this.applyEvents([{ t: 'reveal' }]);
    await wait(0.3);
    this.movesPin?.show(false);
    if (d.exited) {
      // Safe Exit: no winner; half of every stake comes back
      const ret = { bet: d.payout(this.spots.get('bet').amount), stakes: d.payout(this.spots.get('stakes').amount) };
      const net = await this.settle(ret, { title: t('t21.exitBanner') });
      progress.round({ won: false, net, exact: false, bothBust: false, jackpot: false });
      this.bubbles.player?.show(false);
      this.bubbles.dealer?.show(false);
      gsap.delayedCall(0.01, () => this.renderTrumps());
      return;
    }
    const o = d.outcome();
    const pz = this.g.stage.screenToTable(0.5, V.player).z;
    if (o > 0) {
      highlightCards(this.g, d.player.map((v) => this.c3.get(v)!).filter(Boolean));
      fx.burst(new THREE.Vector3(0, 0.3, pz), d.total('player') === d.target ? 150 : 80);
      if (d.total('player') === d.target) sfx.win(true);
    } else if (o < 0) highlightCards(this.g, d.dealer.map((v) => this.c3.get(v)!).filter(Boolean), '#ff8f8f');
    // a push: both hands glow pale, and every bet comes back to its owner
    else highlightCards(this.g, [...d.player, ...d.dealer].map((v) => this.c3.get(v)!).filter(Boolean), '#e8e4d8');
    if (d.total('player') > d.target && d.total('dealer') > d.target) hud.toast(t('t21.bothBust'), 1400);
    const big = o > 0 && d.total('player') === d.target ? `${d.target}!` : undefined;
    const ret = { bet: d.payout(this.spots.get('bet').amount), stakes: d.payout(this.spots.get('stakes').amount) };
    const net = await this.settle(ret, { big });
    const pt = d.total('player');
    const dt = d.total('dealer');
    progress.round({ won: o > 0, push: o === 0, net, exact: o > 0 && pt === d.target, bothBust: pt > d.target && dt > d.target, jackpot: o > 0 && d.winMult >= 5 });
    // the duel deck is collected with the other cards by the table; the bubbles reset
    this.bubbles.player?.show(false);
    this.bubbles.dealer?.show(false);
    gsap.delayedCall(0.01, () => this.renderTrumps());
  }
}
