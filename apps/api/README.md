# Memorinhas — API

API NestJS do Memorinhas: autenticação JWT, loja única, produtos, pedidos, frete, ofertas, notificações, e-mail e upload para S3/Floci (ou filesystem local).

Produção: https://api.memorinhas.com

## Pré-requisitos

- Node.js 22+ (20+ mínimo)
- npm
- Docker (PostgreSQL + Floci via `docker compose`)

## Como rodar

### API no host (dev)

```bash
cp .env.example .env
docker compose up -d db floci
npm install            # na raiz do monorepo
npm run s3:init
npm run mig:run
npm run start:dev
```

- Health check: http://localhost:3001/api/v0/system-check
- Swagger: http://localhost:3001/api/v0

O serviço de banco no compose chama-se **`db`** (não `memorinhas_db`, que é o nome do database). O Postgres é publicado em `DB_HOST_PORT` (padrão `5433`).

Atalho a partir da raiz: `npm run infra` sobe `db` + `floci`, inicializa o bucket e roda as migrations.

### API no Docker

```bash
cp .env.example .env
npm run deploy         # docker compose up -d --build
```

Sobe `db`, `floci` e `api`. A API é publicada em `127.0.0.1:${API_HOST_PORT}` (padrão `3001`) e aplica migrations automaticamente em produção.

### Tunnel (Cloudflare)

A API pública usa o `server-tunnel` do homelab (`n8n/cloudflare/config.yml`):

- Hostname: `api.memorinhas.com` → `http://localhost:3001`
- DNS: a zona `memorinhas.com` fica em outra conta Cloudflare — crie um CNAME `api` → `9390a879-610b-48cb-a3b8-6932dde5eafe.cfargotunnel.com` (proxied) no DNS da zona
- Depois reinicie: `docker compose -f ../n8n/docker-compose.yml restart cloudflared`

Não há container de tunnel neste compose — o `homelab-cloudflared` já faz o proxy. Como o socket chega de `127.0.0.1`, a API configura `trust proxy` para o rate limit usar o IP real do cliente.

## Scripts

```bash
npm run start:dev    # desenvolvimento com watch
npm run build
npm run start:prod
npm run deploy       # docker compose up -d --build
npm run lint
npm run test
npm run test:e2e
npm run mig:create -- MinhaMigration
npm run mig:generate -- MinhaMigration
npm run mig:run
npm run mig:revert
npm run db:reset     # drop + migrations (destrutivo)
npm run s3:init      # cria o bucket no Floci/AWS
npm run infra:up     # db + floci + bucket + migrations
```

## Stack

| Área | Tecnologia |
| ---- | ---------- |
| Framework | NestJS 11 |
| Banco | PostgreSQL 16, TypeORM |
| Auth | Passport JWT + Local |
| Docs | Swagger / OpenAPI |
| Mail | Nodemailer + Handlebars |
| Storage | S3 (AWS/Floci) ou filesystem local |
| Validação | class-validator, class-transformer |

## Single-tenant (ADR-001)

Cada instalação tem **exatamente uma loja**. A invariante é garantida em três camadas:

1. `StoreService.getCanonicalStore` é o único ponto de leitura da loja canônica.
2. O índice único `UQ_stores_single_row` impede uma segunda linha em `stores`.
3. A UI do web não tem seleção/troca de loja.

O resolver responde:

- `0` lojas → `404` (`api.store.not.found`)
- `1` loja → retorna a loja
- `2+` lojas → erro de configuração, sem escolher nenhuma

**Antes de aplicar a migration `EnforceSingleStore` em produção**, confira:

```sql
SELECT count(*) FROM stores;
SELECT id, brand_url, created_at FROM stores ORDER BY created_at;
```

Se houver mais de uma linha, a migration falha de propósito com a lista de lojas; resolva a duplicata antes do deploy.

## Módulos

```
src/
├── auth/                     # Login, JWT, reset de senha
├── user/                     # Usuários
├── roles/                    # Papéis (RBAC)
├── store/                    # Loja canônica e keepers
├── product/                  # Produtos e preços
├── product-types/            # Tipos de produto
├── product-attribute-fields/ # Campos de produto
├── order/                    # Pedidos e frete
├── offer/                    # Ofertas
├── share/                    # Página de compartilhamento e sitemap
├── notification/             # Notificações in-app
├── mail/                     # E-mails transacionais e mensageria
├── storage/                  # Upload/download (público e autenticado)
├── feature-flags/            # Flags via ambiente
├── security/                 # Guards e decorators
├── config/                   # app.config, orm.config
├── database/                 # Migrations e seeds
└── helpers/                  # Utilitários
```

## Uploads

- `POST /storage/upload/public` (customizador, sem login):
  - aceita somente PNG, JPEG, WebP, GIF e AVIF;
  - valida extensão, MIME declarado e assinatura real do arquivo;
  - limite padrão de 40 MB e 10 requisições/min por IP.
- `POST /storage/upload` (autenticado): mesmos formatos + PDF, limite padrão de 40 MB.
- SVG, HTML, executáveis e arquivos com conteúdo divergente do MIME são rejeitados.
- `GET /storage/files` envia `X-Content-Type-Options: nosniff`; tipos não reconhecidos são servidos como `application/octet-stream`.

## Variáveis de ambiente

Copie `.env.example` para `.env`. Principais:

| Variável | Descrição | Padrão |
| -------- | --------- | ------ |
| `PORT` | Porta da API | `3001` |
| `API_VERSION` | Prefixo da API | `v0` |
| `FRONTEND_URL` | Origin do frontend | `http://localhost:3000` |
| `APP_PUBLIC_URL` | URL pública da API | `https://api.memorinhas.com` |
| `APP_NAME` | Nome da aplicação | `Memorinhas` |
| `STORE_NAME` | Nome da loja criada no seed | `Memorinhas` |
| `STORE_BRAND_URL` | Identificador da loja no seed | `memorinhas` |
| `DB_*` | Conexão PostgreSQL | ver `.env.example` |
| `DB_HOST_PORT` | Porta do Postgres no host | `5433` |
| `JWT_SECRET_KEY` | Segredo JWT | — |
| `MAIL_DRIVER` | `smtp` / `ethereal` / `console` | `console` |
| `STORAGE_DRIVER` | `s3` ou `local` | `s3` |
| `UPLOAD_DIR` | Diretório do storage local | `./uploads` |
| `AWS_*` | Endpoint, bucket e credenciais S3/Floci | ver `.env.example` |
| `PUBLIC_UPLOAD_MAX_BYTES` | Limite do upload público | `41943040` |
| `AUTH_UPLOAD_MAX_BYTES` | Limite do upload autenticado | `41943040` |
| `PUBLIC_UPLOAD_RATE_LIMIT` | Requisições/min por IP no upload público | `10` |
| `SYSTEM_ADMIN_*` | Admin criado no seed | — |

`STORE_NAME` e `STORE_BRAND_URL` fazem parte do onboarding de deploy: a migration de seed cria a loja canônica usando esses valores. Depois do primeiro deploy, a loja é editada pelo painel admin.

## Migrations e seed

- Migrations versionadas em `src/database/migrations`.
- O seed inicial (`1796580000000-seed-initial-data`) cria papéis, admin (se `SYSTEM_ADMIN_*` estiver definido), loja canônica, tipos de produto e campos.
- O seed só cria a loja se `stores` estiver vazio.
- Em produção (`NODE_ENV=production`), `migrationsRun` aplica migrations no boot.

## Frontend

O web espera a API em:

```env
VITE_API_URL=http://localhost:3001
VITE_API_VERSION=v0
```

Em produção (Firebase Hosting): `VITE_API_URL=https://api.memorinhas.com`.

## Licença

MIT — veja [LICENSE](LICENSE).
