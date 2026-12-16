# Memorinhas

Sistema de e-commerce para personalização e venda de produtos fotográficos (ímãs, porta-retratos e similares). Inclui vitrine pública, painel do lojista e painel administrativo.

## Arquitetura

Monorepo npm workspaces com **uma loja por instalação** (single-tenant, ADR-001). Não existe seleção ou troca de loja na UI nem no estado da aplicação.

```
memorinhas-sys/
├── apps/
│   ├── api/            # NestJS + PostgreSQL
│   └── web/            # React + Vite (vitrine, lojista, admin)
├── design_system/
└── package.json        # scripts do workspace
```

| Pasta | Stack | Porta padrão |
| ----- | ----- | ------------ |
| `apps/web` | React 19, Vite, Tailwind, TanStack Query, Zustand | `3000` |
| `apps/api` | NestJS 11, TypeORM, PostgreSQL 16 | `3001` |
| PostgreSQL (Docker) | `postgres:16-alpine`, serviço `db` | `5433` no host |
| Storage (Docker) | Floci (S3 local), serviço `floci` | `4567` no host |

## Pré-requisitos

- Node.js 22+ (20+ mínimo)
- npm
- Docker (para PostgreSQL e storage local)

## Como subir o projeto

Na raiz:

```bash
npm install

# Sobe db + floci e roda as migrations
npm run infra

# API + web em paralelo
npm run dev
```

- App: http://localhost:3000
- API: http://localhost:3001/api/v0/system-check
- Swagger: http://localhost:3001/api/v0

Também é possível rodar separado:

```bash
npm run dev:api
npm run dev:web
```

Os envs ficam em `apps/api/.env` e `apps/web/.env` (copie dos respectivos `.env.example`). Detalhes em [apps/api/README.md](apps/api/README.md) e [apps/web/README.md](apps/web/README.md).

## Scripts úteis

| Comando | Descrição |
| ------- | --------- |
| `npm run dev` | API + web em paralelo |
| `npm run dev:api` | API com watch |
| `npm run dev:web` | Vite |
| `npm run build` | Build de API e web |
| `npm run infra` | Sobe `db` + `floci` e aplica migrations |
| `npm run deploy:web` | Build + deploy do web no Firebase Hosting |
| `npm run mig:run -w api` | Aplica migrations pendentes |
| `npm test -w api` | Testes unitários da API |

A API também pode rodar em Docker: `npm run deploy -w api` (ver README da API).

### Notas do monorepo

- O Nest resolve alguns drivers a partir da raiz (`@nestjs/platform-express`, `class-validator`, `class-transformer`); por isso essas dependências também aparecem no `package.json` raiz.
- Os arquivos de ambiente ficam em `apps/api/.env` e `apps/web/.env`; nunca commite `.env`.

## Áreas da aplicação

| Área | URL | Descrição |
| ---- | --- | --------- |
| Vitrine | `/` | Landing, catálogo e customizador |
| Lojista | `/lojista` | Pedidos, produtos, frete e loja |
| Admin | `/admin` | Loja, usuários, papéis e tipos de produto |

## Licença

A API está sob MIT — veja [apps/api/LICENSE](apps/api/LICENSE).
