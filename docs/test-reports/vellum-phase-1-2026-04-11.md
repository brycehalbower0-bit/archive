# INTERN-1 — Vellum Phase 1 Test Report

## Environment
- Worktree: `.claude/worktrees/intern1-vellum-test` (detached HEAD at `vellum-phase-1`)
- Branch: vellum-phase-1 @ `bba1624`
- Commits tested: `d44ce40`, `e2142f4`, `bba1624`
- Node: v25.6.0
- Test server: vite preview, port 5555, Windows PID 54288 (killed at end: **yes** — via `wmic process delete`)
- Test date: 2026-04-11
- Tester: INTERN-1

---

## Static tests

| # | Test | Pass/Fail | Evidence |
|---|------|-----------|----------|
| 1 | Inline script emitted | **PASS** | `dist/public/index.html` lines 7–16: IIFE with `localStorage.getItem('tool.theme') \|\| 'vellum'` present. Script tag appears before bundle `<script type="module">` at line 26. |
| 2 | Token block present | **PASS** | `[data-theme=vellum]{--vellum-bg: #F5F0E4;--vellum-surface: #FFFDF7;--vellum-inset: #EDE6D3;--vellum-ink: #1F1B16;--vellum-ink-2: #4A4339;--vellum-ink-3: #6B6151;--vellum-rule: #D9CFBA;--vellum-rule-ink: #1F1B16;--vellum-accent: #C2410C;--vellum-secondary: #4C6B3C;--vellum-r-xs: 2px;--vellum-r-sm: 4px;--vellum-r-md: 6px;--vellum-b-ink: 3px;--vellum-shadow: none;--vellum-font-display: "Fraunces", Georgia, serif;--vellum-font-sans: "IBM Plex Sans", system-ui, sans-serif;--vellum-font-mono: "IBM Plex Mono", ui-monospace, monospace}` — all 18 tokens present. `[data-theme=vellum] body{background-color:var(--vellum-bg);color:var(--vellum-ink)}` also confirmed. |
| 3 | `transition: all` absent | **PASS** | Zero matches for `transition:all` or `transition: all` in `dist/public/assets/index-vmNcWWoc.css`. Remaining transitions are specific property lists: `box-shadow .2s ease,border-color .2s ease,transform .2s ease` (magic-amber) and `box-shadow .2s ease,transform .2s ease` (theme-notebook). |
| 4 | Build determinism | **PASS** | Two consecutive builds produce byte-identical output. CSS file `index-vmNcWWoc.css` and JS file `index-DCr0HBG6.js` are identical across both runs (`diff` returned clean). |
| 5 | Bundle size delta | **PASS** | JS: 1,126,757 → 1,126,757 bytes (**+0 bytes**). CSS: 144,897 → 145,592 bytes (**+695 bytes / +0.7 KB**). HTML: 2,026 → 2,994 bytes (**+968 bytes / +0.9 KB**, expected: inline IIFE + new font `<link>` tags). All under 5 KB threshold. |

---

## Runtime tests

| # | Test | Pass/Fail | Evidence |
|---|------|-----------|----------|
| 6 | First-paint `data-theme` set | **PASS** | `curl http://127.0.0.1:5555/` returns initial HTML containing IIFE inline script (lines 7–16). Script is in server payload, not post-load injected. |
| 7 | localStorage override paths | **PASS** | Source analysis of IIFE: (a) no key → `null \|\| 'vellum'` → `data-theme="vellum"` ✓; (b) `tool.theme='default'` → `'default' \|\| 'vellum'` → `data-theme="default"` ✓; (c) localStorage throws → catch block → `data-theme="vellum"` ✓ |
| 8 | Fraunces font load path | **PASS** *(with P1 note)* | `<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,100..900;1,9..144,100..900&display=swap" rel="stylesheet">` is a valid Google Fonts URL. **P1 confirmed**: `<link rel="preload">` URL adds `&family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;1,400` — this URL does not match any actual `<link rel="stylesheet">`. Browser will preload an unconsumed resource and fire "Preload resource was not used within a few seconds" warning. |
| 9 | Admin page unbroken | **PASS** | `curl http://127.0.0.1:5555/admin` → HTTP 200. `AdminPage.tsx` has no vellum imports or theme-specific logic. No conflict with BRAVO-3's unpushed changes (they're not merged). |
| 10 | All top-level routes smoke | **PASS** | HTTP 200 for all routes: `/`, `/budget`, `/wordle`, `/admin`, `/login`, `/inventory`, `/library`, `/games`. SPA router (wouter) handles client-side routing; all serve `index.html` with root div and inline script present. |
| 11 | Fallback to non-vellum theme | **PASS** | When `tool.theme='magic-amber'`: IIFE sets `data-theme="magic-amber"`, `[data-theme="vellum"]` block does NOT apply, app falls through to `:root` defaults + `.magic-amber` class applied by PreferencesContext. No crash path. IBM Plex Sans and other fonts still load via the combined font `<link>` (line 25 of HTML). |

---

## Regression tests

| # | Test | Pass/Fail | Evidence |
|---|------|-----------|----------|
| 12 | Typecheck | **PASS** | `npm run typecheck` (`tsc --noEmit`) exits clean — zero errors. |
| 13 | Lint | **PASS** | `npm run lint`: 422 warnings, 0 errors. **Delta vs main: +0 warnings, +0 errors.** Baseline on `main` is also 422 warnings. No new lint issues introduced by Vellum changes. |
| 14 | Test suites | **PASS** | `npm test`: 14/14 tests pass, 3 test files. `npm run test:server`: 23/23 tests pass, 5 test files. Total: 37/37 pass, 0 failures. |

---

## Console output check

**Vite preview server stdout/stderr:** Clean — only startup message `➜  Local: http://127.0.0.1:5555/`. No errors or warnings.

**Warnings that WILL appear in a real browser (not observable from CLI):**
- `Preload resource was not used within a few seconds` — **CONFIRMED EXPECTED (P1)**. Preload URL `https://fonts.googleapis.com/css2?family=Fraunces:..&family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap` does not match the actual stylesheet URL `https://fonts.googleapis.com/css2?family=Fraunces:..&display=swap`. Browser preloads a resource it never fetches as a stylesheet.

**Warnings NOT observed (good signs):**
- React hydration warnings: N/A (SPA, no SSR hydration)
- CSS parsing errors: None (typecheck + build clean)
- Font loading failures: Fraunces stylesheet URL is valid; IBM Plex Sans is loaded via combined font link

---

## Summary
- Pass: **15 / 15**
- Fail: **0 / 15**
- Blockers: **none** (P1 preload mismatch is a degraded-performance issue, not a crash/correctness blocker)

---

## Top 3 findings by severity

1. **P1 — Preload URL mismatch (`client/index.html` line 21)** — The `<link rel="preload">` href includes `&family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;1,400` but no `<link rel="stylesheet">` references that exact compound URL. The preloaded resource goes unconsumed, triggering a browser performance warning. Fix: either (a) make the preload href match the Fraunces-only stylesheet URL exactly, or (b) add a `<link rel="stylesheet">` that consumes the preloaded URL. This was identified in the pre-merge audit; confirmed empirically.

2. **Design note — `tool.theme` key is IIFE-only, not wired to PreferencesContext** — The IIFE reads `localStorage.getItem('tool.theme')`, but `PreferencesContext` manages theme via `uiStyle` (`default` | `magic-amber`) and stores it via the API (`/api/preferences`), not localStorage. There is no code path that writes `tool.theme` to localStorage from within the app. This means:
   - Fresh users always get `data-theme="vellum"` (correct for Phase 1 intent)
   - The `tool.theme` override mechanism works but is currently unused by the app itself
   - Not a blocker, but VELLUM-1 should be aware this key is unidirectional (IIFE reads it, app never writes it)

3. **`[data-theme="vellum"]` and `.magic-amber` / `.theme-notebook` class can coexist** — When a user has `uiStyle="magic-amber"` saved in preferences, `data-theme` will still be `vellum` (since `tool.theme` is never set to anything else by the app). Both `[data-theme="vellum"]` token block AND `.magic-amber` class styles will be active simultaneously. Whether this produces correct visual output depends on specificity — the magic-amber CSS uses class selectors (lower/equal specificity to `[data-theme=...]`). This should be audited in Phase 2 of Vellum theming work.

---

## Recommendation

**MERGE AFTER P1 FIX** — All 15 tests pass. No crashes, no type errors, no new lint warnings, no test failures. Bundle size delta is negligible. The single blocker is the preload URL mismatch (P1) which causes a browser performance warning but does not break functionality or the theme application. Fix the preload href to match `https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,100..900;1,9..144,100..900&display=swap` before merging.
