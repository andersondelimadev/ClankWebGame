# Imagem do ClankWeb: um processo Node que serve o site (client/dist) e o WebSocket
# do jogo na mesma porta. Construção em estágios: o que só serve para construir não
# vai para a imagem final.

# --- base: só os manifestos de dependências ---
# Copiados ANTES do código para o Docker reaproveitar o cache do `npm ci` enquanto as
# dependências não mudarem.
FROM node:24-alpine AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/
COPY engine/package.json engine/

# --- build: gera o site estático ---
FROM base AS build
RUN npm ci
COPY engine engine
COPY client client
RUN npm run build:client

# --- runtime: a imagem que de fato roda ---
FROM base AS runtime
ENV NODE_ENV=production PORT=2567
# Só dependências de produção, e só do servidor e do motor.
RUN npm ci --omit=dev --workspace=clank-server --workspace=@clank/engine \
  && npm cache clean --force
COPY engine/src engine/src
COPY engine/tsconfig.json engine/
COPY server/src server/src
COPY server/tsconfig.json server/
COPY --from=build /app/client/dist client/dist

# Nunca rodar como root.
USER node
EXPOSE 2567
WORKDIR /app/server
# `node` direto (sem `npm start`) para o processo receber o sinal de desligamento.
CMD ["node", "--import", "tsx", "src/index.ts"]
