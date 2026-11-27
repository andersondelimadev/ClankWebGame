# ADR 0002: refatorar antes das próximas fases

- **Data:** 27/11/2026
- **Status:** aceito. R1 concluída em 27/11/2026, com uma ressalva (ADR 0001, item 16); R2 concluída em 27/11/2026; R3 concluída em 27/11/2026 (aula 13); R4 concluída em 27/11/2026 (aula 14)

## Contexto

Pedido: refatorar todo o código antes de avançar. Motor, servidor e interface têm cerca de
6.700 linhas. Antes desta decisão, só o motor tinha testes.

## Decisão

Refatorar por etapas, cada uma com rede de segurança antes e um critério de término.

| Etapa | Conteúdo | Pronto quando |
|---|---|---|
| R0 | Rede de segurança e linha de base commitada | `npm test` verde; commit feito; pipeline rodando os testes a cada push |
| R1 | Motor: itens 2, 3 (lado do motor) e 8 do ADR 0001, e emissão de **eventos tipados** para as animações | Nenhum arquivo do motor com mais de uma responsabilidade; retratos inalterados |
| R2 | Servidor: itens 3 (lado do servidor) e 4 | `ClankRoom` só recebe e delega; bot, códigos de sala e sincronização separados e testados |
| R3 | Testes de ponta a ponta da interface | Partida completa automatizada no navegador |
| R4 | Interface: itens 5, 6 e 7, **junto com Zustand e Storybook** | Estado em stores; componentes com stories; avisos por eventos tipados |

A interface não é refatorada duas vezes: R4 é a execução das fases Zustand e Storybook.
Depois da R4 vem a fase **Visual e animações** (`docs/visual/PLANO-VISUAL.md`).

Correções de bug ficam em mudanças separadas.

## Fora da refatoração, mas necessário

| Item | Quando |
|---|---|
| Pipeline de testes: **feita** no GitHub Actions, verde na primeira execução em 27/11/2026 (aula 15); Azure Pipelines fica para quando houver conta Microsoft | R0 |
| Dependências vulneráveis | **Tratadas** em 27/11/2026: de 28 alertas para 7, todos justificados em `scripts/audit-allowlist.json` com revisão até 28/02/2027; a pipeline barra novos (aula 16) |
| `nanoid`: a correção exige migrar para o Colyseus 0.18 | Antes do prazo de revisão |
| Servidor fora do ar | Depois de R2, ou antes se alguém precisar jogar |
| Teleporte ao comprar carta | Mudança própria |

## Consequência

O jogo continua fora do ar enquanto durar a refatoração, se o deploy ficar para depois de R2.
