# Style Foundation and App Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the approved style guide to the code, and build the app shell with the three destinations Exams, Leaderboard, and Profile.

**Architecture:** `STYLE.md` already contains the tested code for the tokens, the root layout, and the ring component. This plan copies that code into the app, adds a small test runner, and builds the shell: a glass tab bar on phone and tablet, a glass sidebar on desktop, and three pages with a page header and an empty state. The Profile page gets a theme switch. No exam data and no backend are in this plan.

**Tech Stack:** Next.js 16.4.6 (App Router, Turbopack), React 19.3, Tailwind CSS 4.3.3, TypeScript, pnpm, Vitest, `@phosphor-icons/react`.

**Spec:** `STYLE.md` (repository root). Read it before each task. Section numbers in this plan refer to it.

**Product spec:** `docs/superpowers/specs/2026-11-27-examinatooooor-app-design.md`. This plan is part 0 of its build order (section 22 of the product spec).

## Global Constraints

- Do the work on a branch named `feat/style-foundation`, not on `main`.
- Use `pnpm` only. Do not change the versions of `next`, `react`, `react-dom`, or `tailwindcss`.
- Before you write Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (rule of `AGENTS.md`).
- Use only the tokens and classes of `STYLE.md`. The default Tailwind classes for color, radius, shadow, and text size give no style.
- Do not use the `dark:` variant. Do not use an `outline` class for a state (section 13.5).
- Text on glass is `ink` (section 7.3). Touch targets are 44px or more (section 6.2).
- Icons come from `@phosphor-icons/react` only. In a Server Component, import from `@phosphor-icons/react/ssr`.
- Each layout must work at a width of 320px with no horizontal scroll (section 6.3).
- The destinations are Exams (`/exams`), Leaderboard (`/leaderboard`), and Profile (`/profile`), in this order.
- `src/app/globals.css` must stay equal to the CSS block of `STYLE.md` section 15.1.
- **Tests are minimal.** This is a decision of the owner (section 21 of the product spec). This plan has only unit tests of pure functions: three test files with ten tests. Vitest runs them in the `node` environment. Do not install React Testing Library, jsdom, or Playwright. Do not add other tests.
- A behavior that has no test has a check in the browser in the same task.
- Do not add `IDEAS.md` to a commit.

## Review Focus

1. A stored theme value that is not `light` or `dark` (for example `blue`): the app follows the device setting. Test in Task 4.
2. `localStorage` throws (private mode): the theme switch still changes the theme of the page and does not crash. Code rule in Task 4. It has no test.
3. A path below a destination (`/exams/42`) keeps that destination selected. A path that only starts with the same letters (`/examsfoo`) does not. Test in Task 3.
4. A ring value that is not a number, or is outside 0 to 1: the ring shows only its track, or a full circle. It does not write `NaN` into the SVG. Check in the browser in Task 2.
5. A screen of 320px: the tab bar with the long label "Leaderboard" fits with no horizontal scroll. Check in the browser in Task 3.

---

### Task 1: Test runner and style tokens

**Files:**
- Create: `vitest.config.mts`, `tests/style-sync.test.ts`
- Modify: `package.json` (script `"test": "vitest run"`, dev dependencies), `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`

**Interfaces:**
- Produces: the command `pnpm test`; all classes and utilities of `STYLE.md` section 15.1; the CSS variables `--font-inter`, `--font-sn-pro`, `--font-geist-mono` on `<html>`.

- [ ] **Step 1: Create the branch and install the test runner**

```bash
git switch -c feat/style-foundation
pnpm add -E -D vitest@5.1.2 vite-tsconfig-paths@6.1.1
```

Create `vitest.config.mts` with the plugin `tsconfigPaths()` and the environment `node`. Read `node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md` first. This plan does not use the React plugin, jsdom, or React Testing Library of that guide. Add the script `"test": "vitest run"`.

- [ ] **Step 2: Write the failing test `tests/style-sync.test.ts`**

```ts
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const guide = readFileSync("STYLE.md", "utf8");

function block(heading: string, lang: string): string {
  const match = guide.slice(guide.indexOf(heading)).match(new RegExp("```" + lang + "\\n([\\s\\S]*?)\\n```"));
  if (!match) throw new Error(`No ${lang} block after ${heading}`);
  return match[1] + "\n";
}

test("globals.css is equal to the CSS block of STYLE.md section 15.1", () => {
  expect(readFileSync("src/app/globals.css", "utf8")).toBe(block("### 15.1", "css"));
});
```

- [ ] **Step 3: Run the test and make sure that it fails**

Run: `pnpm test`
Expected: FAIL. The file still has the scaffold CSS.

- [ ] **Step 4: Apply sections 15.1 and 15.2**

- Replace `src/app/globals.css` with the CSS block of section 15.1, with no changes.
- Replace `src/app/layout.tsx` with the TSX block of section 15.2, with no changes.
- Replace `src/app/page.tsx` with a temporary page that uses only classes of the guide: one `<main className="p-4">` with an `<h1 className="text-large-title">Examinatooooor</h1>`. Task 3 removes this page.

- [ ] **Step 5: Run the checks**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: the test passes, the linter shows no errors, and the build completes with no warnings.

- [ ] **Step 6: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: apply style tokens, fonts, and theme script"
```

---

### Task 2: Ring component

**Files:**
- Create: `src/components/rings.tsx`
- Modify for the check, then restore: `src/app/page.tsx`

**Interfaces:**
- Consumes: the classes of Task 1.
- Produces: `Rings` and `Metric` from `@/components/rings`, with the props of the reference component in section 12.9 (`rings`, `passMark`, `dense`, `bead`, `animate`, `cutClassName`, `label`, `className`, `children`).

This task has no test file. The check in the browser of Step 2 replaces it.

- [ ] **Step 1: Create `src/components/rings.tsx`**

Copy the first TSX block of section 12.9, with no changes.

- [ ] **Step 2: Check the rings in the browser**

Add these three rings to the temporary page `src/app/page.tsx`. Each one has the class `size-40` and a `label`.

| Ring | Props | Expected |
| --- | --- | --- |
| A | `rings`: score 0.86, progress 0.8, time 0.7. `passMark={0.6}` and `bead` | Three arcs in mint, blue, and orange. The Score arc goes past the pass mark. Each arc has a bead |
| B | `rings`: score `Number.NaN`, progress 0.5 | The Score ring shows only its track. The Progress ring shows an arc |
| C | `rings`: score 1.4. `bead` | A full circle with no bead |

Run: `pnpm build && pnpm start`, then open `http://localhost:3000/`. Do not use `pnpm dev` for a check of the dark theme before Task 4: in development, React resets the `data-theme` attribute of `<html>` (guide `preventing-flash-before-hydration.md`, section "Re-applying attributes in development"). Task 4 adds the component that applies it again.

- Examine the three rings in the light theme and in the dark theme of the device.
- Run `curl -s http://localhost:3000/ | grep -c NaN`. Expected: `0`.
- If the page contains `NaN`, make a value `0` when it is not a finite number. Make the same change in section 12.9 of `STYLE.md`.
- Remove the three rings from `src/app/page.tsx`.

- [ ] **Step 3: Run the checks**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: the test of Task 1 passes, the linter shows no errors, and the build completes.

- [ ] **Step 4: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the ring component"
```

---

### Task 3: App shell with Exams, Leaderboard, and Profile

**Files:**
- Create: `src/lib/destinations.ts`, `src/components/app-nav.tsx`, `src/components/page-header.tsx`, `src/components/empty-state.tsx`, `src/app/(app)/layout.tsx`, `src/app/(app)/exams/page.tsx`, `src/app/(app)/leaderboard/page.tsx`, `src/app/(app)/profile/page.tsx`
- Modify: `package.json` (add `@phosphor-icons/react`), `next.config.ts` (redirect), `STYLE.md` (destinations)
- Delete: `src/app/page.tsx`
- Test: `src/lib/destinations.test.ts`

**Interfaces:**
- Consumes: the classes of Task 1.
- Produces:

```ts
// src/lib/destinations.ts
export type Destination = { href: "/exams" | "/leaderboard" | "/profile"; label: string };
export const DESTINATIONS: readonly Destination[]; // Exams, Leaderboard, Profile, in this order
export function isActive(pathname: string, href: string): boolean;

// src/components/app-nav.tsx ("use client")
export function TabBar(): React.JSX.Element;  // section 11.7, hidden in the wide mode
export function Sidebar(): React.JSX.Element; // section 11.8, hidden below the wide mode

// src/components/page-header.tsx
export function PageHeader(props: { title: string; eyebrow?: string; children?: React.ReactNode }): React.JSX.Element; // section 11.6

// src/components/empty-state.tsx
export function EmptyState(props: { icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }): React.JSX.Element; // section 13.10
```

- [ ] **Step 1: Install the icons**

Run: `pnpm add @phosphor-icons/react`

- [ ] **Step 2: Write the failing test `src/lib/destinations.test.ts`**

| Test name | Assertion |
| --- | --- |
| the destinations are Exams, Leaderboard, Profile | `DESTINATIONS.map((d) => d.label)` equals `["Exams", "Leaderboard", "Profile"]`, and the `href` values equal `["/exams", "/leaderboard", "/profile"]` |
| a destination is active on its path | `isActive("/exams", "/exams")` is `true` |
| a destination is active on a path below it | `isActive("/exams/42", "/exams")` and `isActive("/exams/", "/exams")` are `true` |
| a path that only starts with the same letters is not active | `isActive("/examsfoo", "/exams")` is `false` |
| a different destination is not active | `isActive("/profile", "/exams")` is `false` |

The components of the shell have no test file. The check in the browser of Step 6 replaces it.

- [ ] **Step 3: Run the test and make sure that it fails**

Run: `pnpm test`
Expected: FAIL. The module `@/lib/destinations` does not exist.

- [ ] **Step 4: Implement the shell**

- `destinations.ts`: the list and `isActive` (equal path, or the path starts with the `href` and a `/`).
- `app-nav.tsx`: follow the recipes of sections 11.7 and 11.8. The tab bar has three tabs and no round button, thus the bar is in the center (`justify-center`). Icons: the Phosphor icons exam, trophy, and user, with `weight="fill"` and `text-accent` for the selected item, and `weight="regular"` for the others. This file is a Client Component, thus it imports from `@phosphor-icons/react`. Use the export names that the installed version does not mark as deprecated (`Exam` or `ExamIcon`). Use `next/link`. The link of the selected destination has `aria-current="page"`.
- `(app)/layout.tsx`: the page container of section 6.4, one halo (section 7.5), `<Sidebar />`, and `<TabBar />`. The `<main>` of section 6.4 also gets `relative isolate`, and its first child is the halo: `<div class="halo absolute inset-x-0 top-0 -z-10 h-96">`. The inner `<div class="mx-auto max-w-6xl">` gets `pt-4 lg:pt-8`, thus the page title does not touch the top edge of a screen with no safe area.
- The three pages: a `PageHeader` with the title of the destination and no eyebrow, and an `EmptyState`. Do not show a date in the eyebrow: `new Date()` in a render breaks the build with Cache Components.
- Each `EmptyState` is in a card (`mt-6 rounded-card bg-surface p-4 lg:mt-10 lg:p-5`), thus its muted text is on a surface and not on the halo (section 7.5). These empty states have no button. Icons come from `@phosphor-icons/react/ssr`. Copy:

| Page | Title | Icon | Empty state title | Empty state text |
| --- | --- | --- | --- | --- |
| `/exams` | Exams | exam | No exams yet | Your exams show here. |
| `/leaderboard` | Leaderboard | trophy | No results yet | The ranking shows here after the first exam. |
| `/profile` | Profile | user | Your profile | Your settings show here. |

- `next.config.ts`: add `redirects()` with one entry from `/` to `/exams`, `permanent: false`. Read `node_modules/next/dist/docs/01-app/02-guides/redirecting.md` first. Keep `cacheComponents: true`, `partialPrefetching: true`, and the `turbopack.rules` block with no change. Delete `src/app/page.tsx`.
- `STYLE.md`: in sections 6.4, 11.6, 11.7, and 11.8, replace the example destinations Summary, Exams, Profile with Exams, Leaderboard, Profile. The example page title "Summary" becomes "Exams". Add this row to the decision log of section 17: `| 2026-11-27 | The destinations are Exams, Leaderboard, and Profile | Owner |`.
- `STYLE.md`, other changes of this task: in the recipe of section 6.4, add `pt-4 lg:pt-8` to the inner `<div>`. In section 13.10, replace "and one button" with "and an optional button", and add the rule "On a page with a halo, put the empty state in a card."


- [ ] **Step 5: Run the checks**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: all tests pass. The build lists `/exams`, `/leaderboard`, and `/profile` as static routes.

- [ ] **Step 6: Check the shell in the browser**

Run: `pnpm build && pnpm start`, then open `http://localhost:3000/`.
Expected:
- The address changes to `/exams`.
- The tab bar and the sidebar show the destinations Exams, Leaderboard, Profile, in this order.
- On `/leaderboard`, only the destination Leaderboard is selected, in the tab bar and in the sidebar.
- At a width of 320px: the tab bar shows the three labels in full, and the page has no horizontal scroll.
- At a width of 1280px: the sidebar shows, and the tab bar does not show.
- In the light theme and in the dark theme of the device: text is easy to read on the halo and on the glass.

- [ ] **Step 7: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the app shell with Exams, Leaderboard, and Profile"
```

---

### Task 4: Theme switch on the Profile page

**Files:**
- Create: `src/lib/theme.ts`, `src/components/theme-switch.tsx`, `src/components/theme-sync.tsx`
- Modify: `src/app/(app)/profile/page.tsx`, `src/app/layout.tsx`, `STYLE.md` (section 15.2)
- Test: `src/lib/theme.test.ts`

**Interfaces:**
- Consumes: the theme script of the root layout (it reads the `localStorage` key `theme` and sets `data-theme` on `<html>`).
- Produces:

```ts
// src/lib/theme.ts
export type Theme = "light" | "dark";
export type ThemeChoice = "system" | Theme;
export const THEME_KEY = "theme";
export function readChoice(stored: string | null): ThemeChoice;            // "light" and "dark" stay. All other values give "system"
export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): Theme;
export function readStoredChoice(): ThemeChoice;                           // readChoice of the stored value. It catches an error of localStorage and returns "system"
export function applyChoice(choice: ThemeChoice): void;                    // sets data-theme, stores or removes the key, sets the theme-color meta tags

// src/components/theme-sync.tsx ("use client")
export function ThemeSync(): null; // applies the stored choice in a layout effect. The root layout renders it

// src/components/theme-switch.tsx ("use client")
export function ThemeSwitch(): React.JSX.Element; // segmented control of section 11.11 with the name "Appearance" and the options System, Light, Dark
```

- [ ] **Step 1: Write the failing test `src/lib/theme.test.ts`**

The test covers the two pure functions. They need no browser.

| Test name | Assertion |
| --- | --- |
| a stored theme is kept | `readChoice("dark")` is `"dark"`, and `readChoice("light")` is `"light"` |
| an unknown or missing value follows the device | `readChoice("blue")` and `readChoice(null)` are `"system"` |
| system follows the device setting | `resolveTheme("system", true)` is `"dark"`, and `resolveTheme("system", false)` is `"light"` |
| a selected theme ignores the device setting | `resolveTheme("light", true)` is `"light"` |

`applyChoice` and the `ThemeSwitch` component have no test file. The check in the browser of Step 5 replaces it.

- [ ] **Step 2: Run the test and make sure that it fails**

Run: `pnpm test`
Expected: FAIL. The module `@/lib/theme` does not exist.

- [ ] **Step 3: Implement**

- `theme.ts`: `applyChoice` sets `data-theme` on `<html>`. It stores the choice for `light` and `dark`, and it removes the stored value for `system`.
- `theme.ts`: `applyChoice` sets the `content` of each `meta[name="theme-color"]` to `#000000` for dark and `#f2f2f7` for light. For `system`, each meta tag takes the color of its own `media` attribute.
- `theme.ts`: `applyChoice` must catch an error of `localStorage`. A browser in private mode can throw. The theme of the page must still change.
- `theme-sync.tsx`: `useLayoutEffect(() => applyChoice(readStoredChoice()), [])`, and it renders nothing. Read the section "Re-applying attributes in development" of `node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md` first. Reason: in development, React resets the `data-theme` attribute of `<html>` on each page. In production, the effect also sets the `theme-color` meta tags on each page.
- Root layout: render `<ThemeSync />` as the first child of `<body>`. Make the same change in the TSX block of `STYLE.md` section 15.2, in the same commit.
- `theme-switch.tsx`: read the stored choice with `useSyncExternalStore` (server snapshot: `"system"`). Do not call a state setter in an effect: the lint rule `react-hooks/set-state-in-effect` refuses it. Read `localStorage` only through `readStoredChoice`.
- Profile page: replace the empty state with one card (`rounded-card bg-surface p-4`) that contains the label "Appearance" and the `ThemeSwitch`.

- [ ] **Step 4: Run the checks**

Run: `pnpm test && pnpm lint && pnpm build`
Expected: all tests pass, the linter shows no errors, and the build completes.

- [ ] **Step 5: Check the switch in the browser**

Run: `pnpm dev`, then open `http://localhost:3000/profile`.
Expected:
- The control has the options System, Light, and Dark. The keyboard can select each option.
- Each option changes the theme immediately.
- After a page reload, the selected theme stays and the page does not flash.
- With the option System, the theme follows the setting of the device after a page reload.
- On `/exams` in `pnpm dev`, a stored dark theme stays after the page loads.

- [ ] **Step 6: Commit**

```bash
git add -A -- ':!IDEAS.md'
git commit -m "feat: add the theme switch"
```
