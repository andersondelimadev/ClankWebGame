# ADR 0001: SOLID e GRASP como requisito

- **Data:** 27/11/2026
- **Status:** aceito

## Contexto

O projeto vai ganhar serviços em outras linguagens e serve de portfólio. O código atual cresceu
corrigindo bugs de playtest e concentrou responsabilidades.

## Decisão

Seguir as regras de `CLAUDE.md`. O código existente é refatorado aos poucos, sempre protegido
por testes, junto com a fase que mexer nele. Não haverá reescrita geral.

## Diagnóstico inicial

| # | Problema | Princípio | Quando resolver | Estado |
|---|---|---|---|---|
| 1 | Cartas tratadas por `id` dentro do motor | OCP, Polimorfismo | agora | **resolvido** |
| 2 | `GameEngine` (cerca de 1.070 linhas) cuida de turno, movimento, mercado, dragão, pontuação e log | SRP, Alta coesão | antes da API Django | aberto |
| 3 | Três campos de pendência (`pendingChoice`, `pendingTeleport`, `pendingDiscardChoice`); cada novo tipo muda motor, servidor e cliente | OCP, Variações protegidas | antes do Zustand | aberto |
| 4 | `ClankRoom.ts` (cerca de 610 linhas) mistura transporte, sincronização, IA do bot e códigos de sala | SRP, Controlador | fase de pipeline | aberto |
| 5 | A interface decide os avisos lendo o texto em português do log | Baixo acoplamento, DIP | fase Zustand (eventos tipados) | aberto |
| 6 | `App.tsx` e `GameScreen.tsx` se importam mutuamente | Baixo acoplamento | fase Storybook | aberto |
| 7 | `GameScreen.tsx` (cerca de 1.060 linhas) | SRP | fases Zustand e Storybook | aberto |
| 8 | `buyMarketItem` ramifica por tipo de item | OCP | junto com o item 2 | aberto |

Observação: `GameScreen.tsx` contém um caractere nulo no texto, e algumas ferramentas o tratam
como binário. Corrigir junto com o item 7.

## Consequências

- Mais arquivos e alguma indireção.
- Refatorações precisam de testes; servidor e cliente ainda não têm, o que torna os itens 4 a 7
  mais arriscados até a fase de pipeline.
