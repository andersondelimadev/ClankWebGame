# Aula 09: a correção das gemas

## O bug

Adquirir uma gema comprava uma carta na hora, e jogar a gema não fazia nada. A arte das cinco
cartas separa os dois momentos:

| Parte da carta | Momento | Campo no código |
|---|---|---|
| Texto central: "Draw a card" | Ao jogar | `playEffects: { drawCards: 1 }` |
| Faixa de baixo: "ACQUIRE +2 Clank!" | Ao adquirir | `acquireEffects: { clank: 2 }` |

## Por que bastou mudar dados

Depois da refatoração, a carta declara o que faz e o motor só executa. A correção não tocou em
nenhuma linha de lógica: é o aberto/fechado rendendo juros.

## Teste parametrizado

`describe.each(GEMS)` roda os mesmos três testes nas cinco gemas: 15 casos, que falharam
antes e passam depois.

## Conferindo o alcance da mudança

Antes de corrigir, anotamos em quais partidas simuladas alguém comprava uma gema. Depois,
comparamos os retratos:

| 80 partidas | |
|---|---|
| Com compra de gema | 70 |
| Que mudaram | 70 |
| Mudaram sem comprar gema | 0 |

Se uma partida sem gema tivesse mudado, haveria um efeito colateral.

## Lição

A "fonte da verdade" de uma regra é a carta ou o manual, não o código nem a memória de quem
programou. Um relato de jogador merece uma conferência na fonte antes da resposta.

Ficou de fora: o Olho de Dragão vale 10 pontos com um token de Mastery, e isso ainda não está
modelado.

## Exercícios

1. Escreva um teste em que a gema é jogada com o monte de compra vazio e o descarte cheio.
2. Liste o que seria preciso para os 10 pontos do Olho de Dragão. Qual módulo mudaria?
