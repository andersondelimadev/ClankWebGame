# Aula 12: dando um objetivo ao bot

## O defeito

O bot andava pelo **primeiro túnel que conseguia pagar**. Na Entrada, isso é a sala ao lado;
lá, o primeiro túnel volta para a Entrada. Ele ia e voltava para sempre.

## Teste primeiro (e um teste que passava por sorte)

Quatro testes de rota foram escritos antes da correção: chegar ao artefato, voltar e escapar,
respeitar o cadeado e não atravessar um monstro que nocautearia. Também exigimos que as
partidas só de bots **terminem**.

O teste do cadeado **passou antes da correção**. Ele conferia só se o bot terminava na
Entrada, e o bot terminava lá porque andava um número par de vezes. Passamos a conferir que
ele **não se moveu**. Um teste que já nasce verde precisa ser interrogado.

## A solução: caminho mais barato (Dijkstra)

O tabuleiro é um **grafo**: salas são nós, túneis são arestas com custo.

```
custo do túnel = Boots (1, ou 2 com pegada) + 3 × dano do monstro
```

O algoritmo sempre expande a sala **mais barata** ainda não visitada. A primeira sala-objetivo
que ele alcança está, com certeza, no caminho mais barato. Basta lembrar qual foi o primeiro
passo daquele caminho.

```ts
if (isGoal(state, player, roomId)) return firstStep;
```

| Situação | Objetivo | Túneis ignorados |
|---|---|---|
| sem artefato | sala com artefato disponível | trancados sem chave; monstro que nocautearia |
| com artefato | a Entrada | os mesmos |

Busca em largura (a do teste de caracterização do motor) não serviria: ela acha o caminho com
**menos salas**, não o mais barato.

Ordenar a fila a cada passo é ineficiente em grafos grandes; o correto seria uma fila de
prioridade (*heap*). Com poucas dezenas de salas, a versão simples é a mais legível. Essa é
uma decisão para revisar se o tamanho mudar.

## Onde o código foi parar

`botRoute.ts` escolhe o caminho; `bot.ts` decide a ordem do turno; o motor move o peão e cobra
o custo. O bot reaproveita `bootCostOf`, sem repetir a regra.

## Resultado em 500 partidas só de bots

| | Antes | Depois |
|---|---|---|
| Partidas que terminam (até 1.000 turnos) | 70 | 500 |
| Turnos até o fim (mediana) | 1.000 (limite) | 39 |
| Bots que pegam artefato | 0 de 1.501 | 1.384 |
| Bots que escapam | 0 | 752 |

## O retrato mudou de propósito

Em refatoração, um retrato diferente é erro. Em correção, é o esperado: conferimos que **só**
os retratos falhavam, medimos a diferença e então os regravamos com `npx vitest run -u`.

## O que o bot ainda não faz

Não compra no Mercado (nem a chave-mestra), gasta Swords em monstros antes de andar e não
considera a Caverna de Cristal no caminho. É um oponente para testar, não um bom jogador.

## Sua vez

Mude `DAMAGE_WEIGHT` para `0` e depois para `20`, em `botRoute.ts`. Antes de rodar os testes,
escreva o que espera que aconteça com o número de bots nocauteados. Depois confira.

## Perguntas para se testar

- Por que o primeiro objetivo alcançado é sempre o mais barato?
- Por que `botRoute.ts` não chama `movePlayer`?
