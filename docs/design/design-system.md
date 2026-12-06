# Dataverity Design System Specification

**Version:** 1.0 (Phase 0 Baseline)  
**References:** PRD §9, §32 (WCAG 2.2 AA)

## 1. Visual Philosophy
Restrained, high-clarity enterprise engineering workbench. No decorative gradients, no gratuitous animations, and no color-only status indicators. Both **Light** and **Dark** themes are first-class citizens, controlled via CSS custom properties in `packages/ui/src/styles/tokens.css`.

## 2. Color Tokens
- **Surfaces (Light):** `#F8FAFC` (canvas), `#FFFFFF` (surface), `#F1F5F9` (surface-muted), `#E2E8F0` (border).
- **Surfaces (Dark):** `#0B1120` (deep navy canvas), `#111827` (surface), `#1E293B` (surface-muted), `#334155` (border).
- **Primary Action:** Blue (`#1D4ED8` light / `#3B82F6` dark) with >= 4.5:1 contrast on button text.
- **Accent:** Teal (`#0F766E` light / `#14B8A6` dark) for active analytical highlights.
- **Semantic Status (always paired with icon + text label):**
  - Success / Pass: Green (`#15803D` / `#22C55E`)
  - Warning / Partial: Amber (`#B45309` / `#F59E0B`)
  - Failure / Critical: Red (`#B91C1C` / `#EF4444`)
  - Info / Neutral: Slate (`#475569` / `#94A3B8`)

## 3. Typography & Spacing
- **Font Stack:** Self-hosted `Inter` (or `Geist`) with clean system sans fallback (`system-ui, -apple-system, Segoe UI, Roboto, sans-serif`); monospace (`JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace`) for tabular numbers, fingerprints, and code/regexes.
- **Tabular Numerals:** `font-variant-numeric: tabular-nums` on all metrics, counts, and grid cells.
- **Spacing Scale:** Strict 4px base (`--space-1: 4px` through `--space-16: 64px`).

## 4. Accessibility & Interaction Rules
- **Focus Visible:** 2px solid focus ring (`--color-focus-ring`) with 2px offset; never `outline: none` without replacement.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables transitions/animations.
- **Target Size:** Minimum 24×24px (aiming 36–40px for primary controls) per WCAG 2.2 AA.
- **Layout:** Desktop workspace uses collapsible sidebar, breadcrumb, dataset selector, main content, and optional inspector. Mobile uses stacked cards and horizontally scrollable tables with accessible summaries.

## 5. Core Reusable Components (`packages/ui`)
`Button`, `Input`, `Select`, `Dialog` (focus-trapped), `Tabs`, `DataGrid` (virtualized), `Chart` (with text table alternative), `MetricCard`, `Status` (icon + label), `Toast` (polite live region), `ErrorBoundary`.
