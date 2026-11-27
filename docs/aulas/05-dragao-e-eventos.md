# Aula 05: o dragão e os primeiros eventos (R1, passo 4)

## O problema

O ataque do dragão era um método só que montava o saco, sorteava, tirava cubos, aplicava
dano, escrevia o log e verificava o fim do jogo. Cinco motivos para mudar no mesmo lugar.

## A divisão

| Arquivo | Sabe | Não sabe |
|---|---|---|
| `dragon.ts` | Trilha de Fúria e saco de cubos | Dano, log, fim de jogo |
| `countdown.ts` | Quem anda na contagem e o efeito de cada casa | Como atacar ou nocautear |
| `events.ts` | O formato do que aconteceu | Quem vai consumir |
| `game.ts` | Coordena: sorteia, aplica as consequências, registra | Como o saco funciona |

- **Especialista na informação:** quem tem o saco sorteia do saco.
- **Criador:** `createDragon` monta o estado inicial no módulo que conhece as regras dele.
- **Controlador:** `GameEngine` coordena em vez de fazer tudo.

## Um cuidado ao separar

Antes, o dano acontecia **durante** o sorteio. Agora o sorteio inteiro vem primeiro. Isso só é
seguro porque o dano não sorteia nada nem mexe no saco. Quem confirma é o retrato de
caracterização, que ficou idêntico.

## Eventos (padrão Observer, na versão simples)

```ts
{ type: "dragonAttacked", cubes: ["p1", null] }
{ type: "playerDamaged", playerId: "p1", amount: 1, source: "dragon" }
```

O motor anexa à lista `state.events`; ele não chama a interface. Quem quiser, lê. É a base das
animações: o ataque mostra os cubos na ordem e depois o golpe em cada jogador.

Existem quatro dos eventos do plano visual. O servidor ainda não os envia (R2).

## Testes ganharam leveza

`drawCubes` é testado com um dragão e um jogador, sem montar partida.

## Exercícios

1. Crie o evento `ClankMudou` em `applyClankDelta`. Em qual caso não deve haver evento?
2. Escreva um teste para `advanceCountdown` nas casas 2 e 5.

## Perguntas para se testar

- Qual a diferença entre o motor chamar a interface e o motor registrar um evento?
- Por que o teste de caracterização não mudou, se surgiu `state.events`?
