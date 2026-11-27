# Aula 06: movimento, salas e tesouros (R1, passo 5)

## A divisão

| Arquivo | Responde a | Não faz |
|---|---|---|
| `movement.ts` | Dá para passar? Quanto custa? | Não move o peão nem aplica dano |
| `roomEntry.ts` | O que acontece ao entrar? | Não escreve log nem guarda eventos |
| `treasures.ts` | Quem pode pegar cada token? | Não decide quando é a vez |
| `game.ts` | Coordena: vez, dano, log, eventos | Não conhece as regras de cada sala |

## Aberto/fechado na prática

Antes, `applyRoomEntryEffects` era uma sequência de `if`. Agora cada efeito é uma função com o
mesmo contrato, em uma lista:

```ts
export const ROOM_ENTRY_EFFECTS = [healingFountain, crystalCave, monkeyIdol, secretToken];
```

Efeito de sala novo: uma função e um item na lista. O motor não muda. É o padrão
**Strategy** na forma de funções. A ordem da lista é parte da regra.

## Segregação de interfaces

`treasures.ts` não recebe a partida inteira, só `TreasureState` (tokens pegos e dragão).
Quem lê a assinatura sabe o que a função pode alterar.

## Validar antes de cobrar

`payTunnel` lança erro **antes** de mexer em qualquer recurso. Há um teste: movimento
recusado não gasta Boots nem gera evento.

## Eventos novos

`playerMoved`, `roomEffect`, `treasureObtained` e `playerEscaped`.

## Bugs que a leitura revelou (não corrigidos aqui)

1. **Nocaute no próprio turno trava a partida.** O jogador nocauteado não pode encerrar o
   turno, e ninguém mais pode jogar. Confirmado com um teste temporário (túnel com monstro).
2. O manual não permite escolher um túnel com monstro se o dano completaria a trilha de vida.
   O motor permite.

## Exercícios

1. Crie um efeito de sala fictício (sala de Mercado dá 1 de ouro). Quantos arquivos mudaram?
   Rode os testes, veja a caracterização falhar e explique por quê. Depois desfaça.
2. Escreva o teste que reproduz o bug do nocaute. Ele deve **falhar** hoje.

## Perguntas para se testar

- Por que `payTunnel` devolve o dano em vez de aplicá-lo?
- Qual princípio permite adicionar um efeito sem editar `game.ts`?
