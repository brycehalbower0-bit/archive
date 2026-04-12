# Frontend To-Do — 2026-04-11

Source: INTERN-2 critique (`docs/critiques/frontend-critique-2026-04-11.md`, commit `ae2cd10`)  
Analyst: PI-ANALYSIS  
Branch: `pi-analysis-todo` off `claude/ecstatic-tesla` (HEAD `4be8598`)

---

## Summary count

| Level | Count | Label |
|-------|-------|-------|
| L0    | 6     | CRITICAL — blocks production quality |
| L1    | 19    | HIGH — degrades UX/visual coherence |
| L2    | 12    | MEDIUM — noticeable gap, app functional |
| L3    | 6     | LOW — polish |
| L4    | 3     | WISHLIST — future vision |
| **Total** | **46** | |

---

## 1. Global / Design System

- **[L0]** Vellum token block (`client/src/index.css:281–306`) is entirely inert — `--vellum-bg`, `--vellum-accent`, `--vellum-font-display`, etc. are never consumed by any Tailwind utility or component style; live computed styles confirm `rgb(80,72,229)` primary and `Plus Jakarta Sans` body font, both from `:root` defaults. `[TW1-COVERS]` — Done when every Tailwind utility resolves to vellum values under `[data-theme="vellum"]`.

- **[L0]** `[data-theme="vellum"]` block never remaps the standard CSS variables Tailwind/shadcn actually consume (`--background`, `--foreground`, `--primary`, `--card`, `--border`, `--radius`, `--font-display`, `--font-sans`). The wiring gap is in `client/src/index.css` — a single `:root[data-theme="vellum"]` block with remaps would fix the entire theme cascade with zero component changes. `[TW1-COVERS]` — Done when primary button is `#C2410C` and body font is IBM Plex Sans in production.

- **[L0]** All CSS shadow variables are defined with `0.00` opacity (`client/src/index.css:70–77`): `--shadow-sm: 0px 2px 0px 0px hsl(220 10% 50% / 0.00)` through `--shadow-2xl`. Every `shadow-sm`/`shadow-md`/`shadow-lg` Tailwind class renders no shadow at all. The site is accidentally flat by broken config, not deliberate flat design. `[TW1-COVERS]` — Done when shadow variables have non-zero opacity and elevation reads as intended.

- **[L1]** Three parallel aesthetic systems coexist with no unification: default (blue-violet `:root`), `magic-amber`, and `notebook` — plus the unapplied vellum. The `uiStyle === "notebook"` conditional rendering in Budget, Dashboard, Calendar, and Todo (`TodoListPage.tsx:31`, `BudgetPage.tsx`, `Dashboard.tsx`, `CalendarPage.tsx`) forks entire layout trees per theme rather than using a single token system. Done when a single CSS variable layer drives all theme variation without conditional component forks.

- **[L1]** `client/index.html:25` mega font-link downloads 20+ font families (Architects Daughter, DM Sans, Fira Code, Geist, Geist Mono, IBM Plex Mono, IBM Plex Sans, Inter, JetBrains Mono, Libre Baskerville, Lora, Merriweather, Montserrat, Open Sans, Outfit, Oxanium, Playfair Display, Plus Jakarta Sans, Poppins, Roboto, Roboto Mono, Source Code Pro, Source Serif 4, Space Grotesk, Space Mono) on every page load; only one is rendered. Every other download is dead network cost. Done when font loads are trimmed to the two fonts the vellum system actually uses (Fraunces + IBM Plex Sans) plus a fallback.

- **[L1]** `--font-display` at `:root` points to `Outfit` (`tailwind.config.ts:86`), not `Fraunces`. Until vellum tokens are wired, Outfit is the display font — personality-free geometric sans, no editorial voice. `[TW1-COVERS]` — Done when `--font-display` resolves to Fraunces under the vellum theme.

- **[L2]** Global base rule `h1, h2, h3, h4, h5, h6 { font-family: var(--font-display); }` (`client/src/index.css:161–164`) conflicts with Tailwind's reset and is inconsistently overridden by page-level `font-bold` classes that omit `font-display`. This creates a two-class heading system depending on whether a page explicitly sets `font-display` as a utility. Done when all headings reliably render the display font via a single authoritative rule.

---

## 2. Login / Auth

- **[L1]** `bg-background` on the login page container (`LoginPage.tsx`) overrides the vellum `body` background of `#F5F0E4` with `rgb(248,250,252)` — the cool `:root` near-white. Confirmed live: `window.getComputedStyle(document.querySelector('.bg-background')).backgroundColor` → `rgb(248,250,252)`. The warm parchment intention is completely eclipsed. `[TW1-COVERS]` — Done when the page wrapper background resolves to vellum parchment.

- **[L1]** The login identity icon is `<Package>` (a 3D shipping box) in a purple-tinted circle (`bg-primary/10`). This icon was appropriate when the app was only an inventory manager. It is now the first brand impression for a multi-tool app including word games, a budget tracker, and a calendar. There is no identity coherence between the shipping box and any other feature. Done when the login icon reflects the actual multi-tool nature of the app or a purpose-built logo mark.

- **[L2]** Login page has four distinct color families simultaneously: `bg-primary/10` (indigo circle), Google brand colors (`#4285F4`, `#34A853`, `#FBBC05`, `#EA4335`) inline in SVG at `LoginPage.tsx:246–249`, the white card, and the indigo Sign In button (`LoginPage.tsx`). No color coordination. Done when Google button colors are the only multi-color exception and all other elements use the vellum system palette.

- **[L3]** Login card floats in empty negative space — no illustration, no background pattern, no typographic treatment, no architectural relationship between card and page. Indistinguishable from any other shadcn login. Done when the login page has at least one deliberate background treatment that anchors the card.

---

## 3. Home / Dashboard (ToolsLandingPage)

- **[L1]** Rainbow gradient icon tiles throughout tool grid are hardcoded Tailwind 500-weight gradients (`ToolsLandingPage.tsx:46–155`): `from-blue-500 to-cyan-500`, `from-green-500 to-emerald-500`, `from-purple-500 to-pink-500`, `from-orange-500 to-red-500`, etc. Twelve tools, twelve arbitrary colors. Not vellum tones, not coherent, not themed. Will not change with any theme switch. Done when icon tiles use a single-system treatment (e.g. vellum accent on inset background) across all tool cards.

- **[L1]** Wordle (`ToolsLandingPage.tsx:87`) and Crossword (`ToolsLandingPage.tsx:109`) both use the `<Type>` Lucide icon — a typographic 'T' cursor used to indicate text formatting, semantically wrong for both, and identical between two different tools. Users cannot distinguish these tools by icon alone. Done when each tool has a semantically distinct icon.

- **[L1]** Library card description is `"Your library"` (`ToolsLandingPage.tsx:149`) — two words that describe nothing. Placeholder copy shipped to production. Done when the description communicates actual purpose.

- **[L2]** Quick Access section (`ToolsLandingPage.tsx:382`) uses `Plus` icon as the add-to-quick-access affordance — looks like decoration, not an interactive control. Visual differentiation between "not in quick access" and "in quick access" states is weak (Plus → filled Star). Done when the interaction has a clear label or explicit toggle affordance that communicates interactivity on first view.

- **[L2]** Quick Access `flex-wrap` with `min-w-[200px]` buttons on a 358px content area produces unpredictable single-column layout on mobile (`ToolsLandingPage.tsx`). Intent was two-column; actual result on 390px viewport is single-column per button. Done when Quick Access buttons use a predictable responsive grid (`grid-cols-2` or controlled flex) at narrow widths.

- **[L3]** Home page composition is a single centered column — header, stats, Quick Access, grid — with no asymmetry or spatial interest. Every element is horizontally centered or left-aligned. Done when at least one layout decision differentiates this page from the generic template (e.g. offset header, sidebar Quick Access).

---

## 4. Budget

- **[L1]** Budget `h1` uses `text-2xl sm:text-3xl font-bold` (`BudgetPage.tsx:549`) — no `font-display`. Dashboard uses `text-4xl font-display font-bold`. Same semantic heading level, different typography spec across pages. Done when all page-title h1s use a single consistent typographic rule.

- **[L1]** Transactions tab icon is `Calendar` — a calendar icon for a list of transactions (`BudgetPage.tsx:568–585`). Semantically incorrect. The most important tab has the worst icon. Done when the Transactions tab uses a semantically appropriate icon (e.g. `Receipt`, `List`, `ArrowLeftRight`).

- **[L2]** Budget page (and every other page) uses the identical four-card stat grid anatomy. There is no visual differentiation between "financial summary" and "game statistics." Done when the budget stat cards have a typographic or color treatment that signals financial context (e.g. monospaced numbers, specific color coding for positive/negative).

- **[L3]** Budget auth-required empty state (`BudgetPage.tsx:523–535`): Wallet icon, `t("messages.authRequired")` text, generic Card. No guidance, no personality. Done when the empty/auth state for budget provides a next action (sign in link) and context-appropriate language.

---

## 5. Wordle

- **[L1]** Wordle `h1` (`WordlePage.tsx:141`): `text-4xl font-bold` — missing `font-display`. Four other pages apply `font-display` to their h1; this one does not. Inconsistent typographic treatment at the same heading level. Done when `font-display` is applied consistently to all page-level h1s.

- **[L1]** Daily Puzzle and Practice Mode both use the `<Target>` icon (`WordlePage.tsx:265`, `292`). Two meaningfully different game modes, identical icons. Done when each mode has a visually distinct icon that reinforces the semantic difference.

- **[L2]** Information architecture is inverted: settings collapsible panel appears above the primary mode-selection cards (`WordlePage.tsx`). New users see the settings UI before they see the game start actions. Done when primary actions (start game) appear above secondary controls (settings).

- **[L3]** Win/loss completion dialog (`WordlePage.tsx:342–366`) is a generic `Dialog` with no animation, no confetti, no celebration moment. Uses the same modal pattern as a budget transaction delete confirmation. Done when the win state has at least one moment of delight distinct from a destructive-action modal.

---

## 6. Admin

- **[L0]** `AdminPage.tsx:167–169` returns `null` for non-admin users — the route renders a blank white page with no explanation, no redirect, no error message. A user who navigates to `/admin` without admin role sees nothing. Done when unauthorized access to `/admin` results in a redirect to home or an explicit permission-denied message.

- **[L2]** Admin page uses `container mx-auto p-6 space-y-6` with no visual differentiation from standard content pages. No background treatment, no visual hierarchy that signals "this is a privileged surface." Done when the admin page has at least one visual signal (distinct header treatment, warning border, restricted-access badge) that communicates elevated access level.

---

## 7. Library

- **[L0]** `LibraryPage.tsx:5–23` renders a Back button and nothing else. The page is listed in the navigation, accessible at a production URL, and has zero content. The tool card description (`ToolsLandingPage.tsx:149`) reads `"Your library"` — a placeholder. This is a blank page shipped to production users. Done when Library is either built with real content or removed from the nav entirely (and its tool card hidden or marked "coming soon").

---

## 8. Inventory (Dashboard)

- **[L1]** Inventory page background uses glass morphism: `bg-white/60 backdrop-blur-xl border border-white/20 rounded-3xl shadow-xl` (`Dashboard.tsx:330–331`). `rounded-3xl` is 24px radius — four times the vellum spec of `--vellum-r-md: 6px`. The glass effect requires a visually interesting background to justify itself; on a near-white-to-near-white gradient, the frosting produces nothing. These two approaches (glass + vellum editorial) are mutually incompatible. Done when the inventory card uses border-radius consistent with the vellum spec and eliminates the glass effect.

- **[L1]** The "Add Item" button hover state (`Dashboard.tsx:302–306`) uses `shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30` — indigo glow, not elevation shadow. The `Plus` icon has `group-hover:rotate-90 transition-transform duration-300` — 90° rotation on hover. This motion metaphor (icon becomes X) belongs in a different aesthetic register from editorial paper. Done when hover states use elevation semantics (non-colored shadows) and icon motion is removed or replaced with an on-brand animation.

- **[L2]** Inventory empty state (`Dashboard.tsx:390–395`): Package icon at 50% opacity, "No items found", "Try adjusting your search" — canonical generic empty state with no illustration, no personality, no invitation to add a first item. Done when the inventory empty state is context-specific and includes a primary action to add the first item.

- **[L3]** Inventory background gradient (`Dashboard.tsx:279`: `bg-gradient-to-br from-background via-muted/30 to-muted/50`) reads as generic cloud-dashboard aesthetic — cool blue-white tonal shift. Inconsistent with the warm parchment vellum direction. Done when the page background resolves to a vellum-appropriate treatment after token wiring.

---

## 9. Games Hub (GamesPage)

- **[L1]** Rainbow gradient tiles reproduced on GamesPage (`GamesPage.tsx:294`: `w-16 h-16 rounded-2xl bg-gradient-to-br ${game.color}`) — same hardcoded Tailwind 500-weight gradients, seven game types, seven arbitrary colors. Same problem as ToolsLandingPage. Done when game tiles use the same single-system icon treatment as tool tiles (see Home section).

- **[L2]** Game stat cards (`GamesPage.tsx:171–210`) have `cursor-pointer` and navigate to `/games/stats` on click — but there is no visual indication of interactivity beyond hover state. A keyboard or non-hovering user has no affordance. Done when clickable stat cards have a visible interactive indicator (chevron, underline on title, or explicit "View stats" link text).

- **[L2]** Tab components across pages behave inconsistently: GamesPage `TabsList` sizes to content width; BudgetPage and TodoListPage use `grid w-full`. No apparent rationale for the difference. Done when tab layout strategy is consistent across all pages (prefer `grid w-full` for page-level tabs).

- **[L3]** `texture-noise` class on GamesPage background (`GamesPage.tsx:133`) is a garnish on a cool slate gradient — texture without a visually interesting substrate produces nothing. Done when background texture, if used, sits on a warm or visually distinct base that makes the texture legible.

---

## 10. Cross-cutting (Responsive, A11y, Motion, Typography)

- **[L0]** `bg-background` class applied to every page container overrides the vellum body background (`#F5F0E4`) with the `:root` cool near-white (`rgb(248,250,252)`) — confirmed live on login, home, and presumably every authenticated page. This is the single most widespread symptom of the disconnected vellum system. `[TW1-COVERS]` — Done when `bg-background` resolves to `--vellum-bg` under `[data-theme="vellum"]`.

- **[L1]** `font-display` class applied inconsistently: `Dashboard.tsx:295`, `GamesPage.tsx:147`, `ToolsLandingPage.tsx:271`, `GameStatsPage.tsx:64` use it on h1; `WordlePage.tsx:141`, `BudgetPage.tsx:549`, `AdminPage.tsx:176`, `TodoListPage` do not. Same semantic heading level, different treatment. Done when all page-title h1s have `font-display` applied via a shared heading component or consistent class.

- **[L1]** Stat-card grid (`grid grid-cols-1 md:grid-cols-3/4`) is the only composition vocabulary: used on Dashboard, BudgetPage, GamesPage, WordlePage, GameStatsPage, and via StatsDashboard. Financial data, inventory metadata, and game statistics use identical card anatomy. Users have no spatial cue that they have moved between functional domains. Done when at least Budget, Games, and Inventory have one composition-level difference in their primary content area that signals domain context.

- **[L1]** Same header skeleton (`ArrowLeft ghost button → icon in rounded bg-primary/10 → h1 → muted subtitle`) across Dashboard, BudgetPage, TodoListPage, CalendarPage, GamesPage. A word game and a budget tracker open with identical visual grammar. Done when each major section has at least one header-level design decision that distinguishes it from the generic template.

- **[L2]** Opacity-hidden interactive controls: ghost delete buttons in inventory table (`Dashboard.tsx:483–489`), Quick Access remove buttons (`ToolsLandingPage.tsx:310–320`), and inline tag removes (`Dashboard.tsx:147–151`) all use `opacity-0 group-hover:opacity-100`. Keyboard users who tab to these buttons trigger display but get no visible label — only `title` attribute for screen readers, not surfaced visually. Done when icon-only buttons have always-visible or focus-visible labels and are never hidden solely via opacity.

- **[L2]** All empty states across the application (inventory, budget auth wall, library non-content) are generic icon + muted text + optional button — no personality, no onboarding guidance, no next-step CTA that reinforces the section's purpose. Done when each empty state has context-specific copy and a primary action appropriate to the blank-slate context.

- **[L4]** Sectional spatial variation: Budget should feel financially serious (denser, tabular); Games should feel playful (looser, more breathing room); Calendar should have large spatial zones. Currently all pages use one composition template. Done when each major section makes at least one distinct spatial decision in background, heading scale, or primary content area layout.

- **[L4]** Win/loss and achievement motion: games throughout the site handle completion states with generic dialogs. A dedicated motion system for moments of reward (confetti, animated score reveal, streak celebration) would materially differentiate the games section from the productivity tools. Done when game completion states have purpose-built animation distinct from destructive-action modals.

- **[L4]** Empty state illustration system: all empty states use Lucide icons at reduced opacity. A set of purpose-drawn or purpose-selected illustrations per section would provide visual identity and onboarding warmth. Done when empty states use section-specific imagery rather than generic Lucide icons.
