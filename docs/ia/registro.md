# Registro de uso de IA

## 2026-11-28: vencedor, aviso do dragão, bots e textos (Aula 21)

- **Pedido (repassado por outra sessão):** analisar os textos, avisar todos os feridos pelo
  dragão, melhorar os bots com dois níveis, corrigir a conferência do vencedor nocauteado e
  permitir assistir a 3 ou 4 bots. A tela inicial ficou com a outra sessão.
- **Gerado pela IA:** `outcomeOf`; `dragonReport`; bots refeitos em quatro módulos, a partir
  de um protótipo da outra sessão; nível na sala e em `watch_bots`; glossário; testes; aula 21.
- **Verificação:** testes antes das correções; mil partidas por mesa comparando os bots;
  tipos, lint, testes e navegador; retratos regravados.
- **Limite:** os retratos mudaram de propósito e não foram conferidos partida por partida.
- **Revisão humana:** pendente.

## 2026-11-28: abandono, cartas completas e reposição da Masmorra (Aula 20)

- **Pedido:** commitar, corrigir o abandono que travava a partida e completar os efeitos das
  cartas, com SOLID e GRASP, perguntando em caso de dúvida.
- **Decisões do dono do projeto:** um bot assume quem abandona; corrigir também a reposição
  da Masmorra.
- **Gerado pela IA:** leitura das 71 fotos e do manual; assento assumido por bot; efeitos das
  cartas como ações em fila; seis dados corrigidos; efeitos que faltavam; janela para
  apontar alvos; reposição no fim do turno; testes; aula 20.
- **Verificação:** refatoração com retratos idênticos; testes escritos antes; retratos
  regravados nas mudanças de regra (sem atribuição partida a partida desta vez); tipos, lint,
  testes, navegador e 4.000 partidas de bots sem travamento nem valor impossível.
- **Erro achado no próprio trabalho:** o bot não respondia a uma decisão criada pela última
  carta (achado no estresse, corrigido).
- **Teste antigo errado:** esperava Moedas do Mercador Kobold; a foto mostra Skill.
- **Revisão humana:** pendente.

## 2026-11-28: assistir aos bots jogando (Aula 19)

- **Pedido:** ver cada ação dos bots, em vez de jogadas instantâneas, e poder assistir a dois
  bots; atualizar o endereço do repositório e conferir a pipeline.
- **Gerado pela IA:** bot em geradores (refatoração à parte); marca-passo com relógio
  injetado; partida extraída da sala para `match.ts`; modo espectador; legenda de cada
  jogada e controle de ritmo; testes; aula 19. Endereço remoto atualizado.
- **Verificação:** depois da refatoração os retratos do bot ficaram idênticos; testes novos
  falharam antes e passaram depois; tipos, lint, auditoria, testes e navegador.
- **Pipeline do push anterior:** falhou no navegador. Causa provável: o teste lia o painel
  com uma função que espera o elemento, justo quando a partida acabava. Corrigido, sem
  reproduzir a corrida de propósito.
- **Erros no próprio trabalho:** a primeira versão fez a sala crescer (extraída em seguida);
  quatro testes de navegador ainda supunham bots instantâneos; dois roteiros de edição não
  rodaram por erro de aspas no terminal. Repetindo a bateria apareceu uma falha antiga: um
  teste comprava o Santuário e passava a vez sem responder à escolha (corrigido).
- **Arte:** nenhuma imagem gerada.
- **Revisão humana:** pendente.

## 2026-11-28: quatro defeitos de regra (Aula 18)

- **Pedido:** começar pelos quatro defeitos de regra (ADR 0001, itens 9, 11, 13 e 15).
- **Gerado pela IA:** correções no motor; campo `endGameBonus` e condição `hasMastery`; testes
  de regra e um teste que envia valores sem sentido em toda mensagem com argumento; testes de
  nocaute passam a usar o dragão; aula 18.
- **Verificação:** regras conferidas no manual e nas fotos das cartas; testes falharam antes e
  passaram depois; retratos regravados uma correção por vez, com cada partida alterada
  explicada pela regra; testes, tipos, lint, auditoria e navegador; container com 6 partidas
  completas.
- **Achados além do pedido:** três outras mensagens aceitavam valores inválidos (corrigidas);
  suprimento de cubos não modelado (ADR 0001, item 21, não implementado).
- **Erro no próprio teste:** a sala escolhida como Mercado não era um Mercado.
- **Revisão humana:** pendente.

## 2026-11-27: commit, push e fins de linha

- **Pedido:** commit e push.
- **Erro da própria IA:** roteiros de edição converteram o fim de linha duas vezes; arquivos
  foram gravados com retorno duplicado, 10 deles já no push anterior. Percebido na contagem de
  linhas alteradas de um commit, antes deste push.
- **Gerado pela IA:** quatro commits da rodada; um quinto que converte para LF, adiciona
  `.gitattributes` e um teste que barra a volta; push da branch.
- **Verificação:** o teste falhou antes e passou depois; ignorando o fim de linha, só os dois
  arquivos novos mudaram; verificação completa local; pipeline verde nos três jobs.
- **Revisão humana:** pendente.

## 2026-11-27: vulnerabilidades e animações (Aulas 16 e 17)

- **Pedido:** tratar as vulnerabilidades, testar e conferir se as animações são boas, fiéis e
  imersivas sem atrapalhar o jogo.
- **Gerado pela IA:** atualização de dependências; troca de `colyseus` por `@colyseus/core`;
  `audit-gate` com lista de exceções; camada `effects/`, cena do dragão, selos, faixa para
  celular, peão deslizante, carta saindo; correção do selo sobre a carta errada e dos recursos
  sobrepostos no celular; testes; aulas 16 e 17.
- **Verificação:** testes de unidade e de navegador, incluindo fidelidade (cubos e dano contra
  o registro) e clique atravessando a cena; fotos em computador e celular; medição de quadros
  (engasgo de até 270 ms apenas no primeiro desenho do dragão; depois 10 a 30 ms); imagem
  Docker reconstruída.
- **Erros encontrados no próprio trabalho:** um teste instável causado pelo atraso novo dos
  avisos; selos cobrindo a pontuação e invisíveis no celular, vistos nas fotos.
- **Arte:** nenhuma imagem gerada; o dragão é um caractere do sistema, provisório.
- **Revisão humana:** pendente.

## 2026-11-27: pipeline no GitHub Actions (Aula 15)

- **Pedido:** commitar a R4 e fazer a pipeline no GitHub Actions.
- **Gerado pela IA:** três commits (correção do mapa, R4, documentos); `ci.yml` com três
  jobs; scripts `typecheck` e `lint`; correção da escolha de porta no teste de integração;
  aula 15.
- **Verificação:** a correção do mapa passou nos testes de navegador sozinha, antes da R4;
  passos da pipeline repetidos em container Linux (12 rodadas de testes sem falha), testes
  de navegador no Chrome e imagem Docker saudável. Após o push autorizado, a primeira
  execução no GitHub passou nos três jobs.
- **Achado:** teste do servidor falhou uma vez no Linux; havia portas recusadas pelo `fetch`
  na faixa sorteada (causa provável, não comprovada).
- **Revisão humana:** pendente.

## 2026-11-27: R4, interface (Aula 14)

- **Pedido:** commitar a R3 e começar a R4.
- **Autorização:** download de Zustand 5.1.0 e Storybook 10.6.7 aprovado antes da instalação;
  telemetria do Storybook desligada.
- **Gerado pela IA:** commit da R3; correção do mapa encoberto (com teste); separação em
  `screens/`, `components/`, `hooks/`, `state/`, `net/` e `notices/`; store Zustand; avisos
  por eventos; `compareStandings`; 43 histórias; 7 testes de avisos; aula 14.
- **Verificação:** fotos das telas antes e depois idênticas, salvo meio pixel de texto que já
  variava; 196 testes de unidade e integração; 10 execuções de navegador; teste de avisos
  falhou com a ligação desfeita de propósito; 43 histórias abertas sem erro; tipos e lint sem
  avisos; imagem Docker sem as ferramentas novas e 6 partidas completas.
- **Erros da própria IA:** na R3, afirmou que o acaso dos testes estava fixo e não estava; um
  recorte do script truncou duas funções (detectado na compilação e refeito).
- **Revisão humana:** pendente.

## 2026-11-27: R3, testes no navegador (Aula 13)

- **Pedido:** commitar a correção do bot e começar a R3.
- **Autorização:** instalação do Playwright 1.65.1 aprovada antes do download.
- **Gerado pela IA:** commit do bot; `e2e/` (configuração, Page Object, apoio, 7 cenários);
  salas do mapa como botões acessíveis por teclado; janelas de decisão como diálogos; aula 13.
- **Verificação:** 8 execuções de teste (7 cenários, um deles também em celular) passando em
  3 rodadas seguidas e novamente após ajustes; falha confirmada diante de um defeito
  introduzido de propósito; 189 testes de motor e servidor; tipos; lint sem aviso novo; imagem
  Docker sem o Playwright e 6 partidas completas.
- **Erro encontrado:** um seletor do teste casava com duas partes da tela.
- **Revisão humana:** pendente.

## 2026-11-27: correção do bot (Aula 12)

- **Pedido:** commitar a R2 e corrigir o bot.
- **Gerado pela IA:** três commits da R2; testes de rota (antes da correção); `botRoute.ts`
  (Dijkstra); novo passo de movimento em `bot.ts`; aula 12.
- **Verificação:** 5 testes falharam antes e passaram depois; 189 testes; checagem de tipos;
  500 partidas simuladas antes e depois (terminam: 70 → 500; escapes: 0 → 752); 6 partidas
  pelo container, todas até o fim, sem erro.
- **Erro encontrado:** o teste do cadeado passava antes da correção, por coincidência; foi
  reforçado.
- **Retratos:** regravados de propósito.
- **Revisão humana:** pendente.

## 2026-11-27: R2, servidor (Aula 11)

- **Pedido:** commitar o fechamento da R1 e começar a R2.
- **Gerado pela IA:** commits; `lobby.ts`, `gameActions.ts`, `stateMirror.ts`, `bot.ts`,
  `roomCodes.ts`, `roomLog.ts`, `schema.ts`; `pendingJson` e mensagem `events` (servidor e
  navegador); 23 testes novos; `tsconfig.test.json`; aula 11.
- **Verificação:** retrato do bot idêntico após reorganizar, e falhou diante de um defeito
  introduzido de propósito; testes novos de protocolo falharam antes da implementação; 184
  testes; tipos e build; escolha, descarte e teleporte conferidos no navegador com um servidor
  temporário que forçava as cartas; 6 partidas pelo container sem parada nem erro.
- **Erros encontrados:** um teste do bot montava uma sala cujo artefato estava fora da partida;
  um teste importava um tipo inexistente (o Vitest não confere tipos).
- **Achado, não corrigido:** o bot oscila perto da Entrada (ADR 0001, item 17).
- **Revisão humana:** pendente.

## 2026-11-27: fim da R1 e trilha de dados (Aula 10)

- **Pedido:** commitar a correção das gemas, fechar a R1 e incluir qualificações de dados de uma
  vaga colada na conversa.
- **Gerado pela IA:** commit das gemas; `state.ts`, `journal.ts`, `setup.ts`, `turn.ts`,
  `gameEnd.ts`, `dangers.ts`, eventos de turno e fim de jogo, testes, aula 10,
  `docs/dados/PLANO-DADOS.md`.
- **Verificação:** retratos anteriores inalterados; 161 testes; checagem de tipos; sem `if` por
  id de carta nem ciclo de importação; 12 partidas pelo container sem parada (3 terminaram, 9
  atingiram o limite de 200 turnos do roteiro).
- **Testes alterados:** os que chamavam métodos privados movidos para outros módulos.
- **Erro no roteiro de teste:** a primeira versão tratou o limite de turnos como travamento.
- **Revisão humana:** pendente.

## 2026-11-27: correção das gemas (Aula 09)

- **Pedido:** commitar o passo 6 e corrigir as gemas.
- **Gerado pela IA:** commit do passo 6; `gems.test.ts` (antes da correção); ajuste dos dados e
  das descrições das 5 gemas; aula 09.
- **Verificação:** 15 casos falhando antes e passando depois; 157 testes; imagens de outras 4
  cartas de item com efeito ao adquirir e do Cave Troll conferidas, sem divergência; das 80
  partidas de caracterização mudaram exatamente as 70 com compra de gema.
- **Não verificado:** efeitos dos demais monstros e devices contra a arte.
- **Revisão humana:** pendente.

## 2026-11-27: R1, passo 6 (Aula 08)

- **Pedido:** commitar a correção e seguir pelas cartas.
- **Gerado pela IA:** commit da correção; teste de nocaute ao lutar; `effects.ts`,
  `acquisition.ts`, `dungeonRow.ts`, testes de eventos, aula 08.
- **Verificação:** teste novo falha sem a correção; 142 testes, checagem de tipos e retratos
  inalterados; 4 partidas pelo container com 59 compras, 10 lutas e 21 cartas da Reserva.
- **Problema no roteiro de teste:** a primeira execução parou ao encerrar um turno; causa
  provável: o roteiro não jogava cartas compradas durante o turno.
- **Erro da IA de 08/2026:** respondeu que o efeito das gemas ao adquirir estava correto. As
  imagens das cartas mostram que o jogador tinha razão.
- **Revisão humana:** pendente.

## 2026-11-27: correção do travamento por nocaute (Aula 07)

- **Pedido:** commitar o passo 5 e corrigir o travamento.
- **Gerado pela IA:** commit do passo 5; `knockout.test.ts` (escrito antes da correção),
  `passTurnIfKnockedOut`, aula 07.
- **Verificação:** 5 testes falhando antes e passando depois; 137 testes no total; das 80
  partidas de caracterização, 12 não terminavam e passaram a terminar, e só elas mudaram;
  pelo container, com dois jogadores, o nocaute no próprio turno passou a vez e a partida
  chegou ao fim.
- **Revisão humana:** pendente.

## 2026-11-27: R1, passo 5 (Aula 06)

- **Pedido:** commitar o passo 4 e seguir pelo movimento.
- **Gerado pela IA:** commit do passo 4; `movement.ts`, `roomEntry.ts`, `treasures.ts`, testes
  de eventos, aula 06.
- **Verificação:** 131 testes, checagem de tipos e retratos inalterados.
- **Bugs encontrados (anteriores à refatoração, não corrigidos):** nocaute no próprio turno
  trava a partida (confirmado por teste temporário); túnel com monstro permitido mesmo quando o
  dano completaria a vida (lido no manual e no código).
- **Revisão humana:** pendente.

## 2026-11-27: R1, passo 4 (Aula 05)

- **Pedido:** commitar os passos 1 a 3 e seguir pelo dragão.
- **Gerado pela IA:** dois commits; `dragon.ts`, `countdown.ts`, `events.ts`, testes de eventos,
  aula 05.
- **Verificação:** 128 testes, checagem de tipos, retratos inalterados; imagem Docker
  reconstruída e 15 turnos jogados contra o bot pelo container.
- **Problema encontrado:** uma reconstrução anterior do Docker travou por mais de 10 minutos e
  foi encerrada; a seguinte terminou em 11 s. Causa não identificada.
- **Revisão humana:** pendente.

## 2026-11-27: R1, passos 1 a 3 (Aula 04)

- **Pedido:** fazer o commit e começar a refatoração do motor.
- **Gerado pela IA:** quatro commits da linha de base; `pending.ts`, `market.ts`, `scoring.ts`;
  ajustes no servidor e nos testes; aula 04.
- **Verificação:** 124 testes e checagem de tipos depois de cada passo; retratos de
  caracterização sem nenhuma alteração.
- **Testes alterados:** os que liam os três campos antigos foram adaptados ao novo formato.
- **Erro da IA:** um primeiro comando de edição falhou por aspas antes de alterar qualquer arquivo.
- **Revisão humana:** pendente.

## 2026-11-27: rede de segurança (Aula 03)

- **Pedido:** começar refatorando todo o código; opinião sobre o que mais o plano precisa.
- **Gerado pela IA:** teste de caracterização do motor, teste de integração do servidor, scripts
  `npm test`, ADR 0002, aula 03.
- **Verificação:** `npm test` verde em 5 execuções seguidas (115 do motor, 8 do servidor);
  4 alterações propositais no motor, todas detectadas pela caracterização.
- **Erro da IA corrigido:** o teste de reconexão travava ao sair de uma conexão já encerrada.
- **Não verificado:** os arquivos de teste do servidor não passam por checagem de tipos.
- **Revisão humana:** pendente.

## 2026-11-27: SOLID e GRASP (Aula 02)

- **Pedido:** obedecer SOLID e GRASP.
- **Gerado pela IA:** `CLAUDE.md`, ADR 0001, aula 02; `engine/src/conditions.ts` e a remoção das
  regras presas a `card.id` no motor.
- **Verificação feita pela IA:** 111 testes do motor; checagem de tipos de motor, servidor e cliente.
- **Erro anterior da IA:** o `if` por id do Mercador Kobold, escrito pela IA em 08/2026, violava OCP.
- **Achado não corrigido:** comprar o Invoker of the Ancients concede teleporte sem jogar a carta.
- **Imagem Docker:** reconstruída depois da mudança; container `healthy`.
- **Não verificado:** partida jogada no navegador depois desta mudança.
- **Revisão humana:** pendente.

## 2026-11-27: containerização (Aula 01)

- **Ferramenta:** Claude Code.
- **Pedido:** ensinar e fazer ao mesmo tempo; primeiro passo para o jogo ficar sempre no ar.
- **Gerado pela IA:** `Dockerfile`, `.dockerignore`, `compose.yaml`, `docs/aulas/01-docker.md`;
  ajuste da URL do servidor em `useClankRoom.ts`; `tsx` movido para `dependencies`.
- **Verificação feita pela IA:** imagem construída; container `healthy`; `/health` 200;
  processo com usuário `node`; sala criada e partida iniciada pelo navegador; 111 testes do
  motor e checagem de tipos do servidor.
- **Não verificado:** construção para ARM64 (servidor da Oracle); HTTPS/WSS; várias pessoas jogando.
- **Revisão humana:** pendente.
- **O que aprendi / corrigi:** _preencher._
