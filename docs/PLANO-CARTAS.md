# Plano: cartas legíveis e efeitos de som

Status: **implementado e publicado no Docker local** (28/11/2026): etapas 1 a 5, sons S1 a S3 e
os quatro defeitos da lista no fim. Falta ouvir os sons em um computador e um celular reais.

## O que incomoda

1. Nas cartas do topo da Fileira da Masmorra a descrição não aparece inteira.
2. As cartas são pequenas para ler, mesmo com o mouse em cima.
3. As cartas da mão não aparecem inteiras.

## Causas (conferidas no código)

| Problema | Causa |
|---|---|
| Descrição cortada no topo | `components/HoverCardTooltip.tsx` sempre abre **acima** da carta (`-translate-y-full`); nas de cima, sai da tela |
| Leitura difícil | o aumento é só um `scale` da miniatura (`DungeonRow.tsx`, `Reserve.tsx`), que cobre as vizinhas; o texto da arte está em inglês |
| Mão cortada | `components/Hand.tsx` usa `overflow-y-hidden`; a barra de baixo tem altura fixa (`h-48` em `screens/GameScreen.tsx`) e a carta de 128 px de largura ocupa essa altura toda, antes de subir e ampliar no hover |

Caminhos relativos a `client/src/`.

## Desenho proposto

**Um painel de leitura único**, usado pela mão, pela Fileira e pela Reserva:

```
+--------------------------------------------+
|  [arte grande]   Nome em português         |
|   ~300 px        Tipo . Custo . Pontos     |
|                  ------------------------  |
|                  O que a carta faz         |
|                  Ao adquirir / ao revelar  |
+--------------------------------------------+
```

- O texto em português fica **ao lado** da arte, nunca por cima dela.
- Abre no lado com mais espaço: carta da direita, painel à esquerda; carta da mão, painel acima
  da mão. A posição é sempre limitada às bordas da tela.
- Fonte de 15 a 16 px na descrição.
- Aparece com o mouse **e com o foco do teclado**; some ao sair, com Esc ou ao rolar a lista.
- Não recebe cliques, para não atrapalhar a jogada.
- Celular: o botão "i" abre o mesmo conteúdo em tela cheia (`CardDetailModal.tsx`), arte em cima
  e texto embaixo, com rolagem.

**Mão sempre inteira**

- A altura da barra acompanha a tela: `clamp(12rem, 30dvh, 18rem)`.
- A carta se ajusta à altura disponível (`h-full w-auto`), em vez de largura fixa.
- Muitas cartas: aumenta a sobreposição; no limite, rolagem lateral com indicação visível.
- No hover, só destaque e uma subida pequena que caiba na barra. Quem amplia é o painel.

**Fileira e Reserva:** retirar o `scale` do hover; manter a borda destacada.

## Etapas (cada uma pode ser entregue sozinha)

| Etapa | Entrega | Arquivos | Tamanho |
|---|---|---|---|
| 1 | Posição do painel calculada por função pura, com testes. Resolve o corte no topo | `HoverCardTooltip.tsx`, `hooks/useCardPreview.ts`, nova `lib/previewPosition.ts` | pequeno |
| 2 | Painel grande com arte e texto em português | `HoverCardTooltip.tsx` (renomear para `CardPreviewPanel`), `CardDetailModal.tsx` | médio |
| 3 | Mão inteira | `Hand.tsx`, `GameScreen.tsx` | pequeno |
| 4 | Retirar o zoom antigo; foco do teclado | `DungeonRow.tsx`, `Reserve.tsx` | pequeno |
| 5 | Conferir se `descriptionPt` das cartas cobre também os efeitos ao adquirir e ao revelar | `engine/src/cards.ts` e um teste | médio |

Se houver pouco tempo, fazer **1 e 3**.

## Como saber que ficou pronto

- Em 1280x720, 1366x650 e no celular: painel inteiro dentro da tela para **toda** carta.
- Cartas da mão com o retângulo inteiro visível, paradas e com o mouse em cima.
- Teste de navegador que passa o mouse por todas as cartas e mede o painel.
- `npm run typecheck`, `npm run lint`, `npm test` e `npm run test:e2e` passando.
- Mapa continua utilizável com a barra mais alta.

## Efeitos de som

Segue o que já estava decidido em [visual/PLANO-VISUAL.md](visual/PLANO-VISUAL.md): efeitos
curtos, **sem música**, botão de desligar lembrado no navegador e som só depois do primeiro
clique ou toque.

### O que toca

O som nasce dos **eventos da partida** (`engine/src/events.ts`), como as animações.

| Momento | Evento | Som | Prioridade |
|---|---|---|---|
| Dragão ataca | `dragonAttacked` | rugido grave e cubos caindo | alta |
| Você leva dano | `playerDamaged` | pancada seca | alta |
| Sua vez | `turnChanged` (seu) | sino curto | alta |
| Nocaute | `playerKnockedOut` | queda grave | alta |
| Fuga | `playerEscaped` | porta e fanfarra curta | alta |
| Fim de partida | `gameEnded` | vitória ou derrota | alta |
| Artefato ou segredo | `treasureObtained` | brilho | média |
| Jogar carta | `cardPlayed` | papel deslizando | média |
| Comprar carta ou item | `cardAcquired`, `itemBought` | moedas | média |
| Vencer monstro | `monsterDefeated` | golpe de espada | média |
| Contagem regressiva | `countdownAdvanced` | batida de tambor | média |
| Andar no mapa | `playerMoved` | passo | baixa |
| Fazer Clank! | `clankChanged` (positivo) | tinido | baixa |
| Cura | `roomEffect` (fonte) | nota suave | baixa |

### Como fazer

- **Origem dos sons:** gerar por conta própria com a Web Audio (osciladores e ruído). É grátis,
  não baixa nada e não tem dúvida de licença. Se o resultado soar artificial, trocar por um pacote
  CC0 (por exemplo, os de áudio da Kenney), registrando a origem em `CREDITS.md`.
- `sound/soundRules.ts`: função pura que recebe os eventos de um envio e devolve quais sons tocar
  (mesmo padrão de `effects/effectRules.ts`), com testes.
- `sound/player.ts`: só toca. Não conhece o jogo. O relógio e o contexto de áudio entram por
  parâmetro.
- `sound/preferences.ts` e um botão em `components/SessionButtons.tsx` (e na tela inicial), com
  os ícones "som ligado" e "som desligado" em `scripts/icons/icons.mjs`.
- Ligação em `state/sessionStore.ts`, junto de onde os efeitos visuais são disparados.

### Para não incomodar

- No máximo dois sons por envio, os de maior prioridade; repetidos tocam uma vez.
- Nas jogadas dos outros, só os de prioridade alta, em volume menor.
- Com os bots em ritmo rápido, cortar os de prioridade baixa.
- Aba em segundo plano não toca.
- Controle de volume simples: desligado, baixo, normal.
- Nenhuma informação só por som: tudo continua visível na tela.

### Etapas

| Etapa | Entrega | Tamanho |
|---|---|---|
| S1 | botão de som, preferência lembrada e os sons de prioridade alta | médio |
| S2 | sons de prioridade média | pequeno |
| S3 | sons de prioridade baixa, volume e ajuste para bots rápidos | pequeno |

### Pronto quando

- Testes das regras cobrem todo tipo de evento (um tipo novo sem regra não compila).
- Desligado, nada toca, inclusive depois de recarregar a página.
- Nenhum erro no console antes do primeiro clique (bloqueio de reprodução automática).
- Ouvido em computador e celular reais: nenhum som estoura ou se repete em rajada.

## Outras pendências encontradas nos testes (resolvidas)

| Pendência | Onde |
|---|---|
| Abrir o jogo em outra aba apaga a reconexão da primeira: ao recarregar, perde o lugar | `net/connection.ts` (`reconnect` apaga o token quando falha) |
| "Sair da Masmorra!" aparece sem Artefato e só devolve erro | `screens/GameScreen.tsx` (`canLeaveDungeon`) |
| A barra dos bots diz "Bot 3 O dragão atacou!", como se o bot tivesse atacado | `effects/narration.ts` |
| Em tela estreita, o painel dos jogadores fica cortado | `components/PlayerList.tsx` (`max-h-40`) |

## Estado do projeto ao escrever este plano

- Publicado no Docker local (`http://localhost:2567`) com tela inicial nova, ícones no lugar dos
  emojis, correções de regra e bots com dois níveis.
- Depois da troca dos ícones, tipos, lint, testes e 26 testes de navegador passaram (1 pulado).
- **Nada disso está em commit.** Fazer o commit antes de implementar este plano.
