# Trickster Blackjack

A portrait, mobile-first 3D card game made with **three.js**: **Trump 21**, a duel to 21 against the dealer with an eleven-card deck and **Trick Cards** that bend the rules. Rich card animations, chips that fly and stack, and a big video-poker style HUD.

> **Play chips only.** There is no real money, no real-money gambling and nothing to buy. Chips have no cash value. "Trickster Blackjack" and Trump 21 are original names, not affiliated with any real casino or game.

**▶ Play it in the browser: https://felipeaguiarcode.github.io/trickster-blackjack/** (GitHub Pages; on a computer it shows in a portrait frame).

Trickster Blackjack is a fork of [Villa Lago Casino](https://github.com/felipeAguiarCode/villa-lago-casino) that keeps only its Trump 21 table. The card backs and the deck box carry no logo.

## Trump 21

- One deck of eleven cards, **1 to 11**. Get closer to the target than the dealer without going over; the target starts at 21.
- **69 Trick Cards** change the target, the draws and the stakes. Each has:
  - a **rarity**, its colour, which sets how often it is dealt: of the cards dealt, 45% are Common (grey), 30% Uncommon (green), 15% Rare (blue), 8% Epic (purple) and 2% Legendary (gold);
  - a **category**, the badge in its corner, which tells what it is for: Attack, Defense, Manipulation, Betting, Intelligence, Rule Breaker, Utility or Recovery. The codex in the rules lists the cards by category.
- Among them:
  - target cards for 17, 18, 19, 20, 21, 22, 23, 24, 27 and 29;
  - Lighten, Heist, Gift, Overload, Rewind;
  - Barrier (blocks an attack), Bullseye (3:1 right on the target), Reinforce;
  - **Disarm** (Uncommon: discard a random Trick Card of your opponent), **Forced Hit** (Uncommon: your opponent must draw a card), **Pickpocket** (Rare: steal a random Trick Card of your opponent);
  - **Safe Exit** (Rare: leave the round at once and lose only half your bet);
  - **Low Swap / High Swap** (your lowest or highest card for the dealer's);
  - **Hand Swap** (the whole hands change places);
  - **Redeal** (both hands back into the deck and dealt again, one card each in turn);
  - the second wave, one or more in every category: Restock, Windfall, Trade, Copycat (Utility); Count, Scout (Intelligence); Raise / Lower the Bar, Wild Target, Sudden Death (Rule Breaker); Lock, Mirror, Immunity (Defense); Jinx, Purge (Attack); Bust Bounty, Jackpot (Betting); Undo, Mulligan (Recovery).
- A hand holds up to **seven Trick Cards**. One that arrives when the hand is full shows on screen and is discarded.
- About one hit in five turns up a **bonus Trick Card** instead of the card. It flies out of the deck with its own sound, the turn stays yours and the next hit is a sure card.
- **Press and hold** a Trick Card to read what it does; a tap plays it.

The table opens with a cardistry show picked at random, never the same one twice in a row. Cards are dealt from a sealed deck box with gold-foil print. Motion is physically modelled: cards fly low, land and slide on the felt with friction, and turn over by rolling on one edge; chips fly on ballistic arcs, bounce and wobble flat like coins. The top bar holds the bankroll on the left and the settings gear and the menu (☰) on the right; there are no levels.

**Card backs:** twelve original patterns in the styles of classic casino decks (Lake, Diamond, Fan, Ornate, Checker, Guilloché, Art Deco, Pinstripe, Honeycomb, Quatrefoil, Starlight, Casino Plain), each in any of twelve colours, picked in the settings. None carries a logo, a brand or a name (`src/table/cardBacks.ts`).

Text is in English by default with Portuguese available in the settings.

## Run

```bash
npm install
npm run dev            # http://127.0.0.1:5173
npm run dev -- --host  # open from a phone on the same network
npm run test           # Trump 21 rule tests
npm run build          # static site in dist/
```

`.github/workflows/pages.yml` builds the site and publishes it on GitHub Pages on every push to `main`.

## Tech

Vite · TypeScript · three.js · GSAP · Vitest. The rules are a pure TypeScript module (`src/games/trump21/rules.ts`) with tests; the view (`src/games/trump21/view.ts`) animates its events.

## Credits

All third-party assets are CC0 or open licensed; see [CREDITS.md](CREDITS.md). They are Kenney *Casino Audio* (CC0), *Felt Backgrounds* by jbp4444 (CC0), English pattern court cards by Dmitry Fomin (CC0), Cinzel and Barlow Condensed (SIL OFL), three.js (MIT) and GSAP.

---

### Português

Trickster Blackjack é um jogo de cartas 3D para celular em pé, feito com three.js. Ele é um fork do Villa Lago Casino e mantém só a mesa **Trump 21**: um duelo até 21 contra o dealer com um baralho de 1 a 11 e 69 Trick Cards. Os versos têm 12 padrões e 12 cores. O verso das cartas e o estojo do baralho não têm logo.

O jogo usa somente fichas fictícias, sem dinheiro real. Jogue no navegador em https://felipeaguiarcode.github.io/trickster-blackjack/ ou rode com `npm install` e `npm run dev`.
