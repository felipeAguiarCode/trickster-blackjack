import * as THREE from 'three';
import gsap from 'gsap';
import { addStrings, t } from '../../core/i18n';
import { collectCards, dealCard, flipCard, slideCard, wait } from '../../table/anim';
import { CARD_H, REST_Y, type Card3D } from '../../table/cardMesh';
import { FONT, GOLD, INK_SOFT, tablePrint } from '../../table/prints';
import type { Pin } from '../../ui/hud';
import { ICONS, type IconName } from '../../ui/icons';
import { highlightCards, type SpotDef } from '../kit';
import { TableGame } from '../tableGame';
import type { GameCtx } from '../types';
import { CATEGORIES, categoryOf, Duel, RARITIES, rarityOf, TRUMPS, type DuelEvent, type Side, type TrumpId } from './rules';
import { CAT_ICON, catInfo, rarityShare } from './categories';
import { cardDataURL } from '../../table/cardFaces';
import { bindTrump, centreIn, flyBonusTrump, trumpInner, type TrumpCardInfo } from './trumpUi';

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
      <p>Closest to the <b>target</b> (21 unless a Trick Card changes it) without going over wins 1:1. If both bust, the lower total wins. <b>Ties go to you.</b> <b>Safe Exit</b> ends the round at once and half your bet comes back.</p>
      <h4>Trick Cards</h4>
      <p>Each round you and the dealer get a Trick Card (up to <b>seven</b>, kept between rounds; one that comes with your hand full is discarded at once). Tap a Trick Card to play it any time on your turn; <b>press and hold it to read what it does</b> without playing it. There are {n} of them. Each has a <b>rarity</b>, its colour, which sets how often it is dealt, and a <b>category</b>, the badge in its corner, which tells what it is for.</p>
      <p><b>Bonus Trick Cards:</b> about one hit in five turns up a Trick Card instead of your card. It joins your hand with its own sound, the turn stays yours, and your next hit is a sure card, so the bonus never costs you your draw. The dealer's cards can bring a Trick Card along too.</p>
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
      <p>Quem chegar mais perto do <b>alvo</b> (21, a não ser que uma Trick Card mude) sem passar ganha 1:1. Se os dois estourarem, vence o total menor. <b>Empate é seu.</b> A <b>Saída Segura</b> encerra a rodada na hora e metade da aposta volta.</p>
      <h4>Trick Cards</h4>
      <p>A cada rodada você e o dealer ganham uma Trick Card (até <b>sete</b>, guardadas entre rodadas; uma que chega com a sua mão cheia é descartada na hora). Toque numa Trick Card para usá-la no seu turno; <b>segure-a para ler o que ela faz</b> sem usá-la. São {n}. Cada uma tem uma <b>raridade</b>, a sua cor, que define com que frequência ela sai, e uma <b>categoria</b>, o selo no canto, que diz para que ela serve.</p>
      <p><b>Trick Cards bônus:</b> mais ou menos um pedido em cada cinco tira uma Trick Card no lugar da sua carta. Ela entra na sua mão com um som próprio, o turno continua seu e o próximo pedido é carta garantida, então o bônus nunca custa o seu saque. As cartas do dealer também podem trazer uma Trick Card junto.</p>
      <p>O dealer também usa Trick Cards! A <b>Barreira</b> bloqueia a próxima Trick Card de ataque usada contra quem a jogou.</p>
      <p>As Trick Cards de alvo levam a linha para 17, 18, 19, 20, 21, 22, 23, 24, 27 ou 29.</p>`,
  },
);

const V = { dealer: 0.245, target: 0.372, player: 0.5 };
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
  safeExit:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 1.8h11v5.6h-2.2V4H4.7v16h6.6v-3.4h2.2v5.6h-11z"/>' +
    '<path d="M4.7 4l5.4 1.6v14.6L4.7 20z" opacity=".55"/><path d="M11.6 10.8h6.2V7.6l4.7 4.4-4.7 4.4v-3.2h-6.2z"/></svg>',
  redeal:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="1.5" width="7" height="10" rx="1.2" opacity=".5"/><rect x="8.5" y="3.8" width="7" height="10" rx="1.2" opacity=".75"/>' +
    '<rect x="8.5" y="6.1" width="7" height="10" rx="1.2"/><path d="M7.2 18.4H4.6v2.3L1 17.6l3.6-3.1v2.3h2.6zM16.8 18.4h2.6v2.3l3.6-3.1-3.6-3.1v2.3h-2.6z"/></svg>',
};

const TRUMP_ICON: Record<TrumpId, { icon?: IconName; text?: string; svg?: string }> = {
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
};

const trumpFace = (id: TrumpId) => {
  const ic = TRUMP_ICON[id];
  return ic.svg ?? (ic.icon ? ICONS[ic.icon] : `<em>${ic.text}</em>`);
};

type TurnPick = 'hit' | 'stand' | { trump: TrumpId };

export class Trump21View extends TableGame {
  readonly id = 'trump21';
  readonly title = 'Trump 21';
  protected readonly felt = 'trump21' as const;
  private duel = new Duel();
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
    this.targetPin?.remove();
    this.dealerPin?.remove();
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
  private renderTrumps() {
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
        b.dataset.id = id;
        b.dataset.rarity = rarityOf(id);
        b.dataset.i = String(i);
        b.innerHTML = trumpInner({ face: trumpFace(id), name: this.trumpName(id), cat: catInfo(categoryOf(id)) });
        const usable = () => this.myTurn && !!this.resolveTurn && this.duel.canUse('player', id) && (id !== 'stakes' || this.g.wallet.canAfford(this.spots.get('bet').amount));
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

  /**
   * A bonus trump from the deck. The player's flies out of the shoe, turns over with its sound and
   * drops into its slot (the hand shows it once it lands); the dealer's goes face down to his pile.
   */
  private async bonusFlight(side: Side, id: TrumpId) {
    const { sfx, hud } = this.g;
    if (side === 'dealer') {
      sfx.trumpDraw(rarityOf(id), true, this.speed);
      await flyBonusTrump(this.g, { info: null, to: this.dealerPin?.el.querySelector('i:last-child') ?? this.dealerPin?.el ?? null, endScale: 0.32 });
      this.renderTrumps();
      this.dealerPin?.pop();
      hud.toast(t('t21.dealerBonus'), 1300);
      return;
    }
    this.renderTrumps();
    const slot = (this.rowEl?.lastElementChild as HTMLElement | null) ?? null;
    if (slot) slot.style.visibility = 'hidden';
    sfx.trumpDraw(rarityOf(id), false, this.speed);
    await flyBonusTrump(this.g, { info: this.trumpInfo(id), to: centreIn(this.g, slot) ? slot : null });
    if (slot) {
      slot.style.visibility = '';
      slot.classList.add('fresh');
    }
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
  private updateBubbles() {
    const d = this.duel;
    const down = (side: Side) => d[side].filter((v) => this.c3.has(v));
    const sum = (vs: number[]) => vs.reduce((a, b) => a + b, 0);
    const mine = down('player');
    const p = sum(mine);
    const pb = this.bubbles.player;
    if (pb) {
      pb.set(`${p} / ${d.target}`, `bubble up${p > d.target ? ' bust' : p === d.target ? ' bj' : ''}`);
      pb.show(mine.length > 0);
    }
    const db = this.bubbles.dealer;
    if (db) {
      const his = down('dealer');
      const hidden = his.length > 0 && his[0] === d.dealer[0] && !this.shown.has(d.dealer[0]);
      const vis = sum(his.slice(hidden ? 1 : 0));
      const tot = sum(his);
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

  private async applyEvents(evs: DuelEvent[]) {
    const { sfx, hud, cards, table, fx } = this.g;
    for (const e of evs) {
      switch (e.t) {
        case 'draw': {
          const c = cards.create(100 + e.value);
          c.obj.visible = false;
          this.c3.set(e.value, c);
          this.cardsT.all.push(c);
          const faceUp = e.side === 'player' || this.duel.dealer[0] !== e.value || this.duel.glimpsed;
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
          this.renderTrumps();
          if (e.side === 'player') {
            if (['rare', 'epic', 'legendary'].includes(rarityOf(e.id))) this.g.sfx.win(false);
            hud.toast(t('t21.gain', { name: this.trumpName(e.id) }), 1400);
            const last = this.rowEl?.lastElementChild as HTMLElement | null;
            last?.classList.add('fresh');
          }
          break;
        }
        case 'move': {
          // Heist / Gift: the card slides across to its new hand, face up
          sfx.play('fan', { vol: 0.6 });
          const c = this.c3.get(e.value);
          await Promise.all([this.relayoutRow('player'), this.relayoutRow('dealer')]);
          if (c && !c.faceUp) await flipCard(c, { dur: 0.35 });
          this.shown.add(e.value);
          this.updateBubbles();
          break;
        }
        case 'swap': {
          // Low / High Swap, Hand Swap: the cards cross the table to their new places
          sfx.play('fan', { vol: 0.7 });
          await Promise.all([this.relayoutRow('player', undefined, true), this.relayoutRow('dealer', undefined, true)]);
          // what came over to your hand turns face up (the dealer's face-down card included)
          const down = this.duel.player.map((v) => this.c3.get(v)).filter((c): c is Card3D => !!c && !c.faceUp);
          if (down.length) await Promise.all(down.map((c) => flipCard(c, { dur: 0.4 })));
          for (const v of this.duel.player) this.shown.add(v);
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
          sfx.trumpDraw(rarityOf(e.id), false, this.speed);
          await flyBonusTrump(this.g, { info: this.trumpInfo(e.id), to: null, discard: true });
          sfx.play('shove', { vol: 0.5 });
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
          hud.toast(t(by, { name: this.trumpName(e.id) }), 1700);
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
          sfx.barrier();
          const z = this.g.stage.screenToTable(0.5, V.dealer).z;
          fx.glow(new THREE.Vector3(0, 0, z), 2.8, 1.6, 1.5, '#e8d8ff');
          hud.toast(t('t21.reflect', { name: this.trumpName(e.id) }), 1900);
          break;
        }
        case 'purge': {
          sfx.play('shove', { vol: 0.7 });
          this.renderTrumps();
          const z = this.g.stage.screenToTable(0.5, V.dealer).z;
          fx.burst(new THREE.Vector3(0, 0.25, z), 70, '#c9a0ff');
          hud.toast(t('t21.purge', { n: e.n }), 1900);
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
        case 'lose': {
          this.renderTrumps();
          if (e.side === 'player') hud.toast(t('t21.lostTrump', { name: this.trumpName(e.id) }), 1800);
          else if (e.by === 'shatter') hud.toast(t('t21.shattered', { name: this.trumpName(e.id) }), 1600);
          else hud.toast(t('t21.stole', { name: this.trumpName(e.id) }), 1600);
          sfx.play('shove', { vol: 0.5 });
          break;
        }
      }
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
        { id: 'hit', label: t('btn.hit'), color: 'green', icon: 'hit', enabled: this.duel.deck.length > 0 && !this.duel.frozen.player, onClick: () => done('hit') },
      ]);
    }).then((p) => {
      this.myTurn = false;
      this.actions(null);
      this.renderTrumps();
      return p as TurnPick;
    });
  }

  protected async playRound() {
    const { fx, sfx, hud } = this.g;
    const d = this.duel;
    this.c3.clear();
    this.shown.clear();
    this.setTarget(21, false);
    await this.applyEvents(d.start());
    this.updateBubbles();
    let guard = 0;
    while (!d.over && guard++ < 60) {
      const pick = await this.playerTurn();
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
    // reveal and score
    if (!this.shown.has(d.dealer[0])) await this.applyEvents([{ t: 'reveal' }]);
    await wait(0.3);
    if (d.exited) {
      // Safe Exit: no winner; half of every stake comes back
      const ret = { bet: d.payout(this.spots.get('bet').amount), stakes: d.payout(this.spots.get('stakes').amount) };
      await this.settle(ret, { title: t('t21.exitBanner') });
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
    if (d.total('player') > d.target && d.total('dealer') > d.target) hud.toast(t('t21.bothBust'), 1400);
    const big = o > 0 && d.total('player') === d.target ? `${d.target}!` : undefined;
    const ret = { bet: d.payout(this.spots.get('bet').amount), stakes: d.payout(this.spots.get('stakes').amount) };
    await this.settle(ret, { big });
    // the duel deck is collected with the other cards by the table; the bubbles reset
    this.bubbles.player?.show(false);
    this.bubbles.dealer?.show(false);
    gsap.delayedCall(0.01, () => this.renderTrumps());
  }
}
