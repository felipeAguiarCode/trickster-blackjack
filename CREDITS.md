# Trickster Blackjack — créditos

Jogo com **fichas fictícias**: sem dinheiro real, apostas reais ou compras (aviso exibido na abertura).
"Trickster Blackjack" e Trump 21 são nomes originais, sem relação com cassinos ou jogos reais. Este projeto é um fork do Villa Lago Casino que mantém só o Trump 21.

| Asset | Autor / fonte | Licença | Onde fica |
|---|---|---|---|
| Casino Audio (cartas, fichas, embaralhar) | Kenney — https://kenney.nl/assets/casino-audio | CC0 | `public/assets/sfx/` (convertidos de OGG para WAV mono 22 kHz) |
| Felt Backgrounds (feltro cinza) | jbp4444 — https://opengameart.org/content/felt-backgrounds | CC0 | `public/assets/felt/felt_grey_1k.jpg` (reduzido para 1024 px) |
| English pattern playing cards (J, Q, K) | Dmitry Fomin — Wikimedia Commons | CC0 | `public/assets/cards/court/` (miniaturas 500 px, convertidas para JPEG; aparecem no show de embaralhamento) |
| Cinzel | Natanael Gama (via @fontsource) | SIL OFL 1.1 | títulos, mesa |
| Barlow Condensed | Jeremy Tribby (via @fontsource) | SIL OFL 1.1 | HUD, índices das cartas |
| three.js | three.js authors | MIT | renderização 3D |
| GSAP | GreenSock / Webflow | Standard "No Charge" License | animações |
| Retrato do The Gentleman (pintura vintage) | imagem fornecida pelo dono do projeto | uso autorizado pelo dono do projeto | `public/assets/bosses/gentleman.jpg` (recorte do rosto, 512 px; aparece no disco do chefe da Royal Table do Mundo 01) |

Splash "Made with CARD ENGINE": logo e animação originais, feitos para o jogo (não usa marca de nenhuma engine real).

Trump 21 é um modo de blackjack original, inspirado na mecânica de "blackjack com trunfos". O baralho vai de 1 a 11, e as Trick Cards têm nomes, efeitos e arte próprios. Não usa personagens, nomes, arte ou marca de nenhum jogo existente.
- Os ícones das Trick Cards, como as setas das trocas, o baralho do Redistribuir e a porta da Saída Segura, e os ícones das oito categorias foram desenhados em SVG no código.
- Os desenhos das 80 Trick Cards da terceira leva (ampulheta, âncora, mira, caveira, rei do xadrez, sol, alfinete, cortina, espinhos, capela, bandeira branca, boia, e as cartas, escudos, fichas e olhos com marca) também foram desenhados em SVG no código.
- O som da Trick Card bônus é sintetizado com WebAudio.

Criados para o jogo, sem assets externos:
- as cartas numeradas do Trump 21 e o layout delas;
- os índices, os naipes e os ases;
- os versos das cartas: doze padrões originais no estilo dos baralhos clássicos de cassino, em doze cores, todos **sem logo**, sem marca e sem nome (não copiam a arte de nenhum baralho real);
- o estojo do baralho, também sem logo;
- o menu principal (banner da Jornada com as cartas 3, 7 e 11, a coroa e as fichas, os cards, a vitrine de Trick Cards e a barra de navegação), em HTML/CSS;
- as Trick Cards, as fichas, as impressões da mesa e os ícones da HUD;
- a slot machine da Trick Card Slot Machine (gabinete, rolos 3D e alavanca em HTML/CSS) e a seleção de fases da Jornada (banners de feltro com as cartas do Trump 21 e o retrato do rival);
- a Lucky Roulette (os rolos de Trick Cards e a roleta em SVG, com ponteiro e pinos), sem assets externos;
- os sons sintetizados (vitória, empate, derrota, conquista, a alavanca e os rolos da slot machine, o clique da roleta, a entrada do chefe).
