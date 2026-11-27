# Aula 07: corrigindo um bug com TDD

## O bug

Nocauteado no próprio turno, o jogador continuava sendo o da vez, mas toda ação dele era
recusada, inclusive encerrar o turno. A partida travava para todos.

A causa era a soma de duas regras certas isoladamente: "nocauteado não age" e "só o jogador da
vez passa a vez".

## O ciclo

1. **Vermelho:** escrever o teste que reproduz o problema e vê-lo falhar. `knockout.test.ts`
   falhou em 5 casos; o sexto (controle) passou.
2. **Verde:** a menor mudança que resolve: `passTurnIfKnockedOut`.
3. **Refatorar:** a limpeza do fim do turno virou `clearTurnArea`, usada pelos dois caminhos.

Um teste que nunca falhou não prova que testa alguma coisa.

## Onde colocar a correção

Não dentro de `damagePlayer`: o dano acontece **no meio** de uma ação (comprando uma carta, a
fileira é reposta e o dragão ataca). Passar a vez ali deixaria a ação terminar já no turno de
outra pessoa. A chamada fica no **fim** das três ações que podem ferir quem joga: andar,
comprar e lutar.

Ponto de atenção para o futuro: uma ação nova que cause dano precisa da mesma chamada. A etapa
de refatoração das cartas e do turno pode centralizar isso.

## A caracterização conta a história

| 80 partidas simuladas | Antes | Depois |
|---|---|---|
| Presas sem terminar | 12 | 0 |
| Partidas que mudaram | | exatamente essas 12 |

A rede de segurança já tinha gravado o bug; ela não sabe o que é certo. Ao corrigir, o retrato
mudou **de propósito** e foi atualizado com `npx vitest run characterization -u`, conferindo
antes **quais** partidas mudaram. Nunca atualize um retrato sem olhar a diferença.

## Exercícios

1. Remova a chamada em `fightMonster`. Algum teste falha? Se não, escreva o que falta.
2. Corrija o bug 13 do ADR 0001 (túnel que completaria a vida) começando pelo teste.

## Perguntas para se testar

- Por que corrigir bug e refatorar em commits separados?
- Quando é legítimo atualizar um retrato de caracterização?
