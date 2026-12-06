
FROM node:22-alpine AS deps

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN npm ci --omit=dev


FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN npm ci

COPY apps/api ./apps/api

WORKDIR /app/apps/api

RUN npm run build


FROM node:22-alpine AS runner

WORKDIR /app/apps/api

ENV NODE_ENV=production

COPY --from=deps /app/node_modules /app/node_modules
# O npm workspaces instala parte das dependências da API em apps/api/node_modules.
# Sem esta cópia o container falha com MODULE_NOT_FOUND (ex.: dotenv/config).
COPY --from=deps /app/apps/api/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/api/package.json ./package.json

# A API cria esse diretório no boot (mesmo usando S3). Como o processo
# roda como usuário `node`, o diretório precisa existir e ser gravável.
RUN mkdir -p /app/apps/api/uploads && chown -R node:node /app/apps/api/uploads

USER node

EXPOSE 3001

CMD ["node", "dist/main.js"]
