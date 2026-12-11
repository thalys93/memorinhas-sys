# Tokens

Fonte de verdade: `apps/web/src/assets/globals.css` (`:root` / `.dark`) e `apps/web/tailwind.config.js`.

## Radius

`--radius: 18px`

| Utilitário | Valor |
|------------|-------|
| `rounded-sm` | `calc(18px - 6px)` = 12px |
| `rounded-md` | `calc(18px - 4px)` = 14px |
| `rounded-lg` | 18px |
| `rounded-xl` | 22px |
| `rounded-2xl` | 26px |
| `rounded-3xl` | 30px |
| `rounded-4xl` | 34px |

Botões e nav items usam `rounded-full` (pill). Badges usam `rounded-md`.

## Layout

| Token | Valor |
|-------|-------|
| `--content-max-width` | `1260px` |
| `--section-padding` | `72px` (56px ≤1068px, 48px ≤734px) |
| `.viewport-content` | `width: 87.5%; max-width: 1260px; margin-inline: auto` |

## Cores — Light (`:root`)

| Token | Valor | Uso |
|-------|-------|-----|
| `background` | `#ffffff` | Fundo da página |
| `foreground` | `#1d1d1f` | Texto principal |
| `card` / `popover` | `#ffffff` | Superfícies |
| `card-foreground` / `popover-foreground` | `#1d1d1f` | Texto em cards |
| `primary` | `var(--store-primary, #8a6240)` | Ação principal (marrom Memorinhas) |
| `primary-hover` | `var(--store-primary-hover, #734f33)` | Hover do primary |
| `primary-foreground` | `var(--store-primary-foreground, #ffffff)` | Texto sobre primary |
| `secondary` / `muted` / `accent` | `#f5f5f7` | Superfícies neutras |
| `secondary-foreground` / `accent-foreground` | `#1d1d1f` | |
| `muted-foreground` | `#6e6e73` | Texto secundário |
| `destructive` | `#ff3b30` | Ações destrutivas |
| `destructive-foreground` | `#ffffff` | |
| `border` / `input` | `#d2d2d7` | Bordas e inputs |
| `ring` | `var(--store-primary, #8a6240)` | Focus ring |
| `surface-alt` | `#f5f5f7` | Alternativa de fundo (gradientes, hero) |

## Cores — Dark (`.dark`)

Tema escuro estilo GitHub dark (`#0d1117`) com superfícies translúcidas + blur.

| Token | Valor |
|-------|-------|
| `background` | `#0d1117` |
| `foreground` | `#f5f5f7` |
| `card` | `rgba(22, 27, 34, 0.85)` |
| `popover` | `rgba(22, 27, 34, 0.95)` |
| `primary` | `var(--store-primary-dark, #3d7bc2)` — azul fixo, ignora cor da loja |
| `primary-hover` | `var(--store-primary-dark-hover, #4a8fd4)` |
| `primary-foreground` | `#ffffff` |
| `secondary` / `muted` / `accent` | `rgba(22, 27, 34, 0.85)` |
| `muted-foreground` | `#c4c4c9` |
| `destructive` | `#ff453a` |
| `border` | `rgb(255 255 255 / 12%)` |
| `input` | `rgb(255 255 255 / 15%)` |
| `ring` | `var(--store-primary-dark, #3d7bc2)` |
| `surface-alt` | `rgba(0, 0, 0, 0.5)` |

> Em dark, `button.bg-primary` recebe **gradiente** `linear-gradient(135deg, #3d7bc2 → #4a8fd4)` + glow shadow via CSS global (ver `theming.md`).

## Chart

| Token | Light | Dark |
|-------|-------|------|
| `chart-1` | primary da loja | primary dark |
| `chart-2` | `#6e6e73` | `#a1a1a6` |
| `chart-3` | `#1d1d1f` | `#f5f5f7` |
| `chart-4` | `#a67c52` | `#4a8fd4` |
| `chart-5` | `#d2d2d7` | `#424245` |

## Sidebar

| Token | Light | Dark |
|-------|-------|------|
| `sidebar` | `#f5f5f7` | `rgba(13, 17, 23, 0.95)` |
| `sidebar-accent` | `#ffffff` | `rgba(22, 27, 34, 0.85)` |
| demais | seguem foreground/border/primary | idem |

## Breakpoints Tailwind

Padrão Tailwind: `sm 640`, `md 768`, `lg 1024`, `xl 1280`. Breakpoints custom de section padding: `1068px` e `734px`.
