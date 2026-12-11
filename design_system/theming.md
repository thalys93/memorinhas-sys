# Theming — Dark mode & cor dinâmica por loja

## Dark mode

- Ativado pela classe `.dark` no elemento `<html>` (`@custom-variant dark (&:is(.dark *))`).
- Providers: `components/theme-provider.tsx` (toggle) e `components/theme-toggle.tsx`.
- `html { color-scheme: light }` / `html.dark { color-scheme: dark }`.

### Efeitos especiais do dark (`globals.css`)

- `body::before`: gradientes radiais ambientes (azul `#1e6eff`-ish, teal, verde) fixos atrás do conteúdo.
- `body::after`: gradiente linear escurecendo a base.
- Botões `bg-primary`: gradiente `135deg #3d7bc2→#4a8fd4`, glow shadow `0 4px 15px rgba(61,123,194,.2)`, hover `#4a8fd4→#5aa3e6` + sombra maior.
- `nav-item-active` em dark: mesmo gradiente azul.
- Cards/popovers/sidebar: fundos translúcidos `rgba(22,27,34,…)` + `backdrop-filter: blur(12–16px)`.
- Inputs: `rgba(22,27,34,0.5)` + blur; focus com borda `rgba(61,123,194,0.5)` e ring sutil.
- Botão primary tem sweep de luz no hover (`::before` gradient animado `left -100%→100%`).
- `button:active` → `transform: scale(0.97)`; `:focus-visible` → ring duplo azul.

## Cor primária dinâmica (multi-loja)

Cada loja pode ter cor primária própria. Implementado em `apps/web/src/lib/theme-color.ts`:

- `DEFAULT_STORE_PRIMARY = '#8a6240'` (marrom Memorinhas, light)
- `DEFAULT_STORE_PRIMARY_DARK = '#3d7bc2'` (azul fixo em dark — **a cor da loja não se aplica no dark**)
- `applyStorePrimaryColor(hex)` injeta CSS vars no `:root`:
  - `--store-primary` → cor da loja
  - `--store-primary-hover` → `darkenHex(color, 0.18)`
  - `--store-primary-foreground` → `contrastForeground` (branco ou `#1d1d1f` por luminância)
  - vars `--store-primary-dark*` → derivadas do azul fixo
- `StoreThemeProvider` (`components/store-theme-provider.tsx`) aplica no mount.
- `tailwind.config.js` mapeia `primary`/`ring`/`chart-1`/`sidebar-*` para essas vars.

### Funções de cor disponíveis

`normalizeHex`, `hexToHsv`, `hsvToHex`, `darkenHex`, `lightenHex`, `contrastForeground` — usadas pelo color picker da loja (`components/color-picker.tsx`).

## Scrollbar

Custom WebKit: `8px`, track `var(--muted)`, thumb `color-mix(primary 25%, transparent)` → `45%` no hover, `border-radius: 9999px`.
