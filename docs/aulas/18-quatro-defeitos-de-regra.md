# Aula 18: quatro defeitos de regra

## Primeiro, a fonte

Antes de escrever código, cada regra foi conferida no manual e na foto da carta. Já erramos
aqui: em agosto de 2026 um relato sobre as gemas foi descartado sem olhar a carta, e o relato
estava certo.

| Defeito | O que a fonte diz | O que o jogo fazia |
|---|---|---|
| 9. Mercado | só existem chave, mochila e coroa | um item inventado comprava uma coroa |
| 11. Invocador e Varinha | teleportam quando são **jogados**; só *Device* age na compra | teleportavam ao comprar |
| 13. Túnel com monstro | não se escolhe um dano que completaria a trilha de vida | o jogador se nocauteava |
| 15. Olho de Dragão | vale 10 para quem tem a Maestria | valia 0 |

## O método: vermelho, verde, uma causa por vez

1. Testes escritos **antes** das correções, todos falhando.
2. Uma correção por vez.
3. Depois de cada uma, comparar os retratos de caracterização.

## Quando o retrato muda, saber por quê

Numa correção de bug o retrato **deve** mudar. O perigo é mudar mais do que se queria e
regravar sem olhar. Para cada correção, um teste temporário anotou quais partidas passavam
pela regra:

| Correção | Partidas que mudaram (de 80) | Explicação conferida |
|---|---|---|
| Teleporte | 34 | todas compram o Invocador ou a Varinha |
| Túnel fatal | 9 | exatamente as 9 que tiveram a passagem recusada |
| Olho de Dragão | 2 | exatamente as 2 em que alguém escapou com ele (e 2 partidas de bots) |
| Entradas inválidas | 0 | o jogador automático só manda valores válidos |

## Carta nova por dados (OCP)

Nada de `if (card.id === "dragons-eye")`. A carta declara, e a pontuação lê:

```ts
endGameBonus: { when: "hasMastery", points: 10 }
```

`hasMastery` entrou em `conditions.ts` e é usada em dois lugares: no bônus de 20 pontos e na
carta. A regra "quem tem Maestria" agora está escrita **uma vez** (especialista na
informação). Outras cartas com pontos condicionais podem reutilizar o mesmo campo.

## Uma regra que remove código

Se ninguém pode se nocautear num túnel, a chamada que passava a vez depois de andar nunca
mais executaria. Foi apagada, e os testes de nocaute passaram a usar o ataque do dragão, a
forma que continua possível.

## Tipos não existem em execução

O TypeScript diz que o item é `"key" | "backpack" | "crown"`. Pela rede chega **qualquer
coisa**. O teste manda lixo em toda mensagem que leva um argumento e exige: recusa com
mensagem do jogo e nada alterado. Ele achou três falhas que ninguém tinha relatado:

| Mensagem | Por que passava |
|---|---|
| `acquire_card("0")` | em um array, o texto `"0"` acha a posição 0 |
| `resolve_choice("length")` | todo array tem `length`; a escolha era "resolvida" sem efeito |
| `acquire_from_reserve("constructor")` | todo objeto herda `constructor`, e o motor quebrava |

As correções: exigir número inteiro (`Number.isInteger`) e procurar só chaves próprias
(`Object.hasOwn`). A terceira foi corrigida na origem, em `getCard`.

## O que ficou de fora

O manual também diz que quem não tem cubos no suprimento pessoal não pode tomar dano em
túnel. O motor não modela o suprimento de cubos (ADR 0001, item 21).

## Sua vez

Acrescente `Infinity` e `"1"` à lista `JUNK` em `server/test/gameActions.test.ts`. Antes de
rodar, diga o que espera que aconteça com `resolve_choice("1")`.

## Perguntas para se testar

- Por que corrigir um defeito de cada vez, se os quatro são pequenos?
- Se o retrato tivesse mudado em uma partida sem o Invocador, o que isso indicaria?
