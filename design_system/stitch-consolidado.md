# Memorinhas SYS — Design System (consolidado para Stitch)

> Cole este documento inteiro no Google Stitch como contexto de design.

## Produto

Memorinhas SYS — plataforma de e-commerce para lojas de ímãs artesanais personalizados (fotos do cliente impressas em ímãs). Stack visual: React + Tailwind, estética inspirada na Apple (clean, neutros frios, tipografia grande, pill buttons). Três áreas: **landing/store pública**, **painel do lojista** e **admin**.

## Cores

### Light

| Token | Hex | Uso |
|-------|-----|-----|
| background | `#ffffff` | fundo da página |
| foreground | `#1d1d1f` | texto principal |
| card / popover | `#ffffff` | superfícies |
| primary | `#8a6240` (marrom) | ação principal — **dinâmico por loja** |
| primary-hover | `#734f33` | hover do primary |
| primary-foreground | `#ffffff` | texto sobre primary |
| secondary / muted / accent / surface-alt | `#f5f5f7` | superfícies neutras |
| muted-foreground | `#6e6e73` | texto secundário |
| destructive | `#ff3b30` | ações destrutivas |
| border / input | `#d2d2d7` | bordas e inputs |
| ring | primary | focus ring |

### Dark

| Token | Valor |
|-------|-------|
| background | `#0d1117` |
| foreground | `#f5f5f7` |
| card | `rgba(22,27,34,0.85)` + blur 12px |
| popover | `rgba(22,27,34,0.95)` + blur 16px |
| primary | `#3d7bc2` → hover `#4a8fd4` (azul fixo, **ignora cor da loja**) |
| secondary/muted/accent | `rgba(22,27,34,0.85)` |
| muted-foreground | `#c4c4c9` |
| destructive | `#ff453a` |
| border | `rgba(255,255,255,0.12)` |
| input | `rgba(255,255,255,0.15)` |
| surface-alt | `rgba(0,0,0,0.5)` |

Dark mode extras: gradientes radiais ambientes no fundo (azul/teal/verde sutis), botões primary com gradiente `135deg #3d7bc2→#4a8fd4` + glow, cards translúcidos com `backdrop-filter: blur`.

## Tipografia

Fonte única: **Outfit** (weights 400/500/600/700), fallback system-ui. Letter-spacing levemente negativo em tudo. Body base: 16px / line-height 1.5 / tracking -0.011em.

| Estilo | Tamanho | Peso | Uso |
|--------|---------|------|-----|
| Page title | clamp(32–48px) | 600 | título de página/hero |
| Section title | clamp(22–32px) | 600 | seções |
| Card title | clamp(17–20px) | 600 | cards |
| Body | 16px | 400 | texto corrido |
| Label | 13px | 600 | labels, nav, metadados |
| Button | 14px (15px em lg, 12px em sm) | 400 | botões |
| Input | 15px | 400 | campos |

## Componentes

### Button
Pill (`border-radius: 9999px`), `font-normal`, transição 300ms, easing `cubic-bezier(0,0,0.5,1)`, active `scale(0.97)`, focus ring 2px.

Variants:
- **Primary**: fundo primary, texto primary-foreground, hover primary-hover
- **Secondary**: fundo `#f5f5f7`, hover opacity 80%
- **Outline**: borda `#d2d2d7`, fundo branco, hover surface neutra
- **Ghost**: sem fundo, hover surface neutra
- **Destructive**: `#ff3b30`
- **Link**: texto primary sublinhado no hover

Sizes: sm `h-8 px-3`, default `h-9 px-4`, lg `h-11 px-6`, high `h-12 px-7`, icon `h-9 w-9`.

### Input
`h-10`, borda `#d2d2d7`, fundo branco/card, `px-3.5`, `rounded` ~14px, texto 15px, focus ring 2px primary, placeholder cinza `#6e6e73`. Suporta ícone à esquerda.

### Card
`rounded-lg` (18px), borda sutil `border-border/60`, fundo branco. Header `p-6`, título card-title, descrição muted.

### Badge
`rounded-md` (14px), `px-2.5 py-0.5`, `text-xs font-semibold`. Variants: primary, secondary, destructive, outline.

### Outros
- **Skeleton**: `animate-pulse`, fundo `primary/10`
- **Spinner**: SVG circular, opacity 25/75
- **Table**: linhas com hover sutil, header `text-label`
- **Dialog/Drawer**: card flutuante com sombra, backdrop escurecido
- **Switch**: toggle pill
- **Badge de notificação**: pill destructive `text-[10px]`, "9+" acima de 9

### Componentes de domínio
- **StatCard**: card com ícone em círculo `bg-secondary` (`rounded-full`), label muted, valor grande card-title, subtexto esmeralda `#10b981`-ish
- **NavItem (sidebar)**: pill `rounded-full` expandido / `rounded-xl` colapsado; ativo = fundo primary + texto branco; inativo muted→foreground no hover
- **ProductCard**: imagem com hover `scale(1.02)` (transition 300ms), título card-title, preço em primary
- **Stepper/tags de pedido**: pills pequenas com cores de status

## Layout

- Container: `width 87.5%; max-width 1260px; margin auto`
- Padding de seção: 72px desktop → 56px (≤1068px) → 48px (≤734px)
- Hero: padding-top ~112–144px, grid 2 colunas no desktop, gradiente `surface-alt → background`
- Dashboards: grid de stat cards no topo, tabelas abaixo
- Sidebar do lojista: ~240px expandida, colapsável para ~64px; fundo `#f5f5f7` light / translúcido+blur dark

## Radius

Base `18px`: sm 12px, md 14px, lg 18px, xl 22px, 2xl 26px. Botões/nav/badges de status: pill (`rounded-full`). Inputs: ~14px.

## Motion

- Easing signature: `cubic-bezier(0, 0, 0.5, 1)`
- Hover em tiles/cards: `scale(1.02)` ou elevação sutil, 300ms
- Entrada de seções: fade + translateY(30px→0), 0.8s, stagger 150ms entre itens
- `prefers-reduced-motion`: tudo desligado

## Regras de contraste

- Texto sobre primary: sempre `#ffffff` (ou `#1d1d1f` se a cor da loja for clara — calculado por luminância)
- Iniciais de avatar dentro de botão primary mantêm contraste
- Nada de cores chamativas fora do primary e destructive; resto é neutro Apple
