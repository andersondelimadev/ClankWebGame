# Aula 11: o servidor refatorado (R2)

## O problema

`ClankRoom.ts` tinha 619 linhas com cinco assuntos: rede, sala de espera, códigos de sala,
cópia do estado e a inteligência do bot. Mudar qualquer um mexia no mesmo arquivo, e nada
dava para testar sem subir o servidor.

## O mapa

```
                       ClankRoom  (controlador: recebe da rede e delega)
          ┌──────────────┬────────────────┬─────────────────┬───────────────┐
       lobby.ts    gameActions.ts     stateMirror.ts       bot.ts      roomCodes.ts
     quem senta     mensagem →        motor → estado     joga sozinho   código ↔ sala
                    ação do motor     sincronizado
                                       │
                        schema.ts (formato)   roomLog.ts (log da tela)
```

| Padrão | Onde |
|---|---|
| Controlador (GRASP) | `ClankRoom` não decide regra nenhuma |
| Alta coesão / SRP | um motivo para mudar por arquivo |
| Invenção pura | o "espelho" não existe no jogo; existe para isolar a cópia do estado |
| Variações protegidas / OCP | `GAME_ACTIONS`, `TURN_PLAN`, `PENDING_ANSWERS` |
| Inversão de dependência | `runBotTurns` recebe a função `isBot`; códigos de sala recebem o `rng` |
| Especialista na informação | o custo do túnel saiu do bot: `bootCostOf`, no motor |

## A ordem que dá segurança

1. **Mover sem alterar.** O código do bot foi recortado para `bot.ts` por um script, sem
   mudar o corpo.
2. **Gravar um retrato.** 40 partidas só de bots, com a sorte fixada por semente.
3. **Medir o que o retrato não vê.** Ele não passava por pegar artefato, sair da masmorra nem
   pelas decisões pendentes. Testes dirigidos cobrem esses caminhos.
4. **Só então reorganizar.**
5. **Testar a rede.** Trocamos `<` por `<=` de propósito: o retrato quebrou. Desfizemos. Um
   teste que nunca falhou ainda não provou que protege.

## O que o retrato revelou

Em 37 das 40 partidas o jogo não termina: o bot sempre anda pelo primeiro túnel que consegue
pagar e fica indo e voltando perto da Entrada. É um defeito antigo (ADR 0001, item 17).
Refatoração não corrige defeito: ele foi **registrado** e será tratado em uma mudança própria,
com o retrato atualizado de propósito.

## Condicional que cresce → tabela

Antes, o bot tinha um `switch` por tipo de decisão e dois laços quase iguais para comprar e
lutar. Agora:

```ts
const PENDING_ANSWERS: Record<PendingType, ...> = { choice, discard, teleport };
const TURN_PLAN = [answerPending, playHand, spend(BUYING), spend(FIGHTING), ...];
```

Como `PENDING_ANSWERS` é um `Record<PendingType, …>`, um tipo novo de decisão **não compila**
enquanto o bot não souber respondê-lo. `BUYING` e `FIGHTING` são o que de fato muda entre os
dois laços (recurso, tipo de carta, custo e ação).

## Mudança de protocolo (feita à parte)

Estas duas não são refatoração: o navegador percebe. Por isso vieram depois, com testes que
falharam primeiro.

- **Um campo de decisão pendente.** Os três campos `pending...Json` viraram `pendingJson`, com
  o `type` dentro. O navegador usa os tipos do motor, sem cópias.
- **Eventos transmitidos.** O servidor envia a todos a lista do que aconteceu:

```ts
this.broadcast("events", events, { afterNextPatch: true });
```

O estado sincronizado do Colyseus sai em intervalos; uma mensagem comum sai na hora e chegaria
**antes** dele. `afterNextPatch` segura a mensagem até o estado novo ser enviado, para a
animação nunca mostrar algo que a tela ainda não tem. Há um teste para essa ordem.

## Testes que não conferem tipos

O Vitest apaga os tipos sem verificá-los. O teste do bot importava um tipo que não existe e
passava. `server/tsconfig.test.json` agora inclui os testes no `npm run typecheck`.

## Resultado

| | Antes | Depois |
|---|---|---|
| `ClankRoom.ts` | 619 linhas | 149 linhas |
| Testes do servidor | 8 | 31 |
| Testes no total | 161 | 184 |
| Servidor testável sem rede | nada | lobby, códigos, espelho e bot |

## Sua vez

1. Em `gameActions.ts`, acompanhe o caminho de `buy_market_item` até o motor. O que acontece
   se o navegador mandar o item `"banana"`? (É o defeito 9 do ADR 0001. Escreva o teste que
   falha antes de pensar na correção.)
2. Para o bot passar a responder as escolhas pela **última** opção, quais linhas mudam? Rode
   `npm test`: qual teste reclama, e por quê isso é bom?

## Perguntas para se testar

- Por que o corpo do bot foi movido antes de ser reorganizado?
- Por que a mão do jogador não faz parte de `schema.ts`?
- `ClankRoom` voltou a engordar: como você perceberia?
