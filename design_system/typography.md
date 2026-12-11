# Tipografia

Fonte única: **Outfit** (`font-sans` / `font-outfit`), fallback `system-ui`.
Carregada via Google Fonts no `index.html` (pesos usados: 400, 500, 600, 700).

Base do body (`globals.css`):

- `font-size: 16px`, `line-height: 1.5`
- `letter-spacing: -0.011em`
- `font-weight: 400`
- `-webkit-font-smoothing: antialiased`

## Escala de títulos (utilitários globais)

Definidos em `globals.css` como classes `.text-*`:

| Classe | Font-size | Weight | Line-height | Letter-spacing | Uso |
|--------|-----------|--------|-------------|----------------|-----|
| `.text-page-title` | `clamp(2rem, 4.5vw, 3rem)` (32–48px) | 600 | 1.1 | -0.02em | Título da página / hero |
| `.text-section-title` | `clamp(1.375rem, 2.5vw, 2rem)` (22–32px) | 600 | 1.15 | -0.015em | Títulos de seção |
| `.text-card-title` | `clamp(1.0625rem, 1.5vw, 1.25rem)` (17–20px) | 600 | 1.25 | -0.01em | Títulos de card |
| `.text-body` | `1rem` (16px) | 400 | 1.5 | -0.011em | Texto corrido |
| `.text-label` | `0.8125rem` (13px) | 600 | 1.35 | -0.01em | Labels, metadados, nav |

## Convenções observadas

- Títulos sempre com `font-weight: 600` (semibold), nunca bold 700 em UI.
- Labels pequenos usam `text-label` + `font-normal` quando quiser peso 400 (ex.: `StatCard`).
- `tracking` levemente negativo em todo o sistema (Apple-like).
- Botões: `text-[14px]` default, `text-[15px]` em `lg`/`high`, `text-[12px]` em `sm`.
- Inputs: `text-[15px]` com `tracking-[-0.011em]`.
- Badges: `text-xs font-semibold`.
- Badges de notificação: `text-[10px] font-medium`.
- Prose de produto (`.prose-product`): h2 18px/600, h3 16px/600, links em `var(--primary)` sublinhados.
