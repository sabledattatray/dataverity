# DataVerity — Precision Blue Design System (v1.0)

> **Official Tagline:** Trust your data. Trust your decisions.  
> **Scope:** Public marketing website & browser-local DataVerity application workspace  
> **Default Public Theme:** Light mode (with deliberate Dark mode support)

---

## 1. Brand Identity

- **Product Name:** Always write `DataVerity` (never `Dataverity`, `Data Verity`, `DataTrust`, or `DATAVERITY` in ordinary body text).
- **Personality:** Precise, technical, trustworthy, restrained, and high-contrast.
- **Logo System (`BrandMark`):** Geometric verification shield with checkmark, available in `primary`, `compact`, `icon`, and `monochrome` variants, legible down to `16px`.

---

## 2. Color System

### Primary Brand Colors

| Token | Hex | Usage |
|---|---|---|
| Midnight Navy | `#0B1739` | Primary light-mode typography & structural authority |
| Precision Blue | `#2457E6` | Primary CTAs, active states, focus & brand identity |
| Electric Azure | `#4876FF` | Focus ring & subtle highlights |
| Intelligence Cyan | `#0891B2` | Reconciliation module accent & secondary data cues |
| Ice White | `#F5F8FF` / `#EFF4FF` | Brand-tinted surfaces |

### Light & Dark Theme Tokens

All tokens are defined in [`packages/ui/src/styles/tokens.css`](../../packages/ui/src/styles/tokens.css) and [`packages/ui/src/styles/themes.css`](../../packages/ui/src/styles/themes.css) using `--dv-*` CSS custom properties, with backward-compatible `--color-*` aliases:

- **Light (`:root`):** `--dv-background: #ffffff`, `--dv-background-secondary: #f8fafc`, `--dv-surface: #ffffff`, `--dv-text-primary: #0b1739`, `--dv-border: #e2e8f0`, `--dv-primary: #2457e6`
- **Dark (`[data-theme="dark"]`):** `--dv-background: #080f20`, `--dv-background-secondary: #0f172a`, `--dv-surface: #111c31`, `--dv-surface-elevated: #152039`, `--dv-text-primary: #f1f5f9`, `--dv-border: #263550`, `--dv-primary: #6b91ff`

### Semantic Colors

Never communicate status through color alone; pair every state with an icon (`lucide-react`) and descriptive text (`Status`, `Badge`, `Alert`).

| State | Light Foreground | Light Surface | Dark Foreground | Dark Surface |
|---|---|---|---|---|
| Success | `#15803D` | `#F0FDF4` | `#4ADE80` | `#102C23` |
| Warning | `#B45309` | `#FFFBEB` | `#FBBF24` | `#302610` |
| Danger | `#DC2626` | `#FEF2F2` | `#F87171` | `#351C25` |
| Info | `#2457E6` | `#EFF6FF` | `#93B4FF` | `#17294B` |
| Schema | `#7C3AED` | `#F5F3FF` | `#C4B5FD` | `#221B3D` |
| Reconciliation | `#0E7490` | `#ECFEFF` | `#67E8F9` | `#0C2A36` |

### Categorical Chart Palette

Defined via `--dv-chart-1` through `--dv-chart-8`:
`#2457E6`, `#0891B2`, `#7C3AED`, `#0D9488`, `#D97706`, `#DB2777`, `#64748B`, `#4F46E5`.

---

## 3. Typography & Spacing

- **Display:** `Manrope` (with `Inter` and system fallbacks)
- **Interface:** `Inter` (with system fallbacks)
- **Technical / Tabular Data:** `JetBrains Mono` + `.tabular-nums` for record counts, percentages, financial totals, and timing metrics
- **Spacing Scale:** `4px` base (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 120px`)
- **Public Max Width:** `1320px` (`max-w-[1320px]`)

---

## 4. Shared Components (`@dataverity/ui`)

- `BrandMark` (`primary`, `compact`, `icon`, `monochrome`)
- `Button` (`primary`, `secondary`, `ghost`, `danger`; sizes `sm`, `md`, `lg`, `hero`; `loading` state)
- `Badge` (`neutral`, `brand`, `success`, `warning`, `danger`, `schema`, `reconciliation`)
- `Status` (accessible icon + text pill for all 6 semantic states)
- `Card` (standard `12px` and elevated `16px` surface containers)
- `MetricCard` (tabular-nums KPI display)
- `Alert` (persistent inline status/alert banner)
- `Progress` & `Skeleton` (determinate/indeterminate progress & predictable skeletons)
- `EmptyState` (actionable technical empty states)
- `DataGrid` (virtualized sticky-header table)
- `BarChart` (SVG distribution chart with accessible table toggle)
- `ErrorBoundary`

---

## 5. Accessibility & Motion

- **Target:** WCAG 2.2 AA (`>= 4.5:1` normal text, `>= 3:1` large text, visible `:focus-visible` ring).
- **Motion:** `120ms` hover, `180ms` standard, `220–280ms` panel transitions using `--dv-ease`; `@media (prefers-reduced-motion: reduce)` disables animations/transitions.
- **Privacy:** Zero external font CDN requests during workspace operation; zero third-party analytics or dataset transmission.
