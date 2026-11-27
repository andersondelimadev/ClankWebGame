# ClankWeb: instruções para o assistente de IA

Projeto de aprendizado: **ensinar enquanto faz** (conceito, implementação, verificação, aula em
`docs/aulas/` e registro em `docs/ia/registro.md`). Plano em `docs/PLANO.md`.

## SOLID e GRASP são obrigatórios

Valem para todo código novo ou alterado, em qualquer linguagem.

1. **SRP / Alta coesão:** um módulo tem um motivo para mudar. Não aumentar `game.ts`,
   `ClankRoom.ts` ou `GameScreen.tsx` com responsabilidade nova: extrair.
2. **OCP / Variações protegidas:** carta, condição ou ação nova entra por dados ou por nova
   implementação. Proibido `if (card.id === ...)` e cadeias de `if` por tipo que crescem.
3. **LSP:** implementações de um contrato são intercambiáveis, sem `instanceof` no consumidor.
4. **ISP:** contratos pequenos; ninguém depende do que não usa.
5. **DIP / Indireção:** regras não importam rede, banco ou UI. Dependências externas (relógio,
   aleatoriedade, persistência) entram por parâmetro, como o `rng` do motor.
6. **Especialista na informação:** o comportamento fica junto dos dados de que precisa.
7. **Criador:** cria o objeto quem o contém ou tem os dados para isso.
8. **Controlador:** `ClankRoom` e rotas só recebem a entrada e delegam.
9. **Baixo acoplamento:** sem ciclos de importação; UI não interpreta texto de log para decidir.
10. **Invenção pura:** criar um serviço sem equivalente no jogo quando isso melhorar coesão.
11. **Polimorfismo:** variação de comportamento por tipo vira estratégia, não condicional.

Sem excesso: não criar abstração antes de existir a segunda variação real, salvo para remover
uma violação concreta.

## Interface (`client/src`)

- `components/` recebe props e tem história no Storybook; quem lê a sessão são `App` e as
  telas em `screens/`.
- `net/` não conhece React; avisos vêm dos eventos (`notices/`), nunca do texto do registro.
- Nada por cima do mapa que possa receber ou bloquear cliques.
- Animação nasce de evento: regra em `effects/effectRules.ts` (pura e testada), sem cliques,
  com versão reduzida e sem atrasar a jogada.

## Como trabalhar

- Refatoração não muda comportamento e passa nos testes antes e depois.
- Correção de bug e refatoração vão em mudanças separadas.
- `npm run typecheck`, `npm run lint` e `npm test` antes de dizer que terminou; mudou a
  interface ou o protocolo, também `npm run test:e2e`. A pipeline (`.github/workflows/ci.yml`)
  roda os mesmos comandos.
- Ações do GitHub fixadas pelo commit, com a versão no comentário.
- `npm run audit` barra vulnerabilidade nova; exceção só com justificativa e prazo em
  `scripts/audit-allowlist.json`. Preferir remover a dependência.
- O repositório é público: nunca versionar chaves, senhas ou `.env`.
- Commit e push só quando pedidos.
