# ADR 0001: SOLID e GRASP como requisito

- **Data:** 27/11/2026
- **Status:** aceito

## Contexto

O projeto vai ganhar serviços em outras linguagens e serve de portfólio. O código atual cresceu
corrigindo bugs de playtest e concentrou responsabilidades.

## Decisão

Seguir as regras de `CLAUDE.md`. O código existente é refatorado aos poucos, sempre protegido
por testes, junto com a fase que mexer nele. Não haverá reescrita geral.

## Diagnóstico inicial

| # | Problema | Princípio | Quando resolver | Estado |
|---|---|---|---|---|
| 1 | Cartas tratadas por `id` dentro do motor | OCP, Polimorfismo | agora | **resolvido** |
| 2 | `GameEngine` tinha cerca de 1.070 linhas e todas as regras; agora é um controlador de 473 linhas | SRP, Alta coesão | R1 | **resolvido** (aula 10) |
| 3 | Três campos de pendência; cada novo tipo mudava motor, servidor e cliente | OCP, Variações protegidas | R1, R2 e R4 | **resolvido**: um campo `pendingJson` com os tipos do motor (aulas 11 e 14) |
| 4 | `ClankRoom.ts` (cerca de 610 linhas) misturava transporte, sincronização, IA do bot e códigos de sala; agora é um controlador de 149 linhas | SRP, Controlador | R2 | **resolvido** (aula 11) |
| 5 | A interface decidia os avisos lendo o texto em português do registro | Baixo acoplamento, DIP | R4 | **resolvido**: `notices/noticeRules.ts` lê os eventos (aula 14) |
| 6 | `App.tsx` e `GameScreen.tsx` se importavam mutuamente | Baixo acoplamento | R4 | **resolvido** (aula 14) |
| 7 | `GameScreen.tsx` (cerca de 1.060 linhas); agora tem 163, com 22 componentes próprios | SRP | R4 | **resolvido** (aula 14) |
| 8 | `buyMarketItem` ramificava por tipo de item | OCP | R1 | **resolvido** (`market.ts`) |
| 9 | Bug: um id de item desconhecido enviado pelo cliente comprava uma coroa; havia falhas parecidas em outras mensagens (posição da Masmorra, escolha e Reserva) | Validação de entrada | correção própria | **resolvido** (aula 18) |
| 10 | A regra de desempate estava repetida na tela final e em `scoring.ts` | Especialista na informação | R4 | **resolvido**: `compareStandings` no motor |
| 11 | Bug: comprar o Invoker of the Ancients (ou a Varinha de Retorno com artefato) concedia teleporte sem jogar a carta | Regra do jogo | correção própria | **resolvido** (aula 18) |
| 12 | Bug grave: jogador nocauteado no próprio turno travava a partida | Regra do jogo | correção própria | **resolvido** (aula 07) |
| 13 | Bug: o motor permitia atravessar túnel com monstro mesmo que o dano completasse a trilha de vida (o manual proíbe) | Regra do jogo | correção própria | **resolvido** (aula 18) |
| 14 | Bug (relatado em playtest em 08/2026): as 5 gemas compram a carta ao serem **adquiridas**; na carta, isso é efeito ao **jogar**, e adquirir dá só +2 Clank! | Regra do jogo | correção própria | **resolvido** (aula 09) |
| 15 | O Olho de Dragão vale 10 pontos com um token de Mastery; não era modelado (valia 0) | Regra do jogo | correção própria | **resolvido**: `endGameBonus` com a condição `hasMastery` (aula 18) |
| 16 | `types.ts` reúne tipos de vários assuntos | Alta coesão | quando um assunto precisar mudar | aberto |
| 17 | Bug: o bot andava sempre pelo primeiro túnel que conseguia pagar, não buscava artefato e quase nunca terminava a partida | Qualidade do bot | correção própria | **resolvido** (`botRoute.ts`, aula 12) |
| 18 | Bug: uma faixa invisível e o botão "Sair da Masmorra!" cobriam o topo do mapa; a Entrada e o primeiro corredor não recebiam cliques | Uso | correção própria | **resolvido** (aula 14) |
| 19 | Em telas de 390 pixels os nomes dos recursos (Skill, Swords, Boots, Gold) se sobrepunham | Uso | correção própria | **resolvido** (aula 17) |
| 20 | Bug: o selo "Comprada!" ou "Derrotado!" aparecia sobre a carta que entrava, não sobre a que saía | Fidelidade | correção própria | **resolvido** (aula 17) |
| 21 | O manual diz que, sem cubos no suprimento pessoal, não se pode tomar dano atravessando túnel; o motor não modela o suprimento de cubos | Regra do jogo | correção própria | aberto |
| 22 | Quem abandonava a partida a travava na própria vez | Uso | correção própria | **resolvido** (aula 20) |
| 23 | 25 cartas com efeito incompleto e 6 com dados errados | Regra do jogo | correção própria | **resolvido** (aula 20) |
| 24 | A Masmorra era reposta a cada compra, com um ataque por carta revelada | Regra do jogo | correção própria | **resolvido** (aula 20) |
| 25 | Poções deveriam ser guardadas para usar depois (agem na hora) e o Segredo Fonte Mágica não existe | Regra do jogo | correção própria | aberto |
| 26 | Quem entra com a partida em andamento ganha um assento que não joga | Uso | correção própria | aberto |
| 27 | A dica de uma carta fica presa na tela depois que a carta é jogada; "Terminar Turno" aparece cortado no computador | Uso | correção própria | aberto |
| 28 | Nocauteado nas Profundezas, ou só com coroa, podia ser anunciado vencedor | Regra do jogo | correção própria | **resolvido** (aula 21) |
| 29 | O aviso do dragão repetia nomes, não dizia quanto cada um sofreu e a legenda omitia feridos | Fidelidade | correção própria | **resolvido** (aula 21) |
| 30 | Textos misturavam inglês, nomes de funções e códigos de sala | Uso | correção própria | **resolvido** (aula 21) |

Observação: `GameScreen.tsx` contém um caractere nulo no texto, e algumas ferramentas o tratam
como binário. Corrigir junto com o item 7.

## Consequências

- Mais arquivos e alguma indireção.
- Refatorações precisam de testes; servidor e cliente ainda não têm, o que torna os itens 4 a 7
  mais arriscados até a fase de pipeline.
