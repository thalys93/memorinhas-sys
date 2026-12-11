# Componentes

Primitivas em `apps/web/src/components/ui/` (padrão shadcn/Radix). Componentes de domínio em `apps/web/src/components/` e `subdomains/*/components`.

## Button (`ui/button.tsx`)

Base: `inline-flex`, `rounded-full` (pill), `font-normal`, `transition-all duration-300`, easing `cubic-bezier(0,0,0.5,1)`, `focus-visible:ring-2 ring-ring ring-offset-2`, `active:scale-[0.98]`, `disabled:opacity-50`.

### Variants

| Variant | Estilo |
|---------|--------|
| `default` | `bg-primary text-primary-foreground hover:bg-primary-hover` |
| `destructive` | `bg-destructive text-destructive-foreground hover:opacity-90` |
| `outline` | `border border-input bg-background hover:bg-accent hover:text-accent-foreground` |
| `secondary` | `bg-secondary text-secondary-foreground hover:opacity-80` |
| `ghost` | `hover:bg-accent hover:text-accent-foreground` |
| `link` | `text-primary underline-offset-4 hover:underline` |

### Sizes

| Size | Estilo |
|------|--------|
| `default` | `h-9 px-4 text-[14px]` |
| `sm` | `h-8 px-3 text-[12px]` |
| `lg` | `h-11 px-6 text-[15px]` |
| `high` | `h-12 px-7 text-[15px]` (CTA hero) |
| `icon` | `h-9 w-9` |

Prop extra: `isLoading` → mostra `Spinner` (h-4 w-4) + children, desabilita.

## Input (`ui/input.tsx`)

- `h-10`, `rounded` (usa `--radius` base → na prática border-radius padrão do Tailwind), `border-input`, `bg-background`, `px-3.5 py-2`, `text-[15px]`.
- Suporta `icon` (renderiza à esquerda, `left-3.5`, cor `gray-500`/`gray-300` no dark).
- Focus: `ring-2 ring-ring ring-offset-0`.
- Placeholder: `text-muted-foreground`.

## Card (`ui/card.tsx`)

- `rounded-lg border border-border/60 bg-card text-card-foreground`.
- Partes: `CardHeader` (`p-6 space-y-1.5`), `CardTitle` (`text-card-title`), `CardDescription` (`text-body text-muted-foreground`), `CardContent` (`p-6 pt-0`), `CardFooter` (`p-6 pt-0 flex items-center`).

## Badge (`ui/badge.tsx`)

`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold`.

Variants: `default` (primary), `secondary`, `destructive`, `outline` (`text-foreground`, sem fundo).

## Demais primitivas (`ui/`)

| Arquivo | Notas |
|---------|-------|
| `accordion.tsx` | Radix; animações `animate-accordion-down/up` (0.2s ease-out) |
| `alert-dialog.tsx` | Radix AlertDialog |
| `dialog.tsx` | Radix Dialog |
| `carousel.tsx` | Embla |
| `label.tsx` | `text-label text-foreground` |
| `otp-input.tsx` | Input OTP customizado |
| `select.tsx` | Select customizado |
| `skeleton.tsx` | `animate-pulse rounded-md bg-primary/10` |
| `spinner.tsx` | SVG spinner `animate-spin`, círculos opacity 25/75 |
| `switch.tsx` | Radix Switch |
| `table.tsx` | Tabela estilo shadcn (`@tanstack/react-table` nos data tables) |

## Componentes de domínio

### `StatCard` (shopkeeper)

Card com: círculo `w-8 h-8 md:w-10 md:h-10 rounded-full bg-secondary` para ícone, label `text-label text-muted-foreground`, valor `text-card-title`, sub `text-label text-emerald-500`.

### `NavItem` (shopkeeper sidebar)

Button ghost customizado:
- Expandido: `w-full justify-start gap-3 rounded-full`
- Colapsado: `h-10 w-10 rounded-xl`
- Inativo: `text-muted-foreground hover:text-foreground`
- Ativo: classe `nav-item-active` → background primary + texto branco (forçado via CSS global)
- Badge: pill `bg-destructive` `text-[10px]`, `9+` quando > 9

### `Navbar`, `Footer`, `Logo` (`components/`)

Layout público da landing/store. Usam `viewport-content` para centralizar.

### Landing (`subdomains/app/pages/landing/components/`)

- Hero: `viewport-content pt-28 pb-16 md:pt-36 md:pb-24`, grid `md:grid-cols-2`, gradiente de fundo `bg-linear-to-b from-surface-alt via-background to-background`.
- Títulos animados com `.stagger-fade-in` (fade + translateY 30px, delays 0–0.6s em passos de 0.15s).
- Seções: about, features, products, instagram, footer — todas dentro de `.viewport-content` + `.section-pad`.

### Tiles / cards de produto

`.tile-hover` → `transition: transform 0.3s cubic-bezier(0,0,0.5,1)`, hover `scale(1.02)`. Cards de produto usam `ProductCard` (`components/product-card.tsx`).

## Motion

- Easing padrão: `cubic-bezier(0, 0, 0.5, 1)`.
- `stagger-fade-in`: entrada escalonada 0.8s.
- `prefers-reduced-motion`: desativa stagger, tile-hover e smooth scroll.
