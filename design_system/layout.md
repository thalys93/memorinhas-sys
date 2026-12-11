# Layout

## Container principal

```css
.viewport-content {
  width: 87.5%;
  max-width: var(--content-max-width); /* 1260px */
  margin-inline: auto;
}
```

Toda seção de página usa `viewport-content` (ou `max-w-content` do Tailwind, mapeado para a mesma var).

## Padding vertical de seção

```css
.section-pad { padding-block: var(--section-padding); }
```

| Breakpoint | `--section-padding` |
|------------|---------------------|
| default | 72px |
| ≤ 1068px | 56px |
| ≤ 734px | 48px |

## Estrutura de rotas (`routes/routes.tsx`)

Três subdomínios de UI:

- **`app`** — páginas públicas (landing, catálogo, produto, customizer, páginas legais). Layout: `public-layout.tsx` com `Navbar` + `Footer`.
- **`shopkeeper`** — painel da loja. Layout: `shopkeeper-private-layout.tsx` com `ShopkeeperSidebar` + `NavItem`.
- **`admin`** — painel admin. Layout: `admin-private-layout.tsx`.

## Padrões de página

- **Landing/hero**: `viewport-content` com `pt-28 pb-16 md:pt-36 md:pb-24`, grid 2 colunas no desktop.
- **Dashboards**: cards em grid, `StatCard` no topo, data tables (`@tanstack/react-table`) abaixo.
- **Formulários**: inputs `h-10`, labels `text-label`, botões pill alinhados à direita ou full-width em mobile.
- **Sidebar**: itens pill (`rounded-full`) expandidos / `rounded-xl` colapsados; ativo = primary; badges de notificação em destructive.

## Breakpoints

Tailwind default: `sm 640 / md 768 / lg 1024 / xl 1280`. Padrão mobile-first: grids `grid-cols-1 md:grid-cols-2 lg:grid-cols-3/4`.
