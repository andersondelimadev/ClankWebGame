# Aula 10: o motor refatorado (fim da R1)

## O mapa

```
                    GameEngine  (controlador: confere a vez e coordena)
        ┌──────────────┬───────────────┬───────────────┬──────────────┐
     preparação      cartas         movimento        perigos        turno
     setup.ts     acquisition.ts   movement.ts     dangers.ts      turn.ts
                  effects.ts       roomEntry.ts    dragon.ts      gameEnd.ts
                  dungeonRow.ts    treasures.ts    countdown.ts   scoring.ts
                  market.ts

     contratos e dados: state.ts, journal.ts, events.ts, pending.ts, conditions.ts, types.ts
```

## Padrões GRASP neste desenho

| Padrão | Onde |
|---|---|
| Controlador | `GameEngine` recebe as ações e delega |
| Especialista na informação | `dragon.ts` sorteia do saco; `scoring.ts` calcula o placar |
| Criador | `setup.ts` cria o estado inicial |
| Invenção pura | `journal.ts` não existe no jogo; existe para juntar log e eventos |
| Indireção | `Journal` entre as regras e quem registra |

## O último passo

`findNextPlayerIndex` recebe uma função (`takeCountdownTurn`) em vez de conhecer o dragão. Quem
roda o turno não precisa saber o que a contagem regressiva faz: **inversão de dependência**.

## O resultado da R1

| | Antes | Depois |
|---|---|---|
| `game.ts` | 1.075 linhas | 473 linhas |
| Regras presas ao `id` de uma carta | 2 | 0 |
| Ciclos de importação em tempo de execução | | nenhum |
| Eventos tipados | 0 | 15 tipos |
| Testes (motor e servidor) | 111 | 161 |

## O que não ficou perfeito

`types.ts` reúne tipos de vários assuntos (ADR 0001, item 16). Dividir mexe em muitos imports e
traz pouco ganho agora.

## Preparando a R2

O servidor ainda ignora `state.events`. Na R2 ele passa a transmiti-los, e a interface deixa de
adivinhar o que houve lendo texto. O retrato de eventos na caracterização protege essa sequência.

## Perguntas para se testar

- Por que `dangers.ts` é uma classe e `turn.ts` são funções soltas?
- O que significa dizer que `GameEngine` é um controlador, e como saber se ele engordou de novo?
