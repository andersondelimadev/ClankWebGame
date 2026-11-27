# Aula 08: cartas (R1, passo 6)

## A divisão

| Arquivo | Responde a |
|---|---|
| `effects.ts` | O que cada efeito faz com o jogador? |
| `acquisition.ts` | O que se paga por uma carta, onde, e para onde ela vai? |
| `dungeonRow.ts` | O que está à mostra e como se repõe? |
| `game.ts` | Coordena a jogada |

## Tabelas no lugar de condicionais

```ts
const APPLIERS: Record<keyof CardEffects, Applier> = { skill: ..., clank: applyClank, ... };
const ACQUISITIONS: Record<CardKind, Acquisition> = { monster: ..., device: ..., ... };
```

`Record<Chave, ...>` obriga a cobrir **todas** as chaves: um efeito ou tipo de carta novo não
compila sem a sua regra. É o OCP com o compilador conferindo.

Antes, comprar, lutar e pegar da Reserva repetiam "validar, cobrar, registrar, aplicar" três
vezes. Agora os três passam por `payForCard` e `gainCard`.

## A resposta do exercício do Clank!

Não há evento quando o Clank! **não muda**: remover estando em zero, ou ganhar Clank! anulado
por um crédito anterior. Animar algo que não aconteceu confunde o jogador. Há teste para isso.

O Clank! que sai no ataque do dragão não gera `clankChanged`: já está em `dragonAttacked`.

## Um erro que a refatoração expôs

Gemas têm `acquireEffects: { clank: 2, drawCards: 1 }`. A carta diz outra coisa: "Draw a card"
é o efeito ao jogar, e "ACQUIRE +2 Clank!" é o de adquirir. Um playtest já tinha apontado isso e
foi descartado sem olhar a carta. Lição: quando o jogador relata uma regra, conferir a fonte.

## Exercícios

1. Adicione um efeito fictício `points` a `CardEffects`. O que o compilador reclama? Desfaça.
2. Escreva o teste do comportamento correto da Esmeralda. Ele deve falhar hoje.

## Perguntas para se testar

- O que `Record<CardKind, Acquisition>` garante que um `switch` sem `default` também garantiria?
- Por que `payForCard` não coloca a carta na pilha?
