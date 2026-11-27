# Aula 03: rede de segurança antes de refatorar

## O problema

Refatorar é mudar a estrutura **sem mudar o comportamento**. Sem testes, "não mudou" é só
opinião.

## Três tipos de teste neste projeto

| Tipo | Pergunta que responde | Onde |
|---|---|---|
| Unidade | Esta regra está certa? | `engine/test/game.test.ts` |
| Caracterização | O comportamento mudou? | `engine/test/characterization.test.ts` |
| Integração (caixa-preta) | O servidor funciona por fora? | `server/test/room.integration.test.ts` |

## Caracterização (ou *golden master*)

1. Todo o acaso do motor entra por parâmetro (`rng`). Isso é **inversão de dependência**.
2. Com semente fixa, a partida é sempre a mesma.
3. Um jogador automático joga 80 partidas.
4. O resultado vira um retrato gravado em `__snapshots__`.
5. Depois de refatorar, o retrato precisa ser idêntico.

O teste também confere se as partidas passaram pelas mecânicas principais: uma rede que não
alcança o código não protege nada.

O retrato observa o que o jogador percebe (`observe`), não o formato interno do estado. Assim
dá para reorganizar o estado ajustando só essa função.

## Prova de que funciona (teste de mutação, feito à mão)

Alteramos o motor de propósito e rodamos os testes:

| Alteração | Testes antigos | Caracterização |
|---|---|---|
| Inverter o desempate | não perceberam | pegou |
| Dano de túnel fixo em 1 | não perceberam | pegou |
| Fonte de cura cura 2 | pegaram | pegou |
| Mudar uma mensagem de erro | não perceberam | pegou |

## Limites

- Grava também os bugs: o teleporte ao comprar está no retrato. Corrigir exige atualizar o
  retrato (`npx vitest run -u`) e explicar no commit.
- Não cobre a interface. Antes de refatorá-la, faltam testes de ponta a ponta no navegador.
- Os testes do servidor são amostras, não cobrem toda ação.

## Comandos

```bash
npm test              # tudo
npm run test:engine   # só o motor
```

## Exercícios

1. Mude o custo do Mercado no motor, rode os testes, leia a diferença e desfaça.
2. Escreva um teste de integração para `buy_market_item` fora de uma sala de mercado.

## Perguntas para se testar

- Por que um teste de caracterização não prova que o jogo está correto?
- O que seria preciso se o motor chamasse `Math.random()` direto?
- Por que testar o servidor por fora ajuda a refatorar `ClankRoom`?
