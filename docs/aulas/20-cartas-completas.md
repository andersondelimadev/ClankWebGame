# Aula 20: as 71 cartas completas

## A fonte primeiro

As 71 fotos foram lidas e transcritas em `engine/test/printedCards.test.ts`: custo, pontos,
recursos e símbolos de cada carta. O jogo precisa bater com a tabela. Ela achou seis erros
de dados que nenhum teste pegava:

| Carta | O jogo tinha | A foto mostra |
|---|---|---|
| Kobold | só Perigo | também o símbolo de ataque do dragão |
| Troll das Cavernas | qualquer sala | **Profundo**: só nas Profundezas |
| Mercador Kobold | +2 Moedas com artefato | +2 **Skill** |
| Fofoca | custo 2, 3 pontos | custo 3, Skill 2, sem pontos |
| Picareta | sem pontos | 2 pontos |
| Vendedor Anão | 2 pontos fixos | só vale com a condição |

Um comentário no código dizia que a Fofoca estava "confirmada por foto". Estava errado.
**Comentário não é teste.**

## Efeitos são dados (OCP)

Cada carta declara uma lista de **ações**; um registro diz como executar cada uma.

```ts
playActions: [{
  do: "discard",
  prompt: "Descarte uma carta para escolher um efeito",
  then: [{ do: "choose", options: [/* ... */] }],
}]
```

| Arquivo | Responsabilidade |
|---|---|
| `cardActions.ts` | o vocabulário (tipos) |
| `actions.ts` | como executar cada verbo |
| `picks.ts` | o que fazer com o alvo apontado |
| `cardRunner.ts` | fila, bônus e cartas reveladas |
| `turnState.ts` | o que vale só neste turno |
| `game.ts` | conferir a vez e delegar (ficou menor) |

Nenhum `if (card.id === ...)`. Uma carta nova com verbos existentes é só dados. Um verbo
novo não compila sem a sua execução (`{ [Name in ActionName]: ... }`).

### Fila

Um efeito pode precisar de uma decisão no meio ("descarte, **depois** escolha"). As ações
esperam em uma fila, que para enquanto houver decisão pendente. A continuação de uma resposta
entra na frente.

## "Em qualquer ordem"

O manual: o que depende de algo que você tem ou fez vale **independentemente da ordem**.

- Bônus ficam **esperando** a condição até o fim do turno: o Batedor Rebelde compra a carta
  mesmo se o outro Companheiro vier depois.
- Busca e Ostentação olham **para trás**: o turno anota quantas vezes se ganhou Moedas e
  quanto Clank! se fez.

## Masmorra reposta no fim do turno

Antes, cada compra revelava na hora uma carta nova, e cada uma podia chamar o dragão. Pelo
manual, as posições são preenchidas **no fim do turno**, e há **no máximo um ataque**.

## Quem abandona

Um bot assume o assento, com a mesma mão e posição (`Lobby.vacate`). A regra mora na sala de
espera, que é quem conhece os assentos (especialista na informação). O motor não mudou.

## Como saber que a refatoração não mudou o jogo

A troca para ações foi feita **sozinha**, e os retratos de caracterização ficaram idênticos.
Só depois vieram as correções de dados, os efeitos e a reposição, cada um com seus testes.
Nas três últimas etapas os retratos **deviam** mudar, e foram regravados.

## O estresse achou o que os testes não viram

Milhares de partidas de bots, conferindo depois de cada turno se algo ficou impossível,
acharam um travamento: a decisão criada pela última carta ficava sem resposta. Virou teste e
foi corrigido.

## Decisões de interpretação

- Mestre Ladrão e Caçador de Tesouros são obrigatórios: o texto é imperativo.
- A Varinha de Retorno teleporta assim que o artefato é pego, se já tiver sido jogada.
- Vendedor Anão: "dois destes" são dois **tipos** diferentes.
- Tapete Voador e Colecionador de Gemas não devolvem o que já foi pago antes de jogá-los.

## Sua vez

Crie uma carta de teste "ganhe 1 Skill; descarte uma carta para curar 1" usando só dados.
Quantos arquivos você precisou mudar?

## Perguntas para se testar

- Por que o bônus é guardado no estado do turno, e não no do jogador?
- O que aconteceria com a Ostentação se o turno fosse zerado depois da reposição?
