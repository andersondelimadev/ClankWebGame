# Aula 04: refatorando o motor (R1, passos 1 a 3)

Método de cada passo: **testes verdes → mudar a estrutura → testes verdes e retrato intacto**.

## Passo 1: três campos viram uma união discriminada

Antes, o estado tinha `pendingChoice`, `pendingTeleport` e `pendingDiscardChoice`. Nada impedia
dois ao mesmo tempo, e o bloqueio era um `if` para cada um.

```ts
type PendingAction = PendingChoice | PendingTeleport | PendingDiscardChoice; // cada um tem `type`
pending: PendingAction | null;
```

- **Estado impossível deixou de existir:** só cabe uma pendência.
- **O compilador trabalha por você:** `Record<PendingType, PendingRule>` não compila se um tipo
  novo ficar sem regra.
- **DRY:** a guarda repetida nos três métodos `resolve...` virou `requirePending`.

Há um limite: uma carta futura que gere duas pendências lançaria erro. Um teste em
`cards.test.ts` impede cadastrar essa combinação sem perceber.

## Passo 2: mercado (OCP e Polimorfismo)

Antes: `if (item === "key") ... if (item === "backpack") ... else coroa`, com código repetido.

Agora cada item implementa o mesmo contrato (`MarketItem`: `refusal` e `deliver`). Chave e
Mochila saem de uma única fábrica, `uniqueUpgrade`. A cobrança acontece em um só lugar.

## Passo 3: pontuação (Alta coesão e Invenção pura)

`computeFinalScores` e o desempate viraram funções puras em `scoring.ts`: recebem jogadores,
devolvem resultado, sem alterar nada. Podem ser testadas sem montar uma partida.

## Resultado

| | Antes | Depois |
|---|---|---|
| `game.ts` | 1.075 linhas | 990 linhas |
| Testes | 123 | 124 |
| Retrato de caracterização | | idêntico |

## Bugs achados e preservados

Refatorar não muda comportamento. Ficaram anotados no ADR 0001 para correção separada:
um item de mercado desconhecido compra uma coroa, e comprar o *Invoker of the Ancients* já
concede o teleporte.

## O que falta na R1

Dragão (saco de cubos e ataque), movimento (túneis e efeitos de sala) e cartas (jogar,
adquirir, lutar).

## Exercícios

1. Em `market.ts`, adicione um item fictício "poção" que cura 1. Quais arquivos precisou tocar?
   O compilador avisou algo? Depois desfaça.
2. Escreva um teste para `pickWinner` com empate, sem criar uma `GameEngine`.

## Perguntas para se testar

- O que é uma união discriminada, e como ela se compara a polimorfismo em Java?
- Por que `buyFromMarket` devolve o texto do log em vez de escrever nele?
