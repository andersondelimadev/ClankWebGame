# Trilha de dados: ETL, DataOps, desempenho, TensorFlow e GCP

- **Origem:** lista de qualificações de vaga enviada em 27/11/2026.
- **Status:** planejada; nada implementado.

## Por que este projeto serve

O motor agora registra **eventos tipados** de tudo o que acontece (R1). Isso é uma fonte de
dados pronta: partidas viram dados, dados viram análise de equilíbrio do jogo e um modelo.

## Cobertura das qualificações

| Qualificação | Uso no projeto | Evidência | Fase |
|---|---|---|---|
| Arquitetura de ETL | Extrair eventos, limpar e montar tabelas de análise em Python | Pipeline idempotente e incremental, com diagrama | D1 |
| Operacional e relacional | PostgreSQL: modelo transacional da plataforma e modelo analítico separado; migrações, backup | Diagrama, migrações, restauração testada | 5 e D1 |
| Desempenho e operação de dados | Índices, `EXPLAIN ANALYZE`, particionamento se o volume justificar | Medidas antes e depois | D2 |
| DataOps | Pipeline versionado, testes de qualidade de dados, CI, agendamento e alerta | Pipeline que falha quando o dado está errado | D2 |
| Python, TensorFlow, algoritmos | Modelo que estima a chance de vitória; bot que escolhe caminhos | Comparação com uma regra simples, métricas | D3 |
| Docker e Kubernetes em dados | Etapas em contêiner; execução agendada como `CronJob` | Manifestos e execução registrada | D2 e 8 |
| Certificação GCP (diferencial) | Carga no BigQuery e roteiro de estudo | Consultas versionadas; certificado só se você fizer a prova | D1 e 9 |
| Graduação em TI | Nada a construir | Informar no currículo a situação real do curso | |

## Fluxo

```
motor (eventos) ─▶ servidor ─▶ bruto (PostgreSQL, JSON) ─▶ preparado ─▶ análise (estrela)
simulador ──────────────────▶        │                                   ├─▶ painel
                                     │                                   ├─▶ BigQuery
                                     └────────── treino (TensorFlow) ◀───┘
                                                       └─▶ FastAPI serve o modelo
```

Modelo analítico inicial: fato `acao` (uma linha por evento) e dimensões `partida`, `jogador`,
`carta` e `sala`.

## Fases

| Fase | Entrega | Pronto quando | Semanas |
|---|---|---|---|
| D1 Dados | Esquema, ETL em Python, carga no BigQuery | Rodar duas vezes não duplica dados; uma pergunta de negócio respondida por consulta | 3 |
| D2 DataOps e desempenho | dbt Core ou testes em Python, orquestração, CI, ajuste de consultas, backup | Dado inválido barra o pipeline; ganho de desempenho medido; restauração feita | 2–3 |
| D3 Modelo | Treino com TensorFlow e serviço em FastAPI | Modelo comparado a uma linha de base em partidas que não viu | 3 |

Entram depois da fase 5 (API Django), que cria o banco e passa a gravar as partidas.

O FastAPI, antes opcional, ganha função própria: servir o modelo.

## Cuidados

- **Volume:** partidas reais serão poucas. O simulador de partidas (base dos testes de
  caracterização) gera dados **sintéticos**, que devem ser identificados como tal. Um jogador
  automático não joga como gente; o modelo aprende o comportamento dele.
- **Dados pessoais (LGPD):** guardar identificador no lugar do nome nas tabelas de análise.
- **Máquina:** treino e orquestrador rodam no seu PC ou agendados; não disputam memória com o
  jogo no servidor. Medir antes de escolher Airflow ou algo mais leve.
- **SOLID e GRASP** valem também em Python.

## GCP: o que é gratuito

| Item | Condição (consultada em 27/11/2026; conferir) |
|---|---|
| BigQuery sandbox | Sem cartão; 10 GiB de armazenamento; 1 TiB de consulta por mês; tabelas expiram em 60 dias; pode haver recursos indisponíveis |
| Provas de certificação | **Pagas.** Referências: Cloud Digital Leader US$ 99, Associate Cloud Engineer US$ 125, Professional Data Engineer US$ 200; há descontos em programas específicos |

A carga no BigQuery precisa ser refeita do zero quando as tabelas expirarem: é um bom teste de
que o pipeline é reproduzível.

Fontes: https://docs.cloud.google.com/bigquery/docs/sandbox ·
https://cloud.google.com/learn/certification/cloud-engineer ·
https://cloud.google.com/learn/certification/data-engineer ·
https://cloud.google.com/learn/certification/cloud-digital-leader
