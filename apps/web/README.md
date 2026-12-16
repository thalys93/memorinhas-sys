# Memorinhas — Web

Aplicação React do Memorinhas: vitrine pública, painel do lojista e painel administrativo. Uma instalação atende **uma única loja** (ADR-001); não há seletor ou troca de loja.

## Pré-requisitos

- Node.js 22+ (20+ mínimo)
- npm
- API rodando (veja [../api/README.md](../api/README.md))

## Como rodar

Na raiz do monorepo:

```bash
npm install
cp apps/web/.env.example apps/web/.env
npm run dev:web
```

Ou dentro de `apps/web`:

```bash
cp .env.example .env
npm install
npm run dev
```

App: http://localhost:3000

## Scripts

```bash
npm run dev       # Vite em http://localhost:3000
npm run build     # TypeScript + build de produção
npm run preview   # Preview do build
npm run deploy    # build + firebase deploy
```

## Stack

| Área | Tecnologia |
| ---- | ---------- |
| UI | React 19, Vite 6 |
| Estilo | Tailwind CSS 4 |
| Roteamento | React Router 7 |
| Dados | TanStack Query, Axios |
| Estado | Zustand |
| Componentes | Radix UI |

## Variáveis de ambiente

Copie `.env.example` para `.env`:

| Variável | Descrição | Padrão |
| -------- | --------- | ------ |
| `VITE_API_URL` | URL base da API | `http://localhost:3001` |
| `VITE_API_VERSION` | Versão da API | `v0` |
| `VITE_STORE_BRAND_URL` | Identificador da loja | `memorinhas` |
| `VITE_APP_NAME` | Nome exibido no app | `Memorinhas` |
| `VITE_PUBLIC_SITE_URL` | URL canônica do site (SEO) | `https://memorinhas-b26.web.app` |
| `VITE_PUBLIC_UPLOAD_MAX_MB` | Limite do upload público (customizador) | `40` |
| `VITE_AUTH_UPLOAD_MAX_MB` | Limite dos uploads autenticados (lojista/admin) | `40` |

## Estrutura

```
src/
├── subdomains/
│   ├── app/          # Landing, catálogo, customizador, legal
│   ├── shopkeeper/   # Painel do lojista
│   └── admin/        # Painel administrativo
├── components/       # UI compartilhada
├── layouts/          # Layouts público / lojista / admin
├── services/         # Clientes HTTP da API
├── hooks/            # Hooks e queries
├── store/            # Zustand (auth, cart, theme)
├── routes/           # Mapa de rotas
└── lib/              # Utilitários (frete, geocode, etc.)
```

## Rotas principais

| Área | Prefixo | Exemplos |
| ---- | ------- | -------- |
| Pública | `/` | `/`, `/produtos`, `/customizar` |
| Lojista | `/lojista` | `/lojista/pedidos`, `/lojista/produtos`, `/lojista/loja` |
| Admin | `/admin` | `/admin/loja`, `/admin/usuarios` |

O link antigo `/admin/lojas` redireciona para `/admin/loja`.

## Autenticação

- Sessão em Zustand persistida em `localStorage` (`auth-storage`), somente com `token` e `user`.
- O login do lojista valida o vínculo com a loja via `GET /auth/store` antes de gravar a sessão.
- Troca obrigatória de senha e recuperação são tratadas pelos painéis `lojista` e `admin`.

## Deploy

O deploy é feito no Firebase Hosting:

```bash
npm run deploy
```

O `firebase.json` publica `dist` e reescreve todas as rotas para `index.html`. Em produção, configure `VITE_API_URL=https://api.memorinhas.com` no build.
