# Trickster Blackjack

A portrait, mobile-first 3D card game made with **three.js**: **Trump 21**, a duel to 21 against the dealer with an eleven-card deck and **Trick Cards** that bend the rules. Rich card animations, chips that fly and stack, and a big video-poker style HUD.

> **Play chips only.** There is no real money, no real-money gambling and nothing to buy. Chips have no cash value. "Trickster Blackjack" and Trump 21 are original names, not affiliated with any real casino or game.

**▶ Play it in the browser: https://felipeaguiarcode.github.io/trickster-blackjack/** (GitHub Pages; on a computer it shows in a portrait frame).

Trickster Blackjack is a fork of [Villa Lago Casino](https://github.com/felipeAguiarCode/villa-lago-casino) that keeps only its Trump 21 table. The card backs and the deck box carry no logo.

## Modes

The main menu (always in English, whatever the language set) is laid out like a game app's home: the brand on top with the gear and the menu, the Trickster Run as a big featured banner (continue where you stopped, your record), the Free Battle and the Achievements as two cards, a rail of every Trick Card (found ones lit, the rest locked) filtered by rarity with a way into the Museum, and a bottom bar with every page. It opens four modes. There is no lasting bankroll: every duel is played for two stacks that only exist during it.

The look is black and gold: charcoal walls with a faint gold damask (an original ogee pattern), panels with a fine gold hairline and rounded corners, titles in a soft gold gradient (Barlow Condensed), pill buttons (solid gold for the main action, such as Hit, Deal or Play; black with a gold rim for the others, such as Stand or Clear) and round black buttons with gold icons. On the home, each option sits on its own casino felt with a double gold line printed inside it, a faint diamond lattice and a pool of light: red for the Trickster Run, green for the Free Battle, blue for the Achievements. The Play button is a gold pill with a black, sunken arrow button and a glint sweeping across it. At the table the felts are a deeper shade of their colour and the rail is black leather with a gold trim.

- **Trickster Run** (roguelite): climb the ten halls of the casino, from The Lounge to The Joker's Court. Every world is three tables: the First Table, the Second Table and the Royal Table (its boss); the ordinary tables are numbered across the run, Table 01 to Table 20, so a run is 30 confrontations, and beating The Joker on the tenth Royal Table wins it. Before a run you choose its deck on a floating, turning deck box (arrows or a swipe show the next ones, from the easiest on the left), each in its own colour and wearing its own back at your tables; below it the picker spells out how the deck affects your bankroll, your Trick Cards, the rival and the table: the Normal Deck first (the one the picker opens on: no effects, the vanilla game, every table starting you with as many chips as the rival); every other deck changes all four at once, each in its own combination: the Vault Deck (Easy: your bankroll carries over from 5,000; you hold four Trick Cards, the rivals six; the minimum bet is doubled), the Roulette Deck (Challenging: a quarter more chips than the rival; a hit turns up a bonus card 35% of the time; the rival plays one more a turn; the Lucky Roulette every round), the Tight Deck (Hard: half again the chips; you hold three Trick Cards, from four choices after a table; the rival gets one extra a round; Trick Cards one rarity higher for both) and the Rival's Deck (Very Hard: a fifth fewer chips; you hold seven Trick Cards, the rivals ten; ties go to the rival). A Royal Table makes an entrance: the boss laughs (a deep villain's "bwa-ha-ha", synthesized: every boss has a voice of its own, from The Guardian's slow, deep "bwo-ho-ho" and The Oracle's hollow, echoing "hu-hu" to The Joker's climbing cackle, and no two laughs are quite alike), and instead of an ordinary cardistry routine the deck wakes as beasts of cards in the boss's own colours, one of six flights drawn every time (never the last boss's): twin dragons chasing each other round a great figure of eight, one great serpent sweeping from side to side up the table and down it, a three-headed hydra lunging at the table's edges, a whirlwind of four dragons that wrenches round the other way, two serpents twined round each other, or a cobra that rears up, sways and strikes down the table at you, twice. Their bodies ripple, their scales flash face up, embers stream from their glowing heads, and when they strike the table jolts, the screen flashes and sparks burst from the heads (a serpent hisses); then they coil back into one deck. As they dive in, the scene freezes into grey and the boss's title card strikes, a red brush stroke with the boss's name on it, who the boss is sliding in under the name on a black plate (Host of The Lounge, Sentinel of The Silver Room, Enforcer of The Crimson Room, Seer of The Emerald Club, Treasurer of The Golden Hall, Shadow of The Obsidian Club, Lawmaker of The Sapphire Suite, Champion of The Platinum Club, Sovereign of The Diamond Palace, King of The Joker's Court) and, stamped under it all, the Trickster Table's condition. Every table won opens a booster pack. After an ordinary table you choose one of three packs, each of one category (its symbol on the front, in fine white lines; the categories drawn at random), holding Trick Cards of that category from Common to Rare; a Royal Table leaves a pack of high-rarity cards. Swipe across its top and it tears open in a burst of light, its Trick Cards (a Royal Table's Rare or better, likelier Epic and Legendary in later worlds) rise out and turn over one by one in their rarity's light, and the one you pick flies into your hand and locks into its slot (with a full hand you first discard one of yours, which burns away). The sparks are drawn on a canvas and the sounds synthesized: no new assets. Chips are the only resource; each world has a base bet (50 in World 01 up to 1,000 in World 10, the least a round is played for), and a rival brings 5, 7 or 10 base bets (the Royal Table). A table is won when you take all of the rival's chips; lose all of yours and the run is over. The rivals grow harder world by world (Beginner to Nightmare): the rarest Trick Card dealt at their tables rises from Common to Legendary (a table condition that holds for you and the rival alike, rewards included: the card you pick keeps to the next table's rarest), their cards lean to their world's specialty (basic manipulation, defense, attacks, information, bets, theft, rule changes, combinations, high impact, everything), and they play bolder, read the deck and chain cards. The ten bosses are The Gentleman, The Guardian, The Butcher, The Oracle, The Banker, The Phantom, The Architect, The Grandmaster, The Monarch and The Joker. Winning a run opens the next of eight Stakes (Bronze, Silver, Gold, Platinum, Diamond, Obsidian, Royal, Joker's), each harder and keeping everything of the ones below it. Every number lives in `src/games/trump21/progression.ts`, ready for playtests. A run starts with no Trick Cards: each side gets one every round, and a hit may turn up a bonus one. The ones you don't play are kept and go on with you to the next table, five at most (each rival starts his table afresh). Win and three Trick Cards are dealt face up, as real cards, to be remembered; then they turn over and are shuffled on the table like a street dealer's cards, and you pick one face down: it joins your hand and the others turn over to show what they were (with a full hand they are only shown); lose your stack and the run is over for good: the next run starts from scratch at Table 01 with your starting bankroll, every table locked again, new boss conditions and an empty hand (the Trick Cards you carried are lost), and only your best stage is kept as your record (with the Museum and the Achievements). While a round is played the saved run already counts its wager as lost, so closing or reloading the page mid-round never undoes a bad round. Stages are chosen on the world's stage select, one banner per stage (the rival, the stacks, cleared or locked); tap the lit one to play it. Every Royal Table is a **Trickster Table**: the table itself plays a trick, a random effect or condition shown on its banner before the fight. Every new run draws the whole lineup at its start, an effect for each of the ten bosses: no two bosses of a run share one, and no boss gets the effect it had in the run before, so every run meets its bosses under new conditions (within a run a boss keeps its effect, however many times it is fought). The Trickster Table effects: Blind Table (every card face down), Short Hands (three Trick Cards at most), Hidden Rival (the rival's cards stay hidden), Counted Moves (three moves a round), Sealed Deck (no new Trick Cards), Low Line (the target starts at 17), Rival's Favor (ties go to the rival), Two Decks and Three Decks (22 or 33 cards, every number two or three times), Dark Draw (after the deal every card either side draws comes face down until the end of the round), Lucky Roulette (after every deal a slot machine lands on a Trick Card effect, then a roulette wheel decides whether it works for you or for the rival) and Pure Deck (only one rarity or category of Trick Cards is dealt, to you and to the rival, drawn at random: Common, Uncommon, Rare, Epic, Legendary, Attack, Manipulation, Rule Breaker, Utility or Recovery; the rival may then play any card that works the same for either side, judging each by trying it on a copy of the table). The two stage rivals of every world are drawn for each run too, so no two runs are alike. The rivals grow bolder world by world.
- **Trickster Blackjack** (Free Battle): one duel against a rival drawn at random, both with a stack of 3,000–5,000 chips; take all of the rival's chips to win.
- **Museum**: every Trick Card you have played, with the share of the collection you know; tap a card to see it up close. Play every one of them to complete it.
- **Achievements**: 25 of them, in bronze, silver, gold and platinum. Each one unlocks with an "Achievement unlocked" notice and its own chime (original, synthesized).

## Trump 21

- One deck of eleven cards, **1 to 11**. Get closer to the target than the dealer without going over; the target starts at 21.
- A win pays 1:1; when both bust, the lower total wins. **A tie is a push**: nobody wins and every bet comes back to its owner (only Rival's Favor, the Rival's Deck and High Roller hand ties to the rival).
- **150 Trick Cards** change the target, the draws and the stakes. Each has:
  - a **rarity**, its colour, which sets how often it is dealt: of the cards dealt, 45% are Common (grey), 30% Uncommon (green), 15% Rare (blue), 8% Epic (purple) and 2% Legendary (gold);
  - a **category**, the badge in its corner, which tells what it is for: Attack, Defense, Manipulation, Betting, Intelligence, Rule Breaker, Utility or Recovery. Each has its symbol, drawn in fine lines with a small diamond in every one: a sword, a shield, the trickster's wand, a casino chip, an eye under three rays, the diamond cracked in two, two fanned cards and a circle turning back. The codex in the rules lists the cards by category.
- Among them:
  - target cards for 17, 18, 19, 20, 21, 22, 23, 24, 25, 27 and 29;
  - **the third wave, ten per category**, each at a rarity that fits its strength (in every category the ten climb from Common to one Legendary):
    - Attack: Chill, Dead Weight, Snipe, Trip Wire, Anchor, Stun, Swipe, Sap, Hex, Checkmate;
    - Defense: Brace, Grip, Padding, Veil, Sentinel, Thorns, Ward, Sanctum, Aegis, Bastion;
    - Manipulation: Plus One, Flip, Step Up, Step Down, Middle Card, Exchange, Best of Two, Sculpt, Alchemy, Rewrite;
    - Betting: Sweetener, Safety Net, Insurance, Natural, Photo Finish, Underdog, High Roller, Lucky Seven, Gold Rush, Mother Lode;
    - Intelligence: Tell, Read, Tally, Sniff, X-Ray, Forecast, Deep Scout, Insight, Clairvoyance, Omniscience;
    - Rule Breaker: Card Cap, Short Deck, Raise Two, Drop Two, Ace High, Soft Line, Ceasefire, Line 25, Low Wins, Tailor-Made;
    - Utility: Recycle, Barter, Cache, Reroll, Salvage, Forge, Duplicate, Treasure, Vault, Mastermind;
    - Recovery: Shave, Shed, Thaw, Trim, Soft Landing, Cushion, Rescue, Saving Throw, Rollback, Lifeline;
  - Lighten, Heist, Gift, Overload, Rewind;
  - Barrier (blocks an attack), Bullseye (3:1 right on the target), Reinforce;
  - **Disarm** (Uncommon: discard a random Trick Card of your opponent), **Forced Hit** (Uncommon: your opponent must draw a card), **Pickpocket** (Rare: steal a random Trick Card of your opponent);
  - **Safe Exit** (Rare: leave the round at once and lose only half your bet);
  - **Low Swap / High Swap** (your lowest or highest card for the dealer's);
  - **Hand Swap** (the whole hands change places);
  - **Redeal** (both hands back into the deck and dealt again, one card each in turn);
  - the second wave, one or more in every category: Restock, Windfall, Trade, Copycat (Utility); Count, Scout (Intelligence); Raise / Lower the Bar, Wild Target, Sudden Death (Rule Breaker); Lock, Mirror, Immunity (Defense); Jinx, Purge (Attack); Bust Bounty, Jackpot (Betting); Undo, Mulligan (Recovery);
  - **Slot Machine** (Epic): both hands go back and a slot machine spins new hands of the same size, one 3D reel per card, for you and the rival.
- Every Trick Card you receive (the round's, a bonus, one a Trick Card brings or takes from the rival) comes to the middle of the screen and turns over in a burst of light in its rarity's colour, rays turning behind it, with its name, rarity, category and what it does under it. It stays there, glowing, until you **tap the screen**; then it flies into its slot in your hand.
- A hand holds up to **five Trick Cards** (the run's decks change that). One that arrives when the hand is full shows the same way, marked "hand full", and the tap discards it.
- About one hit in five turns up a **bonus Trick Card** instead of the card. It is shown like any new one, the turn stays yours and the next hit is a sure card.
- **Press and hold** a Trick Card to read what it does; a tap plays it.

The table opens with a cardistry show picked at random, never the same one twice in a row, played with the game's own number cards (one to eleven, over and over). Cards are dealt from a sealed deck box with gold-foil print. Motion is physically modelled: cards fly low, land and slide on the felt with friction, and turn over by rolling on one edge; chips fly on ballistic arcs, bounce and wobble flat like coins. The top bar holds the duel's stack on the left (only during a duel) and the settings gear and the menu (☰) on the right; there are no levels and no lasting bankroll.

**Card backs:** twelve original patterns in the styles of classic casino decks, in twelve colours; each of the run's decks wears its own (the Free Battle, the default one). None carries a logo, a brand or a name (`src/table/cardBacks.ts`).

Text is in English by default with Portuguese available in the settings. The settings panel (the gear) has a charcoal title band and a round close button, big buttons for How to Play, Language and Card Back (the last two open a page inside the panel), switches for Sound and HD Graphics, the volume and the animation speed, and below them the credits, the play-chips and privacy notes and the version.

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

Trickster Blackjack é um jogo de cartas 3D para celular em pé, feito com three.js. Ele é um fork do Villa Lago Casino e mantém só a mesa **Trump 21**: um duelo até 21 contra o dealer com um baralho de 1 a 11 e 150 Trick Cards (dez novas por categoria na terceira leva). Tem a Jornada Trickster (roguelite com mundos de duas fases e um chefe na terceira batalha), o Museu das Trick Cards e 25 conquistas. Os versos têm 12 padrões e 12 cores. O verso das cartas e o estojo do baralho não têm logo.

O jogo usa somente fichas fictícias, sem dinheiro real. Jogue no navegador em https://felipeaguiarcode.github.io/trickster-blackjack/ ou rode com `npm install` e `npm run dev`.
