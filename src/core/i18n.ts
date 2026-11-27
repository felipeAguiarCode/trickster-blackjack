/** Tiny i18n: English by default, Portuguese optional. */

export type Lang = 'en' | 'pt';

const EN = {
  'load.fonts': 'LOADING FONTS',
  'load.table': 'SETTING THE TABLE',
  'load.chips': 'POLISHING THE CHIPS',
  'load.sound': 'TUNING THE SOUND',
  'load.ready': 'GOOD LUCK',
  'load.error': 'Could not open the game. Please reload the page.',

  'splash.made': 'MADE WITH',
  'splash.notice.title': 'PLAY CHIPS ONLY',
  'splash.notice.body':
    'Trickster Blackjack is a free social game played with <b>fictional chips</b>. There is no real money, no real-money gambling and nothing to buy. Chips have no cash value.',
  'splash.notice.small': 'For entertainment only · 18+ · Play responsibly',

  'lobby.foot': 'Play chips only · no real money<br>Play responsibly',
  'lobby.soon': 'COMING SOON',
  'lobby.soonToast': '{game} arrives in the next update',

  'menu.lobby': 'LOBBY',
  'menu.rules': 'RULES',
  'menu.settings': 'SETTINGS',
  'menu.credits': 'CREDITS',
  'aria.free': 'Free chips',
  'aria.settings': 'Settings',
  'aria.menu': 'Menu',
  'aria.close': 'Close',
  'aria.chip': '{v} chip',

  'toast.refill': '+{n} free chips!',
  'toast.refillNo': 'Free refill when your balance is below {n}',
  'toast.finishRound': 'Finish the round before leaving',
  'toast.resetDone': 'Balance reset: 5,000 chips',
  'toast.maxBet': 'Maximum bet: {n}',
  'toast.minBet': 'Minimum bet: {n}',
  'toast.noFunds': 'Insufficient balance',
  'toast.outOfChips': 'Out of chips? Tap + for a free refill',
  'toast.shuffling': 'Shuffling…',
  'toast.skip': 'Tap to speed up',
  'toast.placeBet': 'Place your bet',

  'btn.clear': 'Clear',
  'btn.deal': 'Deal',
  'btn.double2x': '2×',
  'btn.rebet': 'Rebet',
  'btn.yes': 'Yes',
  'btn.no': 'No',
  'btn.stand': 'Stand',
  'btn.hit': 'Hit',
  'btn.double': 'Double',
  'btn.split': 'Split',
  'btn.play': 'Play',
  'btn.fold': 'Fold',
  'btn.raise': 'Raise',
  'btn.check': 'Check',
  'btn.bet4': 'Bet 4×',
  'btn.bet3': 'Bet 3×',
  'btn.bet2': 'Bet 2×',
  'btn.bet1': 'Bet 1×',
  'btn.draw': 'Draw',
  'btn.betOne': 'Bet 1',
  'btn.betMax': 'Max',
  'btn.next': 'Next',

  'win.you': 'YOU WIN',
  'win.push': 'PUSH',
  'win.pushSub': 'Bet returned',
  'win.dealer': 'DEALER WINS',
  'win.bust': 'BUST',
  'win.fold': 'FOLDED',

  'settings.title': 'SETTINGS',
  'settings.volume': 'Volume',
  'settings.sound': 'Sound',
  'settings.speed': 'Animations',
  'settings.quality': 'Graphics',
  'settings.back': 'Card back',
  'back.lake': 'Lake',
  'back.diamond': 'Diamond',
  'back.fan': 'Fan',
  'back.ornate': 'Ornate',
  'back.checker': 'Checker',
  'back.guilloche': 'Guilloché',
  'back.deco': 'Art Deco',
  'back.pinstripe': 'Pinstripe',
  'back.honeycomb': 'Honeycomb',
  'back.quatrefoil': 'Quatrefoil',
  'back.stars': 'Starlight',
  'back.plain': 'Casino Plain',
  'backc.vermelho': 'Casino Red',
  'backc.azul': 'Casino Blue',
  'backc.bordo': 'Burgundy',
  'backc.marinho': 'Navy',
  'backc.esmeralda': 'Emerald',
  'backc.petroleo': 'Teal',
  'backc.roxo': 'Purple',
  'backc.rosa': 'Rose',
  'backc.cobre': 'Copper',
  'backc.dourado': 'Gold',
  'backc.grafite': 'Graphite',
  'backc.preto': 'Black',
  'settings.lang': 'Language',
  'settings.reset': 'Reset balance',
  'settings.resetConfirm': 'Tap again to confirm',

  'rules.title': 'RULES · {game}',
  'rules.general':
    '<p>Pick a mode on the title screen. Every duel is played for two stacks that only exist during it: take all of the rival’s chips to win. Tap the chips to bet and use the big buttons to play; the gear opens the settings.</p><p>All chips are fictional.</p>',
  'credits.title': 'CREDITS',

  'game.trump21.tag': 'Duel to 21 with Trick Cards',

};

type Key = keyof typeof EN;

const PT: Partial<Record<Key, string>> = {
  'load.fonts': 'CARREGANDO FONTES',
  'load.table': 'PREPARANDO A MESA',
  'load.chips': 'POLINDO AS FICHAS',
  'load.sound': 'AFINANDO O SOM',
  'load.ready': 'BOA SORTE',
  'load.error': 'Não foi possível abrir o jogo. Recarregue a página.',
  'splash.made': 'FEITO COM',
  'splash.notice.title': 'SÓ FICHAS FICTÍCIAS',
  'splash.notice.body':
    'Trickster Blackjack é um jogo social gratuito jogado com <b>fichas fictícias</b>. Não há dinheiro real, apostas reais nem nada para comprar. As fichas não têm valor em dinheiro.',
  'splash.notice.small': 'Apenas entretenimento · 18+ · Jogue com moderação',
  'lobby.foot': 'Somente fichas fictícias · sem dinheiro real<br>Jogue com moderação',
  'lobby.soon': 'EM BREVE',
  'lobby.soonToast': '{game} chega na próxima atualização',
  'menu.lobby': 'LOBBY',
  'menu.rules': 'REGRAS',
  'menu.settings': 'AJUSTES',
  'menu.credits': 'CRÉDITOS',
  'aria.free': 'Fichas grátis',
  'aria.settings': 'Ajustes',
  'aria.menu': 'Menu',
  'aria.close': 'Fechar',
  'aria.chip': 'Ficha {v}',
  'toast.refill': '+{n} fichas grátis!',
  'toast.refillNo': 'Recarga grátis com saldo abaixo de {n}',
  'toast.finishRound': 'Termine a rodada antes de sair',
  'toast.resetDone': 'Saldo reiniciado: 5.000 fichas',
  'toast.maxBet': 'Aposta máxima: {n}',
  'toast.minBet': 'Aposta mínima: {n}',
  'toast.noFunds': 'Saldo insuficiente',
  'toast.outOfChips': 'Sem fichas? Toque no + para recarregar',
  'toast.shuffling': 'Embaralhando…',
  'toast.skip': 'Toque para acelerar',
  'toast.placeBet': 'Faça sua aposta',
  'btn.clear': 'Limpar',
  'btn.deal': 'Dar cartas',
  'btn.rebet': 'Repetir',
  'btn.yes': 'Sim',
  'btn.no': 'Não',
  'btn.stand': 'Parar',
  'btn.hit': 'Pedir',
  'btn.double': 'Dobrar',
  'btn.split': 'Dividir',
  'btn.play': 'Jogar',
  'btn.fold': 'Desistir',
  'btn.raise': 'Aumentar',
  'btn.check': 'Passar',
  'btn.bet4': 'Apostar 4×',
  'btn.bet3': 'Apostar 3×',
  'btn.bet2': 'Apostar 2×',
  'btn.bet1': 'Apostar 1×',
  'btn.draw': 'Trocar',
  'btn.betOne': 'Aposta 1',
  'btn.betMax': 'Máx',
  'btn.next': 'Próxima',
  'win.you': 'VOCÊ GANHOU',
  'win.push': 'EMPATE',
  'win.pushSub': 'Aposta devolvida',
  'win.dealer': 'DEALER VENCE',
  'win.bust': 'ESTOUROU',
  'win.fold': 'DESISTIU',
  'settings.title': 'AJUSTES',
  'settings.volume': 'Volume',
  'settings.sound': 'Som',
  'settings.speed': 'Animações',
  'settings.quality': 'Gráficos',
  'settings.back': 'Verso',
  'back.lake': 'Lago',
  'back.diamond': 'Diamante',
  'back.fan': 'Leque',
  'back.ornate': 'Arabesco',
  'back.checker': 'Xadrez',
  'back.guilloche': 'Guilloché',
  'back.deco': 'Art Déco',
  'back.pinstripe': 'Risca de Giz',
  'back.honeycomb': 'Colmeia',
  'back.quatrefoil': 'Quadrifólio',
  'back.stars': 'Estrelado',
  'back.plain': 'Cassino Liso',
  'backc.vermelho': 'Vermelho Cassino',
  'backc.azul': 'Azul Cassino',
  'backc.bordo': 'Bordô',
  'backc.marinho': 'Marinho',
  'backc.esmeralda': 'Esmeralda',
  'backc.petroleo': 'Petróleo',
  'backc.roxo': 'Roxo',
  'backc.rosa': 'Rosa',
  'backc.cobre': 'Cobre',
  'backc.dourado': 'Dourado',
  'backc.grafite': 'Grafite',
  'backc.preto': 'Preto',
  'settings.lang': 'Idioma',
  'settings.reset': 'Zerar saldo',
  'settings.resetConfirm': 'Toque de novo para confirmar',
  'rules.title': 'REGRAS · {game}',
  'rules.general':
    '<p>Escolha um modo na tela inicial. Cada duelo é jogado com duas pilhas de fichas que só existem durante ele: ganhe todas as fichas do rival para vencer. Toque nas fichas para apostar e use os botões grandes para jogar; a engrenagem abre os ajustes.</p><p>Todas as fichas são fictícias.</p>',
  'credits.title': 'CRÉDITOS',
  'game.trump21.tag': 'Duelo até 21 com Trick Cards',
};

let lang: Lang = 'en';
const extra: Record<Lang, Record<string, string>> = { en: {}, pt: {} };

export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en';
}

export const getLang = () => lang;

/** Registers strings owned by a game module (keeps this file from growing forever). */
export function addStrings(en: Record<string, string>, pt: Record<string, string>) {
  Object.assign(extra.en, en);
  Object.assign(extra.pt, pt);
}

export function t(key: string, vars?: Record<string, string | number>): string {
  let s: string =
    (lang === 'pt' ? (extra.pt[key] ?? (PT as Record<string, string>)[key]) : undefined) ??
    extra.en[key] ??
    (EN as Record<string, string>)[key] ??
    key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** A string in English, whatever the language (the main menu always speaks English). */
export function tEn(key: string, vars?: Record<string, string | number>): string {
  let s: string = extra.en[key] ?? (EN as Record<string, string>)[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export const locale = () => (lang === 'pt' ? 'pt-BR' : 'en-US');
