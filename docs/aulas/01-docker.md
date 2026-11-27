# Aula 01: Docker

## O problema

"Funciona na minha máquina." O jogo precisa de Node numa certa versão, de dependências
instaladas e de um build. O Docker empacota tudo isso para rodar igual no seu PC e no servidor.

## Quatro palavras

| Termo | O que é | Comparação com Java/POO |
|---|---|---|
| Dockerfile | Receita de construção | Código-fonte |
| Imagem | Pacote pronto e imutável | Classe |
| Container | Imagem em execução | Objeto |
| Compose | Arquivo que sobe um ou vários containers juntos | A montagem do sistema |

## O que foi criado

- `Dockerfile`: três estágios (`base`, `build`, `runtime`).
- `.dockerignore`: o que nunca entra na construção.
- `compose.yaml`: porta, reinício automático e verificação de saúde.

## Ideias para saber explicar em entrevista

1. **Cache de camadas.** Cada instrução vira uma camada. Os `package.json` são copiados antes
   do código: mudar uma linha de código não reinstala as dependências.
2. **Multi-stage.** O estágio `build` tem Vite e TypeScript. A imagem final recebe só o site
   pronto (`COPY --from=build`).
3. **Usuário sem privilégio.** `USER node`: se alguém invadir o processo, não é root.
4. **Healthcheck.** "Processo rodando" é diferente de "respondendo". O Docker consulta `/health`.
5. **Variável de build x de execução.** O Vite grava `VITE_*` dentro do JavaScript na hora do
   build. Por isso o cliente agora descobre o servidor pelo endereço da própria página.
6. **Sinais.** O comando é `node` direto, com `init: true`, para o desligamento chegar ao processo.

## Dois erros que a mudança evitou

- `tsx` estava em `devDependencies`, mas o servidor precisa dele para rodar. A imagem de
  produção (`--omit=dev`) não subiria. Foi movido para `dependencies`.
- O cliente publicado, sem `VITE_SERVER_URL`, tentaria conectar em `localhost`.

## Comandos

```bash
docker compose up --build -d   # constrói e sobe em segundo plano
docker compose ps              # estado e saúde
docker compose logs -f         # logs ao vivo (Ctrl+C sai)
docker compose exec jogo sh    # entra no container
docker compose down            # para e remove
```

Jogo em http://localhost:2567

## Medições (27/11/2026, na máquina local)

| Medida | Valor |
|---|---|
| Construção da imagem | cerca de 71 s |
| Tamanho da imagem | 574 MB |
| Memória em uso, ocioso | cerca de 71 MiB |
| `GET /health` | 5 a 18 ms |
| Criar sala, pelo navegador | 131 ms |
| Começar partida (1 jogador) | 104 ms |

Medidas locais não incluem a internet. Repetir no servidor.

## Exercícios

1. Rode `docker compose up --build -d` duas vezes e explique por que a segunda é mais rápida.
2. Mude um texto em `client/src/App.tsx`, reconstrua e veja quais etapas saem do cache.
3. Rode `docker history clankweb-jogo:local` e descubra qual camada mais pesa nos 574 MB.
4. Pare o processo de dentro do container e observe o `restart: unless-stopped`.

## Perguntas para se testar

- Qual a diferença entre imagem e container?
- Por que copiar os `package.json` antes do código?
- O que acontece com as partidas quando o container reinicia? Por quê?
