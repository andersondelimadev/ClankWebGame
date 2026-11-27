# Aula 15: a pipeline no GitHub Actions

## O que é

Um conjunto de comandos que o GitHub roda **sozinho, em uma máquina limpa**, a cada envio.
Responde a uma pergunta: "isto funciona fora do meu computador?". O arquivo é
[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml). **CI** (integração contínua)
confere; **CD** (entrega contínua) publica, e ficará para quando houver servidor.

## As peças

| Peça | O que é | Neste projeto |
|---|---|---|
| `on` | quando roda | envio, pedido de integração (PR) ou botão manual |
| `job` | um grupo de passos em uma máquina própria | `verificar`, `navegador`, `imagem` |
| `needs` | ordem entre jobs | os dois últimos só rodam se o primeiro passar |
| `step` | um comando ou uma ação pronta | `npm ci`, `actions/checkout` |
| artefato | arquivo guardado da execução | imagens e gravações quando o navegador falha |

```
verificar (tipos, lint, 196 testes, build)
   ├── navegador (partidas no Chrome)
   └── imagem    (constrói o Docker, sobe e pergunta /health)
```

Falhar cedo é mais barato: se os tipos quebram, ninguém espera pelo navegador. E os dois
últimos rodam **em paralelo**.

## Decisões de segurança

- `permissions: contents: read`: o token da execução só lê.
- Ações fixadas pelo **commit** (`@3d3c42e…`), não pela etiqueta (`@v7`). Quem controla a
  ação pode mover uma etiqueta; um commit não muda.
- Nenhum segredo é usado. O repositório é público.

## Detalhes que valem entender

- `npm ci` instala exatamente o `package-lock.json` e falha se ele estiver desatualizado.
- `concurrency` cancela a execução antiga quando chega um envio novo.
- `if:` no primeiro job evita rodar duas vezes a PR de uma branch do próprio repositório.
- `--deny-warnings`: o lint está sem avisos; a pipeline mantém assim.
- A **auditoria** de dependências só informa (`continue-on-error`). Há 16 vulnerabilidades de
  produção conhecidas (1 crítica e 2 altas). Barrar agora deixaria a pipeline sempre
  vermelha, e pipeline sempre vermelha é ignorada. Corrigir e **então** passar a barrar.

## O que a simulação em Linux encontrou

Antes de enviar, os passos foram repetidos em um container Linux. Um teste do servidor falhou
uma vez e passou nas seguintes: um **teste instável**. Rodar de novo até passar esconderia o
problema.

Investigando, o teste sorteava a porta do servidor entre 3900 e 4399, e o `fetch` se recusa a
acessar duas portas dessa faixa (4045 e 4190). A falha não registrou a porta, então não dá
para afirmar que foi essa a causa. Duas mudanças:

1. o sistema operacional escolhe uma porta livre;
2. se o servidor não responder, o erro mostra a porta e a saída dele.

A segunda é a que garante o diagnóstico caso a causa tenha sido outra.

## Rodar os mesmos passos no seu computador

```bash
npm run typecheck
npm run lint -- --deny-warnings
npm test
npm run test:e2e
docker compose up --build --wait
```

## A primeira execução

A simulação não substitui a execução real. Em 27/11/2026 a primeira passou:

| Job | Duração aproximada |
|---|---|
| Tipos, lint e testes | 52 s |
| Imagem Docker | 36 s |
| Partidas no navegador | 55 s |

Do início ao fim, menos de 2 minutos. A página mostra um **aviso vermelho** mesmo com tudo
verde: é a auditoria, que falha de propósito sem barrar.

## Sua vez

Depois do envio, abra a aba **Actions** do repositório. Em uma branch de teste, quebre um tipo
de propósito, envie e veja qual job fica vermelho e quais nem começam.

## Perguntas para se testar

- Por que `navegador` depende de `verificar`?
- O que aconteceria se a ação fosse fixada em `@v7` e a etiqueta mudasse?
- Quando um teste instável pode ser simplesmente repetido?
