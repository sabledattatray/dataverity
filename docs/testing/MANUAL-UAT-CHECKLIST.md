# Manual Accessibility & UAT Checklist — DataVerity

**Status:** Pending Human Execution (Automated `@axe-core/playwright` scans pass with 0 violations; manual screen-reader UAT has NOT yet been performed).

## 1. Keyboard-Only Navigation
- [ ] Load `/` and press `Tab`: verify "Skip to main content" link appears clearly and jumps focus to `#main-content`.
- [ ] Navigate header links, theme toggle, and "Open DataVerity" CTA using `Tab` / `Shift+Tab` / `Enter` with visible 2px focus rings.
- [ ] In `/workspace?demo=retail-orders`, complete Schema Preview → Confirm → Profile → Data Explorer → Rules → Reconciliation → Reports using keyboard only.
- [ ] Open `Columns (X/Y)` menu in Data Explorer and press `Escape` to confirm it closes cleanly.

## 2. Zoom & Responsive Check
- [ ] Set browser zoom to `200%` on `/` and `/workspace`: verify no horizontal overflow or clipped text/buttons.
- [ ] Enable OS `prefers-reduced-motion: reduce`: verify transitions/animations are suppressed.

## 3. Screen Reader Walkthrough
- [ ] **Windows (NVDA or Narrator):** Verify heading hierarchy (`h1` → `h2` → `h3`), `Status` badges announce both label and context, `aria-live` announcements fire on row filter count updates and worker progress, and `BarChart` "View as table" toggle reads tabular values cleanly.
- [ ] **macOS (VoiceOver):** Verify same landmarks, table headers (`aria-sort`), and form labels (`Dataset Name`, column type `<select>`).
