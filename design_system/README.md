# Memorinhas SYS — Design System

Design system extraído da aplicação (`apps/web`). Stack: React 19 + Tailwind CSS 4 + Radix UI + shadcn-style primitives.

## Arquivos

| Arquivo | Conteúdo |
|---------|----------|
| `tokens.md` | Cores, radius, CSS variables (light/dark) |
| `typography.md` | Família Outfit, escala tipográfica, utilitários `text-*` |
| `components.md` | Primitivas UI e padrões de componentes |
| `layout.md` | Estrutura de páginas, containers, sidebar, breakpoints |
| `theming.md` | Dark mode, theming dinâmico por loja (`--store-primary`) |

## Princípios

- Base estética inspirada na Apple: neutros frios, tipografia grande e leve, pill buttons, superfícies planas.
- Tailwind 4 com tokens via `@theme inline` em `apps/web/src/assets/globals.css`.
- Dark mode por classe `.dark` no `<html>` (custom variant `&:is(.dark *)`).
- Cor primária é **dinâmica por loja**: `--store-primary` injetado em runtime via `applyStorePrimaryColor()` (`apps/web/src/lib/theme-color.ts`).
- Motion: `cubic-bezier(0, 0, 0.5, 1)` como easing padrão; respeita `prefers-reduced-motion`.
