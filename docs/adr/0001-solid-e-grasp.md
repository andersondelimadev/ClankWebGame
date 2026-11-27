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
| 3 | Três campos de pendência; cada novo tipo mudava motor, servidor e cliente | OCP, Variações protegidas | R1 (motor) e R2 (servidor e protocolo) | **resolvido**: um campo `pendingJson` com os tipos do motor (aula 11) |
| 4 | `ClankRoom.ts` (cerca de 610 linhas) misturava transporte, sincronização, IA do bot e códigos de sala; agora é um controlador de 149 linhas | SRP, Controlador | R2 | **resolvido** (aula 11) |
| 5 | A interface decide os avisos lendo o texto em português do log | Baixo acoplamento, DIP | fase Zustand (eventos tipados) | aberto |
| 6 | `App.tsx` e `GameScreen.tsx` se importam mutuamente | Baixo acoplamento | fase Storybook | aberto |
| 7 | `GameScreen.tsx` (cerca de 1.060 linhas) | SRP | fases Zustand e Storybook | aberto |
| 8 | `buyMarketItem` ramificava por tipo de item | OCP | R1 | **resolvido** (`market.ts`) |
| 9 | Bug: um id de item desconhecido enviado pelo cliente compra uma coroa | Validação de entrada | correção própria | aberto |
| 10 | A regra de desempate está repetida na tela final (`App.tsx`) e em `scoring.ts` | Especialista na informação | R4 | aberto |
| 11 | Bug: comprar o Invoker of the Ancients concede teleporte sem jogar a carta | Regra do jogo | correção própria | aberto |
| 12 | Bug grave: jogador nocauteado no próprio turno travava a partida | Regra do jogo | correção própria | **resolvido** (aula 07) |
| 13 | Bug: o motor permite atravessar túnel com monstro mesmo que o dano complete a trilha de vida (o manual proíbe); quem cai assim ainda recebe os efeitos e tokens da sala de destino | Regra do jogo | correção própria | aberto |
| 14 | Bug (relatado em playtest em 08/2026): as 5 gemas compram a carta ao serem **adquiridas**; na carta, isso é efeito ao **jogar**, e adquirir dá só +2 Clank! | Regra do jogo | correção própria | **resolvido** (aula 09) |
| 15 | O Olho de Dragão vale 10 pontos com um token de Mastery; não modelado (hoje vale 0) | Regra do jogo | correção própria | aberto |
| 16 | `types.ts` reúne tipos de vários assuntos | Alta coesão | quando um assunto precisar mudar | aberto |
| 17 | Bug: o bot anda sempre pelo primeiro túnel que consegue pagar e fica indo e voltando perto da Entrada; não busca artefato e quase nunca termina a partida (37 de 40 simulações só de bots) | Qualidade do bot | correção própria | aberto |

Observação: `GameScreen.tsx` contém um caractere nulo no texto, e algumas ferramentas o tratam
como binário. Corrigir junto com o item 7.

## Consequências

- Mais arquivos e alguma indireção.
- Refatorações precisam de testes; servidor e cliente ainda não têm, o que torna os itens 4 a 7
  mais arriscados até a fase de pipeline.
