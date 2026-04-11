# SCOUT — Tailwind removal inventory & phased plan

## Repo snapshot

- **Commit**: `672920d` (Merge branch 'bravo4-fix-server-p1')
- **Branch scanned**: `scout-tailwind-removal-plan` → tracks `origin/main`
- **Total client source files**: 170 (126 `.tsx`, 44 `.ts`)
- **Total Tailwind `className` occurrences** (rough proxy): ~1,600 across 126 TSX files
- **shadcn/ui components present**: 27, of which **26 are imported** (1 unused: `alert.tsx`)
- **cn() utility imported in**: 64 files
- **Current non-Tailwind CSS**: ~1,011 lines across 3 files (plus mixed `index.css`)

---

## 1. Config & directive surface

### `tailwind.config.ts` — full knob inventory

| Section | Contents |
|---|---|
| `darkMode` | `["class"]` — dark mode via `.dark` class, **not** `prefers-color-scheme` |
| `content` | `./client/index.html`, `./client/src/**/*.{js,jsx,ts,tsx}` |
| `theme.extend.borderRadius` | `lg = 9px`, `md = 6px`, `sm = 3px` (overrides TW defaults) |
| `theme.extend.colors` | 20+ semantic tokens all bridged via `hsl(var(--x) / <alpha-value>)`: `background`, `foreground`, `border`, `input`, `card.*`, `popover.*`, `primary.*`, `secondary.*`, `muted.*`, `accent.*`, `destructive.*`, `ring`, `chart.1-5`, `sidebar.*`, `sidebar-primary.*`, `sidebar-accent.*` |
| `theme.extend.colors.status` | **4 literal RGB values** (not CSS vars): `online = rgb(34 197 94)`, `away = rgb(245 158 11)`, `busy = rgb(239 68 68)`, `offline = rgb(156 163 175)` |
| `theme.extend.fontFamily` | `display`, `body`, `sans`, `serif`, `mono` — all via `var(--font-*)` CSS vars |
| `theme.extend.keyframes` | 14 named keyframes: `accordion-down/up`, `fade-in/out`, `slide-in-bottom/out-bottom`, `slide-in-top`, `scale-in/out`, `shimmer`, `gentle-bounce`, `organic-bounce/pulse/float`, `shimmer-organic`, `notebook-write/appear` |
| `theme.extend.animation` | 14 named animations referencing above keyframes |
| `plugins` | `tailwindcss-animate` (provides `animate-*` utilities), `@tailwindcss/typography` (provides `prose` class) |

**Dead weight in config**: `accordion-down` / `accordion-up` keyframes and animations exist but there is no `@radix-ui/react-accordion` package and no accordion component in `client/src/components/ui/`. These keyframes are never triggered.

**`prose` class check**: zero usages of `prose` in `client/src/**/*.tsx`. `@tailwindcss/typography` is installed but unused.

**`status.*` color usage**: `bg-status-*` and `text-status-*` classes are used in `SettingsPanel.tsx` and presence badge components. These are the only Tailwind tokens that are _not_ backed by a CSS var — they'll need to become literal color values or new CSS vars.

### `postcss.config.js`

```js
export default { plugins: { tailwindcss: {}, autoprefixer: {} } }
```
Standard pipeline. Autoprefixer stays; Tailwind is the only removal target.

### `@tailwind` / `@apply` / `@layer` directive usage

| File | Line | Directive | Content |
|---|---|---|---|
| `client/src/index.css` | 6 | `@tailwind base` | — |
| `client/src/index.css` | 7 | `@tailwind components` | — |
| `client/src/index.css` | 8 | `@tailwind utilities` | — |
| `client/src/index.css` | 152 | `@layer base` | block open |
| `client/src/index.css` | 154 | `@apply border-border` | `* { }` reset |
| `client/src/index.css` | 158 | `@apply font-sans antialiased bg-background text-foreground` | `body` |
| `client/src/index.css` | 163 | `@apply font-bold tracking-tight text-foreground` | `h1-h6` |
| `client/src/index.css` | 167 | `@layer components` | block open |
| `client/src/index.css` | 169 | `@apply bg-white/70 backdrop-blur-md border border-white/20 shadow-xl shadow-black/5 dark:bg-black/40 dark:border-white/10` | `.glass-card` |
| `client/src/index.css` | 173 | `@apply bg-white/50 backdrop-blur-sm border-2 border-transparent hover:border-primary/20 focus:border-primary focus:bg-white transition-all duration-300 dark:bg-black/20 dark:focus:bg-black/40` | `.glass-input` |
| `client/src/index.css` | 177 | `@layer utilities` | block open |
| `client/src/index.css` | 179 | `@apply hidden` | search cancel button |
| `client/src/index.css` | 269 | `@apply bg-muted-foreground/20 rounded-full` | `::-webkit-scrollbar-thumb` |
| `client/src/index.css` | 273 | `@apply bg-muted-foreground/40` | `::-webkit-scrollbar-thumb:hover` |
| `client/src/styles/theme-notebook.css` | 707 | comment only | "Override Hardcoded Colors in @layer components" — NOT an actual directive, just a comment |

**Total real `@apply` calls**: 10. All in `client/src/index.css`. No `@apply` anywhere else.

---

## 2. Per-file density (top 20)

Metric: count of `className=` attribute occurrences per file (includes both Tailwind and non-Tailwind class strings). Actual unique Tailwind token count is roughly 3–8× this number per heavy file.

| Rank | File | `className` count | Bucket | Notes |
|---|---|---|---|---|
| 1 | `client/src/components/SettingsPanel.tsx` | 147 | 200+ | Largest single file; theme switcher, all UI controls |
| 2 | `client/src/pages/ItemDetailPage.tsx` | 96 | 51–200 | Item detail; tables, forms, badges |
| 3 | `client/src/pages/components/NotebookDashboardLayout.tsx` | 88 | 51–200 | Notebook layout; heavy `text-[var(--nb-ink)]` usage |
| 4 | `client/src/components/budget/TransactionsTab.tsx` | 87 | 51–200 | Budget table; dynamic `text-green/red` conditionals |
| 5 | `client/src/pages/components/NotebookTodoLayout.tsx` | 82 | 51–200 | Notebook layout |
| 6 | `client/src/components/notebook-budget/NotebookTransactionsTab.tsx` | 79 | 51–200 | Notebook budget; same dynamic color patterns as #4 |
| 7 | `client/src/pages/MinesweeperPage.tsx` | 75 | 51–200 | Game grid; cell color variant map |
| 8 | `client/src/pages/components/NotebookCalendarLayout.tsx` | 74 | 51–200 | Notebook layout |
| 9 | `client/src/pages/Dashboard.tsx` | 73 | 51–200 | Widget host; dynamic hover/cursor templates |
| 10 | `client/src/components/notebook-budget/NotebookCategoriesTab.tsx` | 72 | 51–200 | Notebook budget |
| 11 | `client/src/pages/GamesPage.tsx` | 71 | 51–200 | Game cards |
| 12 | `client/src/components/budget/CategoriesTab.tsx` | 68 | 51–200 | |
| 13 | `client/src/pages/LeaderboardPage.tsx` | 64 | 51–200 | |
| 14 | `client/src/pages/TodoListPage.tsx` | 61 | 51–200 | |
| 15 | `client/src/pages/GameStatsPage.tsx` | 61 | 51–200 | |
| 16 | `client/src/pages/CalendarPage.tsx` | 60 | 51–200 | |
| 17 | `client/src/pages/NotebookPlayground.tsx` | 56 | 51–200 | |
| 18 | `client/src/pages/WordlePage.tsx` | 49 | 11–50 | |
| 19 | `client/src/pages/MagicAmberPlayground.tsx` | 47 | 11–50 | |
| 20 | `client/src/pages/AdminPage.tsx` | 46 | 11–50 | |

Files **outside** `client/src/ui/` with 0 Tailwind usage: all `client/src/ui/notebook/*.tsx` and `client/src/ui/magic-amber/*.tsx` already use CSS classes from their theme stylesheets rather than Tailwind utilities. These are the reference implementation for the target style.

---

## 3. shadcn/ui inventory

All 27 components live in `client/src/components/ui/`.

| File | LOC | className-string count | cva? | Imported by (files) | Notes |
|---|---|---|---|---|---|
| `button.tsx` | 97 | 12 | ✅ | 42 | Most-used component; `buttonVariants` cva with 4 variants × 6 sizes |
| `card.tsx` | 109 | 7 | — | 37 | CardHeader/Content/Footer/Title/Description sub-components |
| `label.tsx` | 24 | 1 | ✅ | 27 | Simple cva; low risk |
| `badge.tsx` | 38 | 5 | ✅ | 26 | `badgeVariants` cva with default/secondary/destructive/outline |
| `select.tsx` | 174 | 24 | — | 23 | Largest non-cva component; many sub-elements |
| `dialog.tsx` | 132 | 11 | — | 22 | Uses `sheet.tsx` pattern with `DialogOverlay` + `DialogContent` |
| `input.tsx` | 64 | 10 | — | 14 | |
| `tabs.tsx` | 53 | 3 | — | 13 | |
| `switch.tsx` | 27 | 2 | — | 11 | |
| `dropdown-menu.tsx` | 198 | 13 | — | 8 | Complex; many sub-components |
| `collapsible.tsx` | 11 | 0 | — | 7 | Thin Radix wrapper; essentially no classes |
| `textarea.tsx` | 22 | 1 | — | 6 | |
| `table.tsx` | 117 | 9 | — | 5 | |
| `alert-dialog.tsx` | 139 | 6 | — | 4 | |
| `skeleton.tsx` | 20 | 3 | — | 3 | |
| `organic-shapes.tsx` | 192 | 18 | — | 3 | Non-shadcn custom component; heavy inline SVG + classes |
| `checkbox.tsx` | 45 | 9 | — | 3 | |
| `toast.tsx` | 127 | 9 | ✅ | 2 | `toastVariants` cva |
| `separator.tsx` | 29 | 2 | — | 2 | |
| `tooltip.tsx` | 30 | 1 | — | 1 | |
| `toaster.tsx` | 33 | 1 | — | 1 | |
| `sheet.tsx` | 140 | 12 | ✅ | 1 | `sheetVariants` cva with side variants |
| `progress.tsx` | 28 | 2 | — | 1 | |
| `loading.tsx` | 232 | 12 | — | 1 | Non-shadcn; animation-heavy, uses `animate-*` utilities |
| `form.tsx` | 182 | 4 | — | 1 | React Hook Form integration; mostly passthrough |
| `calendar.tsx` | 68 | 21 | — | 1 | react-day-picker wrapper; densest class strings per LOC |
| **`alert.tsx`** | **59** | **5** | ✅ | **0** | **UNUSED — free delete** |

**Summary**: 26/27 components are actively imported. `alert.tsx` (59 LOC, 5 cva class strings) is never imported — safe to delete at any point.

---

## 4. Radix / variant / util dependencies

### `@radix-ui/*` packages in `package.json`

All 14 are used (each corresponds to an imported shadcn component):

```
@radix-ui/react-alert-dialog  ^1.1.7   → alert-dialog.tsx
@radix-ui/react-checkbox       ^1.1.5   → checkbox.tsx
@radix-ui/react-collapsible    ^1.1.4   → collapsible.tsx
@radix-ui/react-dialog         ^1.1.7   → dialog.tsx, sheet.tsx
@radix-ui/react-dropdown-menu  ^2.1.7   → dropdown-menu.tsx
@radix-ui/react-label          ^2.1.3   → label.tsx, form.tsx
@radix-ui/react-progress       ^1.1.3   → progress.tsx
@radix-ui/react-select         ^2.1.7   → select.tsx
@radix-ui/react-separator      ^1.1.3   → separator.tsx
@radix-ui/react-slot           ^1.2.0   → button.tsx (asChild pattern)
@radix-ui/react-switch         ^1.1.4   → switch.tsx
@radix-ui/react-tabs           ^1.1.4   → tabs.tsx
@radix-ui/react-toast          ^1.2.7   → toast.tsx, toaster.tsx
@radix-ui/react-tooltip        ^1.2.0   → tooltip.tsx
```

All Radix primitives are headless (no styling) and **stay in `package.json` regardless of Tailwind removal**.

### Variant / utility dependencies

| Package | Version | Usage | Removal fate |
|---|---|---|---|
| `class-variance-authority` | `^0.7.1` | `cva()` in 6 components | **Remove** after Phase 2 |
| `clsx` | `^2.1.1` | via `cn()` in `lib/utils.ts` | **Remove** after Phase 4 |
| `tailwind-merge` | `^2.6.0` | via `cn()` in `lib/utils.ts` | **Remove** after Phase 4 |
| `tailwindcss` | `^3.4.17` | build plugin | **Remove** in Phase 5 |
| `tailwindcss-animate` | `^1.0.7` | `animate-*` utilities | **Remove** in Phase 5 |
| `@tailwindcss/typography` | `^0.5.15` | `prose` class — **zero usages found** | **Remove immediately** (Phase 0) |

`cn()` is defined in `client/src/lib/utils.ts` (6 lines). After Phase 4 it can be replaced with a trivial `(...args) => args.filter(Boolean).join(' ')` or just inlined. The function signature is stable so callers don't need to change.

---

## 5. Hard cases (dynamic classes, arbitrary values, variants)

### 5a. Dynamic template literal classNames

These require logic-preserving translation rather than mechanical find-replace:

| File | Line(s) | Pattern | Risk |
|---|---|---|---|
| `client/src/components/budget/AccountsTab.tsx` | 210 | `` `font-semibold ${balance >= 0 ? "text-green-600" : "text-red-600"}` `` | Need CSS class swap or inline style |
| `client/src/components/budget/BudgetSummaryCards.tsx` | 69, 75, 78 | `` `border-l-4 ${netSavings >= 0 ? "border-l-green-500" : ...}` `` | Dynamic border-color |
| `client/src/components/budget/TransactionsTab.tsx` | 582, 692 | `` `text-lg font-bold ${isIncome ? "text-green-600" : "text-red-600"}` `` | Income/expense color toggle |
| `client/src/components/notebook-budget/NotebookSummaryCards.tsx` | 71, 78, 81 | Same income/expense green/orange pattern | |
| `client/src/components/notebook-budget/NotebookTransactionsTab.tsx` | 529 | Same pattern | |
| `client/src/components/games/MinesweeperGame.tsx` | 313–317 | Variant map `{ 1: 'text-blue-600 dark:text-blue-400', 2: 'text-green-600 dark:text-green-400', ... }` | Hardcoded color palette; not CSS-var-driven |
| `client/src/components/games/DailyGauntlet.tsx` | 90 | `` `${won ? 'bg-green-50 dark:bg-green-950' : ...}` `` | |
| `client/src/components/games/CompletionIndicator.tsx` | 35, 50, 68, 75 | Variant string maps with `dark:` prefixes | |
| `client/src/pages/Dashboard.tsx` | 113, 121, 147 | Template literals with conditional `hover:bg-destructive/20`, `cursor-pointer` | Interactive state logic |
| `client/src/components/widgets/StatWidget.tsx` | 25 | `` `text-sm ${trendColor}` `` | `trendColor` is a computed Tailwind class name |
| `client/src/pages/CalendarPage.tsx` | 283 | `` `${isSelected ? 'text-primary-foreground' : ''}` `` | |

**Pattern observation**: All dynamic classes fall into two categories:
1. **Financial positive/negative** (green/red): ~8 occurrences across budget files. These use literal color names (`text-green-600`, `text-red-600`) not CSS vars, so they'd need explicit CSS custom properties (`--color-positive`, `--color-negative`) or inline styles.
2. **Conditional interactive state** (hover, cursor): ~4 occurrences in Dashboard.tsx. These can be replaced with CSS `:is(.active)` selector patterns.

### 5b. Arbitrary value usage

Total occurrences: **~370**. Breakdown of top patterns:

| Pattern | Count | Replacement path |
|---|---|---|
| `text-[var(--nb-ink)]` | 112 | Direct: remove TW wrapper, use `style` prop or CSS class |
| `text-[var(--nb-ink-muted)]` | 89 | Same |
| `border-[var(--nb-border)]` | 43 | Same |
| `bg-[var(--nb-surface)]` | 36 | Same |
| `text-[var(--magic-text)]` | 11 | Same |
| `text-[var(--magic-text-muted)]` | 9 | Same |
| `bg-[var(--nb-accent)]` | 7 | Same |
| `text-[var(--magic-accent)]` | 6 | Same |
| `h-[300px]` | 6 | Inline `style={{ height: 300 }}` or CSS class |
| `bg-[var(--nb-surface-2)]` | 5 | Same as nb-surface |
| `w-[180px]` / `w-[140px]` / etc. | ~15 | Inline styles |
| `data-[state=active]` / `data-[state=open]` | 7 | Plain CSS `[data-state=active]` attribute selectors (already valid CSS) |
| `min-w-[200px]` / `max-w-[300px]` / etc. | ~8 | Inline styles |

**Key insight**: The 300+ `text-[var(--nb-*)]` and `bg-[var(--nb-*)]` arbitrary values are already "vanilla CSS vars wrapped in Tailwind syntax". They are the highest-volume case but also the easiest mechanical replacement: strip the TW wrapper and use `style={{ color: 'var(--nb-ink)' }}` or define a CSS utility class. The Notebook layout files (ranks 3, 5, 8 in the density table) are the primary location.

### 5c. Responsive / dark-mode / state variants

| Variant type | Approx. count | Translation |
|---|---|---|
| `sm:` / `md:` / `lg:` / `xl:` / `2xl:` | **233** | CSS `@media` queries — significant; mostly in page layouts |
| `hover:` / `focus:` / `disabled:` / `active:` | **98** | CSS pseudo-selectors (`:hover`, `:focus`, `:disabled`) |
| `dark:` (in TSX) | **29** | `.dark` class selector nesting |
| `dark:` (in CSS) | **31** (index.css + theme-notebook.css) | Already `.dark {}` blocks — these stay as-is |
| `group-*` / `peer-*` (in classNames) | **16** | CSS `:has()` or restructured selectors; moderate complexity |

The `darkMode: ["class"]` configuration means the app currently uses a `.dark` class on `<html>` (not `prefers-color-scheme`). All `dark:` TSX utilities become `.dark .component { ... }` rules. The 29 TSX `dark:` variants are concentrated in `SettingsPanel.tsx`, `loading.tsx`, and the `ui/` components.

The **233 responsive breakpoint** usages are the second-largest translation surface after arbitrary values. Most are in page layout files (ranks 3–10 in density table). These become `@media (min-width: ...)` blocks.

---

## 6. Non-Tailwind CSS that already exists

These files are the reference implementation for the replacement style. All pure CSS, no Tailwind directives:

| File | LOC | Description |
|---|---|---|
| `client/src/styles/textures.css` | **105** | SVG-based noise textures, CSS custom props for intensity, `.texture-*` utility classes |
| `client/src/styles/magic-amber.css` | **163** | `html.magic-amber` scoped design tokens; `.magic-*` CSS classes for all components |
| `client/src/styles/theme-notebook.css` | **743** | `html.theme-notebook` scoped design tokens; `.nb-*` CSS classes (paper, ink, elevation, layouts); 700+ lines of fully plain CSS |
| `client/src/index.css` (non-TW parts) | **~220** | `:root` and `.dark` CSS var blocks; `.hover-elevate`, `.toggle-elevate` helpers; scrollbar styles; Vellum tokens |

**Total non-Tailwind CSS**: ~1,231 lines. The notebook theme (`theme-notebook.css`, 743 lines) is the most complete example: it defines tokens, layout classes, typography classes, elevation, and component-level classes without any Tailwind. It is the direct template for how shadcn components should be rewritten.

`client/src/ui/notebook/` and `client/src/ui/magic-amber/` components consume these CSS classes and contain **zero Tailwind classes** — they are proof that complete UI components can be built on this pattern.

---

## Phased removal plan

### Phase 0 — Preconditions (no LOC churn; decisions and pre-work)

**What must be true before starting:**

1. **CSS replacement strategy agreed**: Choose one of:
   - (A) **CSS Modules** per component — maximum isolation, larger file count increase
   - (B) **Scoped utility CSS** — extend `index.css` with plain `.bg-primary`, `.text-sm`, etc. utility classes (lighter lift, still globally scoped)
   - (C) **Hybrid** — CSS Modules for shadcn components; utility CSS for page-level layout classes
   The notebook/magic-amber themes use approach (B). Recommend (C) for speed.

2. **Delete `@tailwindcss/typography` immediately** — `prose` class is unused. 0 consumer risk. Run `npm uninstall @tailwindcss/typography` and remove from `tailwind.config.ts` plugins array.

3. **Delete `client/src/components/ui/alert.tsx`** — confirmed 0 imports. Free delete, no consumer changes needed.

4. **Define `--color-positive` / `--color-negative` CSS vars** in `:root` (for the 8+ budget green/red dynamic class sites). Agree on the exact hex values (current: `rgb(34 197 94)` green, `rgb(239 68 68)` red from `status.*` config).

5. **Verify all `--vellum-*` tokens satisfy the full semantic token set** — compare `index.css :root` vars against `index.css :root[data-theme="vellum"]`. Currently vellum only defines its own namespace; whether it bridges `--background`, `--foreground`, etc. determines if the general Tailwind-CSS-var bridge needs to be ported.

**Verification**: `npm run build` passes on main before any Phase 1 work.

---

### Phase 1 — Eliminate `@apply` (index.css only)

**Files touched**: `client/src/index.css` only  
**Estimated LOC changed**: ~50 (10 `@apply` calls → explicit CSS declarations; `@layer` blocks become plain selectors)  
**Risk**: Low — pure CSS change, visually identical if done correctly  

**Work**:
- `@layer base`: Replace `@apply border-border` on `*` with `* { border-color: hsl(var(--border)); }`. Replace `@apply font-sans antialiased bg-background text-foreground` on `body` with explicit properties. Replace heading `@apply` with explicit `font-weight` / `letter-spacing`.
- `@layer components` `.glass-card` / `.glass-input`: Expand `@apply` to explicit properties. These two classes become permanent plain-CSS utilities (they're already named, scoped, and used in a non-Tailwind way).
- `@layer utilities`: `@apply hidden` on search cancel button → `display: none`. Scrollbar `@apply` → explicit `background-color` with `color-mix` for `/20` and `/40` alpha.
- Remove the three `@tailwind` directives — **do this last in Phase 5**, not now, because removing them breaks all other Tailwind classes still in use.

**Acceptance criteria**: `npm run build` passes; no visual diff in Storybook/manual review.  
**Rollback**: `git revert` the single commit.

---

### Phase 2 — Rebuild cva-based shadcn components

**Files touched**: 6 components in `client/src/components/ui/`  
**Estimated LOC changed**: ~350 (existing ~485 LOC across 6 files; rewrite to CSS Modules or scoped CSS + Radix)  
**Risk**: High — `button.tsx` has 42 import sites; visual regression in any variant is a P0 bug  

**Components** (order by risk: lowest first):
1. `label.tsx` (24 LOC, 1 cva, 27 imports) — trivial; `labelVariants` has one real variant (peer-disabled muted)
2. `sheet.tsx` (140 LOC, 1 cva, 1 import) — low blast radius despite size
3. `toast.tsx` (127 LOC, 1 cva, 2 imports) — `toastVariants` has default/destructive variants
4. `alert.tsx` (59 LOC, 1 cva, **0 imports**) — **delete, don't rewrite**
5. `badge.tsx` (38 LOC, 1 cva, 26 imports) — 4 variants; medium risk
6. `button.tsx` (97 LOC, 1 cva, 42 imports) — highest risk; do last, with screenshot comparison

**Strategy per component**: Keep Radix primitive wrapping; replace `cva(...)` with a plain function that selects a CSS Module class by variant name; replace `cn(...)` className concatenation with a simple string join. The `asChild` prop on button uses `@radix-ui/react-slot` which stays.

**Acceptance criteria**: All variant combinations render identically to pre-change screenshots. `npm run typecheck` passes (cva types are removed, variant prop types must be replicated manually).  
**Rollback**: Each component is an independent commit; revert individually.

---

### Phase 3 — Rebuild remaining 20 shadcn components

**Files touched**: `client/src/components/ui/*.tsx` (20 remaining)  
**Estimated LOC changed**: ~1,000 (mix of rewrites and class-string replacements)  
**Risk**: High — `select.tsx` (174 LOC, 23 imports) and `dialog.tsx` (132 LOC, 22 imports) are the hardest  

**Grouping** (suggested worktree batches):
- Batch A (low risk, small): `collapsible.tsx` (0 classes), `separator.tsx`, `skeleton.tsx`, `progress.tsx`, `switch.tsx`, `textarea.tsx`, `tooltip.tsx`, `toaster.tsx` — 8 files, ~100 LOC change
- Batch B (medium): `checkbox.tsx`, `tabs.tsx`, `table.tsx`, `card.tsx`, `input.tsx`, `alert-dialog.tsx` — 6 files, ~300 LOC change
- Batch C (high): `select.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `form.tsx`, `loading.tsx`, `organic-shapes.tsx`, `calendar.tsx` — 7 files, ~600 LOC change

**Special cases**:
- `calendar.tsx` (68 LOC, 21 class strings): Wraps `react-day-picker`. That library injects its own classes; the wrapper classNames style the container only, but the day-picker's internal class architecture is non-trivial.
- `loading.tsx` (232 LOC): Non-shadcn, uses `animate-spin`, `animate-pulse`, `animate-bounce`, `animate-fade-in`. These animation utilities come from `tailwindcss-animate` plugin. Replacement: define the equivalent `@keyframes` + `animation` rules in plain CSS (the keyframes already exist in `tailwind.config.ts` — just port them to a `.animations.css` file).
- `organic-shapes.tsx` (192 LOC): Non-shadcn; uses `cn()` heavily for positioning classes. Likely best handled as inline styles for the dynamic sizing/positioning logic.

**Acceptance criteria**: Same as Phase 2; screenshot comparison per component variant.  
**Rollback**: Per-batch revert.

---

### Phase 4 — Sweep page/component TSX files

**Files touched**: ~100 files across `client/src/pages/`, `client/src/components/` (excluding `ui/`)  
**Estimated LOC changed**: ~2,000–3,000  
**Risk**: Very High — widest surface; most likely source of visual regressions  

**Sub-phases** (each its own worktree or PR):

**4a — Notebook layout files** (ranks 3, 5, 8 in density; ~300 `text-[var(--nb-*)]` occurrences):
- `NotebookDashboardLayout.tsx`, `NotebookTodoLayout.tsx`, `NotebookCalendarLayout.tsx`, `NotebookTransactionsTab.tsx`, `NotebookCategoriesTab.tsx`, `NotebookAccountsTab.tsx`, `NotebookBudgetLayout.tsx`
- Strategy: The `text-[var(--nb-ink)]` pattern is the dominant class. Add `.nb-ink { color: var(--nb-ink); }` (and similar) to `theme-notebook.css` and replace all occurrences. This is mechanical once the CSS utility classes exist.
- Expected gain: ~300 arbitrary value occurrences eliminated.

**4b — Budget components** (ranks 4, 12; dynamic color templates):
- `TransactionsTab.tsx`, `CategoriesTab.tsx`, `BudgetSummaryCards.tsx`, `AccountsTab.tsx` + notebook equivalents
- Dynamic `text-green-600`/`text-red-600` patterns → replace with `var(--color-positive)` / `var(--color-negative)` (defined in Phase 0).
- `border-l-green-500` / `border-l-orange-500` → inline style or CSS vars.

**4c — Game components** (rank 7; hardcoded palette):
- `MinesweeperGame.tsx`, `MinesweeperPage.tsx`, `CompletionIndicator.tsx`, `DailyGauntlet.tsx`
- The Minesweeper cell color map (`text-blue-600 dark:text-blue-400` etc.) uses literal Tailwind color names with no CSS var equivalent. These either stay as literals in a JS constant (acceptable), become inline `style={}` with hardcoded hex, or get CSS vars defined for the game domain.
- Lowest priority for migration; games are self-contained.

**4d — Main pages and SettingsPanel** (ranks 1, 2, 9, 13–20):
- `SettingsPanel.tsx` (rank 1; 147 classNames), `ItemDetailPage.tsx` (96), `Dashboard.tsx` (73)
- Largest individual effort; mix of layout, typography, and interactive classes
- `SettingsPanel.tsx` uses `status-online/away/busy/offline` Tailwind color classes — needs CSS var definitions.

**4e — Remaining pages** (ranks 13–20 and below):
- ~40 files each with 20–60 `className` occurrences; straightforward conversion

**Responsive breakpoints (233 occurrences)**: As classes are migrated to CSS modules, media queries move with them. This is the largest single "hard work" category. Recommend a shared `breakpoints.css` module that exports CSS custom media queries (`--bp-sm`, etc.) once Chrome supports them; until then, inline `@media (min-width: 640px)` in each module.

**Acceptance criteria**: `npm run build` passes; visual regression test suite passes (or manual diff of all pages).  
**Rollback**: Sub-phase reverts.

---

### Phase 5 — Final cleanup: delete Tailwind from build

**Files touched**: `tailwind.config.ts`, `postcss.config.js`, `client/src/index.css`, `package.json`, `client/src/lib/utils.ts`  
**Estimated LOC changed**: ~30 (deletions)  
**Risk**: Low if all prior phases complete  

**Steps**:
1. Delete `tailwind.config.ts`
2. In `postcss.config.js`: remove `tailwindcss: {}` entry
3. In `client/src/index.css`: remove lines 6–8 (`@tailwind base/components/utilities`)
4. In `client/src/lib/utils.ts`: replace the 6-line `cn()` with a simple `(...args) => args.filter(Boolean).join(' ')` — or delete the file if all callers are already gone
5. `npm uninstall tailwindcss tailwindcss-animate class-variance-authority clsx tailwind-merge`
6. Port the 14 `@keyframes` definitions from `tailwind.config.ts` to a new `client/src/styles/animations.css` file before uninstalling (needed for `loading.tsx` and any `animate-*` classes still in use after Phase 3)

**Acceptance criteria**: `npm run build` and `npm run dev` work without any CSS build errors. No `tailwind` in `package.json`.

---

## Effort estimate

| Phase | Files changed | Est. LOC churn | Risk | Suggested worktree |
|---|---|---|---|---|
| 0 — Preconditions | 3 (delete 2, edit 1) | ~0 (+decisions) | Negligible | Any |
| 1 — @apply removal | 1 | ~50 | Low | Any |
| 2 — cva components | 5 (+ 1 delete) | ~350 | High | VELLUM |
| 3a — shadcn batch A | 8 | ~100 | Low–Med | BRAVO-2 |
| 3b — shadcn batch B | 6 | ~300 | Medium | BRAVO-2 |
| 3c — shadcn batch C | 7 | ~600 | High | VELLUM |
| 4a — Notebook layouts | 7 | ~400 | Medium | BRAVO-4 |
| 4b — Budget components | 8 | ~300 | Medium | BRAVO-4 |
| 4c — Game components | 4 | ~150 | Low | BRAVO-2 |
| 4d — SettingsPanel + main pages | 3 | ~400 | High | BRAVO-4 |
| 4e — Remaining pages | ~40 | ~800 | Medium | BRAVO-2 + BRAVO-4 |
| 5 — Delete pipeline | 5 | ~30 | Low | VELLUM |
| **Total** | **~100** | **~3,480** | — | — |

**Rough LOC churn**: ~3,500 lines changed/deleted, ~500 lines of new CSS written.

**Things that WILL break if done wrong**:
1. **`button.tsx` variants** — if `buttonVariants` is removed before all 42 call sites are updated, the app TypeScript-errors immediately and nothing renders. Must be done atomically.
2. **`dark:` mode** — if `darkMode: ["class"]` is removed before all `dark:` TSX utilities are converted to `.dark {}` CSS rules, dark mode breaks silently (no build error, just wrong styles).
3. **Responsive layout** — removing `sm:` / `md:` breakpoints without CSS media query replacements will collapse the layout on mobile. 233 occurrences; easy to miss one.
4. **`tailwindcss-animate` keyframes** — `loading.tsx` and any `animate-fade-in` / `animate-slide-in-*` class users depend on keyframes injected by the plugin. If the plugin is removed before the keyframes are ported to `animations.css`, all animations silently stop.
5. **`cn()` removal** — `cn()` is imported in 64 files. If `utils.ts` is deleted or `clsx`/`tailwind-merge` are uninstalled before all call sites are migrated, TypeScript build fails across ~half the codebase.
6. **CSS var `hsl(var(--x) / <alpha-value>)` syntax** — Tailwind's color config generates CSS using `<alpha-value>` as a literal placeholder. If Tailwind is removed but some code still uses classes like `bg-primary/50`, those classes won't exist. The alpha modifier system needs a plain-CSS equivalent (use `color-mix()` or explicit HSLA vars).

---

## Open questions for PI

1. **CSS replacement strategy**: CSS Modules per component, global utility CSS, or hybrid? This decision gates all shadcn Phase 2/3 work and must be made before any component rewriting starts.

2. **Dark mode mechanism**: After Tailwind is gone, does the app continue using a `.dark` class on `<html>` (current behavior) or migrate to `prefers-color-scheme: dark` media queries? The index.css already has a `.dark` block with explicit vars; the easiest path is keep `.dark` class and just port `dark:` utilities to `.dark .component` selectors. But this is an explicit call for PI to make.

3. **Minesweeper hardcoded color palette** (`text-blue-600 dark:text-blue-400` etc.): These are literal Tailwind color values with no CSS var backing. Migrate to CSS vars in a `game-colors.css`? Leave as JS `style` objects? Or keep them as a `MINE_COLORS` constant that returns raw hex? Needs a decision before Phase 4c.

4. **`react-day-picker` in `calendar.tsx`**: This library has its own opinionated class names. Does the team want to replace it, continue using it (adding overrides via plain CSS), or keep it as-is inside a CSS Module wrapper? The current shadcn calendar wrapper applies 21 class strings to the day-picker props.

5. **The `status.*` color tokens** (`online/away/busy/offline` RGB literals in tailwind.config): Where do these go? They're currently `rgb(34 197 94)` etc. hardcoded in the config. Promote to `:root` CSS vars, or inline the color values at the usage sites?

6. **`glass-card` / `glass-input`**: These two classes live in `@layer components` and use `dark:` Tailwind utilities. After Phase 1 they become plain CSS — but `dark:bg-black/40` uses `color-mix` semantics unavailable in CSS without `color-mix()`. Are these classes used by the active themes, or are they legacy from before the notebook/magic-amber split?

7. **Typography classes from Tailwind base reset**: `@tailwind base` injects a CSS reset (based on `preflight`). When it's removed, the browser's default stylesheet will apply. Is there an existing `normalize.css` / `reset.css` in the project, or does one need to be added as a precondition?

8. **`accordion-down` / `accordion-up` dead animations**: These keyframes are in `tailwind.config.ts` but there is no accordion component. Should they be ported to `animations.css` anyway (in case someone adds accordion later), or deleted?

9. **Vellum theme completion**: Vellum Phase 1 added `--vellum-*` tokens but does NOT yet override `--background`, `--foreground`, etc. (the standard Tailwind CSS var bridge). If shadcn components are rewritten against the standard vars, the Vellum theme may look wrong until Vellum Phase 2 bridges those vars. Should Tailwind removal wait for Vellum Phase 2, or proceed in parallel?

10. **Visual regression testing**: There is no automated screenshot/visual regression suite referenced in the test setup. Before Phase 2 begins, does PI want one added (e.g., Playwright visual comparison), or is manual review + peer sign-off sufficient given the LOC scale?
