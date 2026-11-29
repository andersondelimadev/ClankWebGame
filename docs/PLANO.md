# Plano: ClankWeb como projeto de currículo (Pleno/Sênior)

Versão 0.1, escrita em 27/11/2026. Status: **proposta**, nada implementado.

## 1. Objetivos

1. Jogo no ar e **instantâneo**: sem servidor dormindo.
2. Praticar, de forma que dê para explicar em entrevista, o que se pede em vagas Pleno/Sênior.
3. Custo zero ou coberto por créditos gratuitos.
4. Documentar o uso de IA no desenvolvimento.

Regra de decisão: **cada tecnologia precisa de uma função real no sistema**. Se não tiver, fica fora.

## 2. Situação atual (verificada em 27/11/2026)

| Item | Estado |
|---|---|
| Cliente (Vercel) | Responde (HTTP 200) |
| Servidor (`clank-server-production.up.railway.app`) | **Fora do ar**: 404 `Application not found` em `/health` e `/room-code` |
| Código | Cerca de 6.700 linhas; `engine`, `server` e `client` em TypeScript |
| Testes | Só o motor de regras (111 testes na última execução, em 08/2026) |
| CI/CD, Docker | Não existem |
| Estado das partidas | Em memória: reiniciar o servidor derruba as partidas |
| Repositório | Público, com arte oficial do Clank! (ver `CREDITS.md`) |

Causa provável da queda e da demora de cerca de 1 minuto (**hipótese, não confirmada**): planos
gratuitos que desligam o serviço parado. Na documentação da Railway, o plano gratuito adormece
serviços ociosos, e o fim do período de teste interrompe os deploys. Conferir no painel da Railway.

## 3. "Sempre instantâneo"

### Metas mensuráveis

- `GET /health` responde em menos de 500 ms (p95), inclusive após horas sem uso.
- Ação no jogo reflete na tela em menos de 300 ms (p95), jogando do Brasil.
- Deploy não derruba partida em andamento (a partir da fase 8; antes disso, publicar fora do horário de jogo).

### Regras

- Servidor **sempre ligado**, em máquina virtual. Nada de escala até zero no servidor do jogo
  (Render gratuito, Railway gratuito, Cloud Run ou Container Apps com mínimo zero).
- Não depender de "ping para manter acordado".
- Monitor externo gratuito testando `/health` e avisando quando cair.
- Cliente mostra estado de conexão claro quando o servidor não responder.

### Onde hospedar

| Opção | Duração | Memória | Observação |
|---|---|---|---|
| **Oracle Cloud Always Free (A1)** | Sem prazo | 12 GB / 2 OCPU | Cabe o plano inteiro. Cadastro e capacidade podem falhar; contas só gratuitas podem ter instâncias ociosas recolhidas |
| Azure for Students | 12 meses, renovável como estudante; US$ 100 de crédito | 1 GiB na VM B2ats v2 (750 h/mês) | Sem cartão. Pouca memória: jogo e pouco mais. Disco pode ser cobrado |
| AWS (créditos) | Até 6 meses | Conforme a VM | Bom para demonstração, não para ficar no ar de graça |
| GCP | US$ 300 por 90 dias; e2-micro sempre gratuita | 1 GB (e2-micro, só EUA) | Latência maior; bom para demonstração com GKE |

**Decisão proposta:** Oracle em região brasileira como produção; Azure for Students como reserva;
AWS e GCP como demonstrações reproduzíveis por Terraform (criar, gravar, destruir).
Isso substitui a ideia anterior de produção em EC2: os créditos da AWS acabam.

Nenhum plano gratuito tem garantia de disponibilidade. A meta é perseguida, não prometida.

## 4. Arquitetura alvo

```
Navegador
  shell (React) ── remote "jogo" ── remote "perfil/ranking"     (Module Federation)
      │ WebSocket                    │ REST /api/v1
      ▼                              ▼
  Servidor de jogo               API da plataforma
  Node + Colyseus ── resultado ─▶ Django REST Framework ── PostgreSQL
                                       │ evento "partida encerrada"
                                       ▼
                                 Ranking: Java + Spring Boot
```

| Serviço | Função real |
|---|---|
| Node/Colyseus (existe) | Partidas em tempo real; o motor TypeScript continua sendo a única fonte das regras |
| Django REST | Contas, login (JWT), histórico de partidas, painel administrativo |
| Spring Boot | Cálculo de ranking (Elo) e classificação, com banco próprio (schema separado) |
| FastAPI | Servir o modelo de TensorFlow (fase D3). Django cobre o restante da API |

Trade-off assumido: três linguagens de servidor é mais do que um jogo deste tamanho precisa.
É uma escolha de aprendizado e será registrada como decisão de arquitetura (ADR).

## 5. Mapa: requisito → uso no projeto → evidência

| Requisito | Uso | Evidência para o recrutador | Fase |
|---|---|---|---|
| Azure DevOps | Boards (épicos, histórias, sprints) e Pipelines | Quadro e pipeline verdes | 0 e 2 |
| CI/CD | Testar, analisar, construir imagem e publicar | YAML do pipeline, histórico de deploys | 1 e 2 |
| Docker | Uma imagem por serviço, docker-compose local | `docker compose up` sobe tudo | 1 |
| Testes e qualidade | Vitest, Testing Library, Playwright, pytest, JUnit, SonarQube Cloud | Cobertura e quality gate | 2 em diante |
| Zustand | Substituir o estado de `useClankRoom.ts` por stores | ADR e componentes menores | 3 |
| Storybook | Cartas, modais, avisos, trilha de vida | Storybook publicado | 4 |
| API RESTful, Python, Django | `/api/v1`, OpenAPI, paginação, JWT, limite de requisições | Swagger público | 5 |
| Module Federation | Shell e dois remotes publicados separadamente | Publicar um remote sem republicar o shell | 6 |
| Java, Spring Boot | Serviço de ranking | API documentada e testada | 7 |
| Kubernetes, Terraform | k3s na VM, Helm, infraestrutura como código | `terraform apply` recria o ambiente | 8 |
| Observabilidade | Métricas, logs, alertas | Painel e alerta disparado em teste | 8 |
| AWS e GCP | Mesmo chart em outra nuvem | Vídeo curto e código | 9 |
| ETL, banco relacional, DataOps, desempenho, TensorFlow, GCP | Trilha de dados (`docs/dados/PLANO-DADOS.md`) | Pipeline, métricas e modelo | D1–D3 |
| Uso de IA | Seção 7 | `docs/ia/` | Todas |

## 6. Fases

Cada fase termina com algo funcionando. Duração é **estimativa** para cerca de 8 a 10 h por semana.

| # | Fase | Pronto quando | Semanas |
|---|---|---|---|
| 0 | Fundação | Quadro no Azure Boards; decisão sobre a arte; matriz de vagas; `docs/ia/` e primeiros ADRs | 1 |
| 1 | Jogo no ar e instantâneo | Docker; VM com HTTPS; monitor; metas da seção 3 medidas | 1–2 |
| 2 | Pipeline e qualidade | Cada push testa e analisa; deploy automático da `main` | 2 |
| 3 | Zustand (feito na R4) | Estado em stores; um E2E de partida passando antes e depois | 2 |
| 4 | Storybook (feito na R4, falta publicar) | Componentes extraídos de `GameScreen.tsx`, com stories e testes | 2 |
| V | **Visual e animações** (`docs/visual/PLANO-VISUAL.md`) | 16 momentos animados, arte original e sons | 3–4 |
| 5 | API Django | Login, histórico e OpenAPI; servidor de jogo grava o resultado | 3 |
| D1 | **Dados:** ETL, modelo analítico e BigQuery (`docs/dados/PLANO-DADOS.md`) | Pipeline sem duplicar dados | 3 |
| D2 | **DataOps e desempenho** | Qualidade de dados barrando o pipeline; ganho medido | 2–3 |
| D3 | **Modelo em TensorFlow**, servido por FastAPI | Comparado a uma linha de base | 3 |
| 6 | Module Federation | Shell e remotes com pipelines independentes | 2 |
| 7 | Ranking em Java | Ranking atualizado ao fim da partida | 2–3 |
| 8 | Kubernetes e observabilidade | k3s com Helm e Terraform; painéis e alertas; partidas preservadas no deploy | 3 |
| 9 | Demonstrações AWS e GCP | Ambiente criado, gravado e destruído | 1–2 |

Total estimado: 30 a 35 semanas, sem contar a refatoração do motor e do servidor. As fases 0 a 5
(com a V) já formam um portfólio apresentável.

A fase V vem depois das fases 3 e 4 e antes da 5. As fases D1 a D3 vêm depois da 5. Com este
tamanho, vale priorizar conforme o tipo de vaga: para vagas de dados, D1 a D3 antes das fases
6 e 7.

A fase 3 vem antes da 4 e da 6: separar estado e componentes evita federar um arquivo de mil linhas.

## 7. Documentação do uso de IA

```
docs/
  adr/                 decisões de arquitetura (contexto, opções, escolha, consequência)
  ia/
    politica.md        o que a IA pode fazer; nunca enviar segredos; revisão humana obrigatória
    registro.md        por entrega: ferramenta, pedido, o que gerou, como foi verificado, o que corrigi
    aprendizados.md    erros da IA e como foram pegos
CLAUDE.md              instruções do projeto para o assistente
```

Registrar o que de fato aconteceu, inclusive erros. O histórico já tem material: commits com
coautoria da IA e bugs achados em playtest depois de os testes passarem.

Regra pessoal: só entra no currículo o que eu consigo explicar e alterar sem ajuda.

## 8. Como planejar e acompanhar

- Azure Boards como fonte do trabalho: um épico por fase, histórias com critério de aceite.
- Sprints de 2 semanas; ao final, demonstração (vídeo curto) e atualização deste plano.
- Pronto = testado, no pipeline, documentado e registrado em `docs/ia/registro.md`.
- Uma fase por vez; mudança de rumo vira ADR.

## 9. Riscos

| Risco | Resposta |
|---|---|
| Arte oficial em projeto público | Tornar o repositório privado agora; para publicar, arte e nome próprios em repositório novo, sem o histórico |
| Escopo grande demais | Parar entre fases deixa sempre algo funcionando |
| Oracle recusar cadastro ou faltar capacidade | Azure for Students rodando só o jogo |
| Pipeline gratuito do Azure indisponível | A cota hospedada pode exigir assinatura vinculada; usar agente próprio |
| Cobrança inesperada | Alertas de orçamento em toda nuvem; destruir demonstrações |
| Planos gratuitos mudarem | Terraform e Docker permitem trocar de provedor |

## 10. Decisões (27/11/2026)

- Repositório **continua público**. O risco de direitos autorais da arte permanece; trocar a
  arte fica como tarefa em aberto. Nenhuma chave ou senha pode entrar no repositório.
- Conta existente: **Oracle**. Sem conta Azure (o Azure DevOps precisa só de uma conta Microsoft
  para começar; criar na fase 2).
- Interface: Claude Code cuida por enquanto.
- Não haverá matriz de vagas: os temas pedidos são o objetivo de aprendizado.
- Método: ensinar enquanto faz; uma aula por entrega em `docs/aulas/`.

Em aberto: horas por semana; região e capacidade A1 da conta Oracle.

## 11. Progresso

- [x] Aula 01: Docker
- [x] Aula 02: SOLID e GRASP, primeira refatoração
- [x] Aula 03: rede de segurança
- [ ] Refatoração R0 a R4 (`docs/adr/0002-ordem-da-refatoracao.md`), antes das próximas fases
  - [x] R0: rede de segurança e linha de base
  - [x] Pipeline no GitHub Actions, verde na primeira execução (aula 15)
  - [x] Correção: nocaute no próprio turno travava a partida
  - [x] Correção: gemas compravam carta ao serem adquiridas
  - [x] R1: motor refatorado e eventos tipados (aula 10)
  - [x] R2: servidor refatorado, protocolo com eventos (aula 11)
  - [x] Correção: o bot não buscava artefato nem terminava partidas (aula 12)
  - [x] R3: testes de ponta a ponta no navegador (aula 13)
  - [x] Correção: botão e avisos encobriam o topo do mapa
  - [x] R4: interface refatorada, com Zustand e Storybook (aula 14)
- [x] Vulnerabilidades tratadas; auditoria barrando na pipeline (aula 16)
- [x] Correções de regra: Mercado e entradas inválidas, teleporte na compra, túnel fatal e Olho de Dragão (aula 18)
- [ ] Fase V: visual e animações
  - [x] Animações disparadas por eventos, versão reduzida e testes (aula 17)
  - [ ] Arte própria do dragão (precisa de créditos do Figma, a autorizar)
  - [ ] Efeitos sonoros
- [x] Assistir aos bots: uma jogada por vez, modo espectador e controle de ritmo (aula 19)
- [x] Abandono assumido por bot, as 71 cartas completas e reposição da Masmorra no fim do turno (aula 20)
- [x] Vencedor pelo manual, aviso do dragão, bots com dois jeitos e de 2 a 4 para assistir, textos em português (aula 21)
- [ ] Servidor na Oracle

Requisito transversal: **SOLID e GRASP** em todo código (`CLAUDE.md` e `docs/adr/0001`).

## 12. Fontes consultadas em 27/11/2026

Conferir de novo na hora de criar cada conta; várias fontes são de terceiros.

- Azure Pipelines, jobs paralelos: https://learn.microsoft.com/en-us/azure/devops/pipelines/licensing/concurrent-jobs
- Azure for Students: https://azure.microsoft.com/en-us/free/students
- Railway, plano gratuito: https://docs.railway.com/pricing/free-plan
- Oracle, corte no plano gratuito: https://www.infoq.com/news/2026/07/oracle-cloud-free-tier-limits/
- AWS, plano gratuito: https://builder.aws.com/content/3Kkt4kNiDSUnO3n6db2weSNubzE/the-dollar0-aws-account-in-2026-free-plan-credits-guardrails
- Google Cloud, plano gratuito: https://www.cloudapicredits.com/guides/google-cloud-free-tier/
