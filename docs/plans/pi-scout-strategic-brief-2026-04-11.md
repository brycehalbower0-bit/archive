# PI-SCOUT Strategic Brief — 2026-04-11

Cross-reference of SCOUT inventory (`tailwind-removal-scout-2026-04-11.md`, commit `7f21682`) against PI-ANALYSIS 46-item frontend to-do (`frontend-todo-2026-04-11.md`, commit `02c270e`), evaluated through the lens of TAILWIND-1's active work on `tailwind-removal-phase-1`.

---

## 1. Resolved by TAILWIND-1

These items vanish or become trivially fixable once `tailwind-removal-phase-1` merges. TAILWIND-1 completed Phases A–C+E (shadcn rewrite, config amputation, package removal); Phase D (page rewrites) is resuming.

**L0 — Vellum token inertness & CSS-var bridge gap.** The first two L0 items (inert `--vellum-*` tokens; `[data-theme="vellum"]` not remapping `--background`/`--foreground`/`--primary`) are directly caused by Tailwind's intermediary layer masking the CSS vars. TAILWIND-1's config amputation (Phase E) deletes `tailwind.config.ts` and its `hsl(var(--x) / <alpha-value>)` bridge. Once components read CSS vars directly, wiring vellum tokens to `--background` etc. in a single `:root[data-theme="vellum"]` block becomes a one-commit fix with zero component changes. SCOUT Phase 0 precondition #5 explicitly calls this out.

**L0 — Zero-opacity shadows** (`index.css:70–77`). SCOUT inventoried the `@apply` directives in `index.css`; TAILWIND-1 Phase A replaced all 10 `@apply` calls with explicit CSS. The shadow vars themselves (`--shadow-sm` through `--shadow-2xl`) are defined in `:root` with `0.00` opacity — this is a value bug, not a Tailwind bug, but TAILWIND-1's `index.css` rewrite is the natural place to fix it since the file is already being edited. If TAILWIND-1 didn't bump the opacities, it's a one-line follow-up.

**L1 — `bg-background` overriding vellum body parchment** (cross-cutting [L0] and login-specific [L1]). Every `bg-background` in TSX resolves to Tailwind's `:root --background` (cool near-white). TAILWIND-1 Phase D replaces all Tailwind classes in page TSX files. After merge, `bg-background` class no longer exists; the replacement CSS either uses `var(--background)` directly (fixable by vellum remapping) or drops the override entirely.

**L1 — `--font-display` pointing to Outfit** and inconsistent `font-display` class usage across page h1s (WordlePage, BudgetPage, AdminPage, TodoListPage missing it). TAILWIND-1 Phase E deletes `tailwind.config.ts` where `fontFamily.display = var(--font-display)` maps to Outfit. Post-merge, `--font-display` can be set to Fraunces in the vellum block. The inconsistent `font-display` class issue is partially addressed — TAILWIND-1's page rewrites touch all these files, but whether it added `font-display` uniformly depends on the mechanical conversion fidelity.

**L1 — Rainbow gradient icon tiles** (ToolsLandingPage, GamesPage). These are hardcoded Tailwind 500-weight gradients (`from-blue-500 to-cyan-500` etc.). TAILWIND-1 Phase D converts these — the gradients will become inline styles or CSS classes, making them editable without Tailwind knowledge. Not "fixed" aesthetically, but unblocked for a design pass.

**SCOUT items resolved:** `@tailwindcss/typography` removal (unused `prose`), `alert.tsx` deletion (0 imports), all 10 `@apply` eliminations, `tailwind.config.ts` deletion, `cn()`/`cva`/`clsx`/`tailwind-merge` removal, `postcss.config.js` cleanup.

---

## 2. Still Open After TAILWIND-1

These items survive the merge and need separate sessions.

**L0 — Admin blank page for non-admins** (`AdminPage.tsx:167–169` returns `null`). Pure logic bug — no redirect, no error. TAILWIND-1 only touches CSS classes; the `null` return is untouched. Needs a dedicated fix: redirect to `/` or render a 403 message.

**L0 — Library page is empty** (`LibraryPage.tsx` renders only a Back button). No Tailwind involvement — this is a missing-feature issue. Either build it or hide the nav entry.

**L1 — Login identity icon is `<Package>`** (shipping box). Purely semantic/brand issue, not CSS-related.

**L1 — Duplicate icons**: Wordle/Crossword both use `<Type>`; Daily Puzzle/Practice Mode both use `<Target>`. Icon selection is in page JSX, unrelated to Tailwind.

**L1 — Three parallel aesthetic systems** (default, magic-amber, notebook) with conditional component forks (`uiStyle === "notebook"` in Budget, Dashboard, Calendar, Todo). TAILWIND-1 removes Tailwind but doesn't unify the theme systems. The notebook/magic-amber CSS files and their dedicated component trees survive intact.

**L1 — 20+ Google Fonts loaded on every page** (`index.html:25`). The mega font-link is in static HTML, outside TAILWIND-1's scope entirely.

**L1 — Budget `Calendar` icon for Transactions tab**; identical stat-card anatomy across all pages; identical page header skeleton. These are UX/design decisions, not CSS framework issues.

**L2 — Opacity-hidden interactive controls** (delete buttons, Quick Access removes). These use `opacity-0 group-hover:opacity-100` — TAILWIND-1 converts the classes but preserves the pattern. The accessibility problem (keyboard users can't see these) survives.

**L2 — All empty states are generic** (icon + muted text). Content/UX problem, not CSS.

**L3/L4 — All polish/wishlist items** (login card floating in empty space, win/loss confetti, sectional spatial variation, empty state illustrations). None are Tailwind-dependent.

---

## 3. New Risks Introduced by TAILWIND-1

TAILWIND-1 touches ~117 files with mechanical CSS migration. Specific risk vectors:

**Responsive breakpoint loss.** SCOUT counted 233 responsive variants (`sm:`, `md:`, `lg:`, etc.). Each must become an explicit `@media` query. A single missed breakpoint collapses layout on mobile with no build error. SCOUT flagged this as risk #3 in the "Things that WILL break" section. Quick Access `min-w-[200px]` on 358px viewport (PI-ANALYSIS L2) could get worse if the replacement doesn't preserve the constraint.

**Dark mode regression.** 29 `dark:` variants in TSX plus 31 in CSS. If any `dark:` prefix is dropped without a `.dark` selector equivalent, dark mode silently degrades. No build-time signal.

**`group-hover` / `peer` selector translation.** 16 occurrences use Tailwind's `group-*`/`peer-*` combinators. CSS equivalents require restructured selectors (`:has()`, sibling combinators). If TAILWIND-1 used a mechanical find-replace, these may be broken or missing.

**Animation breakage.** 14 keyframes lived in `tailwind.config.ts`; `loading.tsx` uses `animate-spin`, `animate-pulse`, `animate-bounce`, `animate-fade-in` from `tailwindcss-animate`. If keyframes weren't ported to a standalone CSS file before the plugin was removed, all animations silently stop. SCOUT flagged this as risk #4.

**Alpha-value / opacity syntax.** Tailwind's `bg-primary/50`, `shadow-primary/25` etc. use a `<alpha-value>` placeholder system. Post-removal, any lingering `/50` syntax in CSS becomes meaningless. Needs `color-mix()` or explicit HSLA. SCOUT flagged this as risk #6.

**Specificity conflicts.** The existing notebook (743 LOC) and magic-amber (163 LOC) CSS files were written to coexist with Tailwind's specificity. Removing Tailwind's reset (`@tailwind base` = Preflight) changes the baseline specificity. Elements may inherit browser defaults (margins on `h1`, list bullets) that Preflight previously suppressed. SCOUT open question #7.

---

## 4. Recommended Next Sessions

| Session | Mandate | Depends on | Parallelizable? |
|---|---|---|---|
| **TAILWIND-1** (resume) | Complete Phase D page rewrites; verify animations ported | — | Running now |
| **VELLUM-WIRE** | Single commit: `:root[data-theme="vellum"]` block remapping `--background`, `--foreground`, `--primary`, `--font-display`, `--font-sans` to vellum values; fix shadow `0.00` opacities | TAILWIND-1 merge | No — needs clean post-merge `index.css` |
| **FONT-TRIM** | Trim `index.html` mega font-link to Fraunces + IBM Plex Sans + one mono; remove 20+ unused families | None | Yes — independent HTML edit |
| **ADMIN-403** | Fix `AdminPage.tsx` null return → redirect or 403 component | None | Yes |
| **LIBRARY-DECIDE** | Either build Library page content or remove from nav + tool grid | None | Yes |
| **THEME-UNIFY** | Eliminate conditional `uiStyle === "notebook"` component forks; single token-layer theme system | TAILWIND-1 + VELLUM-WIRE | No |
| **ICON-AUDIT** | Replace duplicate/semantically-wrong icons (Package→logo, Type→distinct per game, Target→distinct per mode, Calendar→Receipt for transactions) | None | Yes |
| **A11Y-PASS** | Fix opacity-hidden controls (always-visible on focus), add visible labels to icon-only buttons, audit keyboard navigation | TAILWIND-1 merge | No — needs stable CSS |
| **VISUAL-REGRESS** | Add Playwright screenshot comparison suite; capture baseline post-TAILWIND-1 merge | TAILWIND-1 merge | No |

---

## 5. Dependencies and Ordering

```
TAILWIND-1 (in progress)
    │
    ├── merge ──► VELLUM-WIRE ──► THEME-UNIFY
    │                │
    │                └──► A11Y-PASS
    │
    ├── merge ──► VISUAL-REGRESS (capture baseline)
    │
    │   (parallel, no dependency on TAILWIND-1)
    ├── FONT-TRIM
    ├── ADMIN-403
    ├── LIBRARY-DECIDE
    └── ICON-AUDIT
```

**Critical path:** TAILWIND-1 → merge → VELLUM-WIRE → THEME-UNIFY. This is the longest chain and the one that resolves the most L0/L1 items (vellum inertness, bg-background override, font-display, shadow opacity).

**Parallel work available now:** FONT-TRIM, ADMIN-403, LIBRARY-DECIDE, and ICON-AUDIT have zero dependency on the Tailwind removal branch. Any idle session can pick these up immediately.

**Risk mitigation:** VISUAL-REGRESS should run immediately after TAILWIND-1 merges to capture the post-migration baseline before VELLUM-WIRE or THEME-UNIFY make further changes. Without it, visual regressions from TAILWIND-1 vs. VELLUM-WIRE will be indistinguishable.

---

*Generated by PI-SCOUT, 2026-04-11. Sources: SCOUT inventory (7f21682), PI-ANALYSIS todo (02c270e), TAILWIND-1 progress (tailwind-removal-phase-1 branch).*
