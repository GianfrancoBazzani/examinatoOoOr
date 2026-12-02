# Style guide

This file is the base for all frontend styles of the app. It defines the tokens, the components, and the rules.

| | |
| --- | --- |
| Product | A web app for students to do exams |
| Screens | Phone first. Then tablet and desktop |
| Stack | Next.js 16.4, React 19.3, Tailwind CSS 4.3, TypeScript |
| Version | 1.0 (2026-11-27) |

This file defines the look of the app. It does not define the pages, the routes, the data, or the behavior of the product. The names of pages, tabs, and exams in this file are examples.

## How to use this file

1. Read this file before you write or change UI code.
2. Use the tokens and the classes of this file. Do not write a color value, a radius value, or a shadow value in a component.
3. The default Tailwind classes for color, radius, shadow, and text size do not exist in this project. Classes such as `bg-blue-500`, `rounded-lg`, `shadow-md`, and `text-sm` give no style. Section 15 removes them.
4. If you need a token or a component that this file does not have, add it to this file first. Then add it to the code.
5. `src/app/globals.css` holds the token values. This file holds the rules. If you change one file, change the other file in the same commit.
6. If a recipe and a rule of this file disagree, the rule is correct. Correct the recipe in this file.

## Contents

1. [Design direction](#1-design-direction)
2. [Principles](#2-principles)
3. [Color](#3-color)
4. [Typography](#4-typography)
5. [Shape](#5-shape)
6. [Space and layout](#6-space-and-layout)
7. [Glass and halo](#7-glass-and-halo)
8. [Elevation and layers](#8-elevation-and-layers)
9. [Motion](#9-motion)
10. [Icons](#10-icons)
11. [Components](#11-components)
12. [Rings](#12-rings)
13. [Exam patterns](#13-exam-patterns)
14. [Accessibility](#14-accessibility)
15. [Implementation](#15-implementation)
16. [Do and do not](#16-do-and-do-not)
17. [Decision log](#17-decision-log)

---

## 1. Design direction

The look comes from iOS 26. It has three ideas:

- **Calm content.** Content is on solid surfaces: a gray or black canvas with cards.
- **Glass controls.** Controls that float above content are made of glass.
- **Rings.** Three rings show the three metrics of an exam: Score, Progress, and Time.

### What this style keeps from the reference screens

| Reference screen | What this style keeps |
| --- | --- |
| Settings (light) | Gray canvas. White cards with a large radius. Rows with an icon tile and an inset separator |
| Fitness summary (dark) | Black canvas. Dark cards. A small uppercase date above a large bold title. Large colored numbers next to a ring |
| Photos collections | Section titles with a chevron. A glass tab bar that floats. A separate round glass button |
| Control Center | Glass for controls. Circles and capsules. A solid color for the active state |
| Lock screen | Very large numerals. Panels with a very large radius |
| Home screen | Soft color light behind glass. The halo uses this idea |

### What this style does not copy

| Apple element | Why not | What this style uses |
| --- | --- | --- |
| SF Pro font | The license does not permit the font files in a web app | Inter for text. SN Pro for numerals |
| SF Symbols icons | The license does not permit the icons in a web app | Phosphor icons |
| Activity rings | The rings must be an original design | Rings with different colors, proportions, and details. Refer to section 12 |
| Light refraction of Liquid Glass | It only works in some browsers and it is slow | Blur, a color tint, and a light rim |

---

## 2. Principles

1. **Content first.** Text and data are on solid surfaces. Decoration does not compete with a question.
2. **Glass is for controls that float.** Do not put content on glass. Do not put glass on glass.
3. **Each color has one job.** Blue shows an action or the item that is selected or active. Mint, blue, and orange show the three metrics. Green, red, and yellow show a status. All other elements are neutral.
4. **Shapes are round.** Controls are capsules or circles. Containers have a large radius.
5. **Few text styles, large numbers.** Titles are bold and aligned to the left. The numbers of the metrics are the largest elements.
6. **Motion explains a change.** An element moves from the place where it starts. No motion is only decoration.
7. **An exam is calm.** During an exam the screen has less color, no glow, and no decoration.
8. **All students can use the app.** Contrast is WCAG AA. Touch targets are 44px. The app obeys the motion and contrast settings of the device.

---

## 3. Color

### 3.1 Rules

- Use the semantic classes: `bg-surface`, `text-ink-muted`, `text-accent`. The token name becomes the class name.
- The app has a light theme and a dark theme. The tokens change with the theme. Do not use the `dark:` variant.
- `<html>` has the attribute `data-theme="light"` or `data-theme="dark"`. The device setting selects the theme at the first visit. The student can change it.
- A part of a page can use the other theme. Put `data-theme="dark"` on its container.
- To make a color transparent, use a Tailwind opacity modifier with a token, for example `text-ink/60`.

### 3.2 Surfaces

| Token | Class | Light | Dark | Use |
| --- | --- | --- | --- | --- |
| `canvas` | `bg-canvas` | `#F2F2F7` | `#000000` | Background of the page |
| `surface` | `bg-surface` | `#FFFFFF` | `#1C1C1E` | Cards and grouped lists on the canvas. Sheets and dialogs |
| `surface-inset` | `bg-surface-inset` | `#F2F2F7` | `#2C2C2E` | Wells in a surface: answer options, fields, code |
| `scrim` | `bg-scrim` | black 30% | black 50% | Layer below a sheet or a dialog |

### 3.3 Text

| Token | Class | Light | Dark | Use |
| --- | --- | --- | --- | --- |
| `ink` | `text-ink` | `#000000` | `#FFFFFF` | Titles, body text, labels, icons |
| `ink-muted` | `text-ink-muted` | `#636366` | `#A1A1A8` | Secondary text, placeholders, meta data |
| `ink-faint` | `text-ink-faint` | `#AEAEB2` | `#636368` | Decoration only, for example the chevron at the end of a row. Not for text or icons that the student must read |

`text-ink/60` is the ink color with 60% opacity. Use it for an eyebrow. It stays easy to read on the halo, where `text-ink-muted` does not.

### 3.4 Lines and neutral fills

| Token | Class | Light | Dark | Use |
| --- | --- | --- | --- | --- |
| `separator` | `border-separator` | `rgb(60 60 67 / 0.16)` | `rgb(235 235 245 / 0.14)` | Lines between rows |
| `border` | `border-border` | `#85858A` | `#7D7D84` | Edge of a field, of a switch that is off, and of an empty cell. It has 3:1 contrast |
| `fill-subtle` | `bg-fill-subtle` | gray 8% | gray 16% | Hover of a row or a card |
| `fill` | `bg-fill` | gray 12% | gray 24% | Gray buttons, neutral chips, tracks, icon tiles |
| `fill-strong` | `bg-fill-strong` | gray 20% | gray 36% | Hover of a gray button. Switch that is off |

The gray of the fills is `rgb(120 120 128)`. The fills are transparent, thus they work on each surface.

### 3.5 Color families

The accent and each status are a family of four tokens. `X` is the name of the family.

| Token | Use |
| --- | --- |
| `X` | Text, icons, and outlines in this color, on a surface |
| `X-solid` | Background of a solid element, for example a primary button |
| `on-X` | Text and icons on `X-solid` |
| `X-soft` | Tint behind text in the color `X` or in `ink`, for example a chip |

**Accent.** Blue shows an action or the item that is selected or active: buttons, links, the selected tab, an answered question, an exam in progress, the focus ring.

| Token | Class | Light | Dark |
| --- | --- | --- | --- |
| `accent` | `text-accent` | `#0058EB` | `#4DA3FF` |
| `accent-solid` | `bg-accent-solid` | `#006DFF` | `#006DFF` |
| `on-accent` | `text-on-accent` | `#FFFFFF` | `#FFFFFF` |
| `accent-soft` | `bg-accent-soft` | `accent` 10% | `accent` 16% |

The blue is the iOS blue, a small quantity darker. The iOS blue `#007AFF` has a contrast of 4.0:1 with white text. The target is 4.5:1.

**Status.** Use a status color only for its meaning.

| Family | Meaning | `X` light | `X` dark | `X-solid` | `on-X` | `X-soft` light | `X-soft` dark |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `success` | Correct, passed, saved | `#00732B` | `#30D158` | `#1A7F37` | `#FFFFFF` | `success` 12% | `success` 16% |
| `danger` | Incorrect, failed, error, time is almost zero | `#C6140D` | `#FF6961` | `#D42A1F` | `#FFFFFF` | `danger` 10% | `danger` 16% |
| `warning` | Flagged, time is low | `#8F5F00` | `#FFD60A` | `#FFCC00` | `#000000` | `#FFCC00` 20% | `warning` 16% |

A status that is not in this table is neutral: `bg-fill text-ink`.

### 3.6 Metric colors

| Token | Class | Light | Dark | Metric |
| --- | --- | --- | --- | --- |
| `score` | `text-score` | `#007C89` | `#63E6E2` | Score: mint |
| `progress` | `text-progress` | `#006DFF` | `#0A84FF` | Progress: blue |
| `time` | `text-time` | `#E45E00` | `#FF9F0A` | Time: orange |
| `ring-track` | `stroke-ring-track` | gray 16% | gray 24% | Track of each ring |

Rules:

- Use a metric color for three elements only: the arc of a ring, the number of that metric, and the progress bar of an exam (`bg-progress`).
- A number in a metric color must be `text-title-3` or larger, with the `numeral` class. At that size the target is 3:1.
- A unit or a total after the number (`%`, `/30`, `min`) is small text. It uses `text-ink-muted`, not the metric color.
- Do not use a metric color for a button, a status, or decoration. The halo is the only exception.

Why Score is mint: students with red-green color blindness must be able to tell the rings apart. For them, mint stays different from the blue and the orange. A purple ring looks almost the same as the blue ring.

### 3.7 Pairs that are permitted

- `ink` goes on all surfaces, on fills, on soft tints, on glass, and on the halo.
- `ink-muted` goes on `canvas`, `surface`, and `surface-inset`. On a fill or on glass, use `ink`. On the halo, use `ink` or `ink/60`.
- `accent`, `success`, `danger`, and `warning` text goes on all surfaces. It does not go on the halo.
- Text in the color `X` on `X-soft` is permitted when the tint is on `canvas` or on `surface`. Do not put a soft tint on `surface-inset`.
- `on-X` goes only on `X-solid`.
- On glass, text is `ink`. Refer to section 7.3.

### 3.8 Contrast

A script calculated these values from the token values. Each value is the lowest contrast of the pair. For the halo, the script measured each point of the halo.

| Pair | Light | Dark | Target |
| --- | --- | --- | --- |
| `ink` on all surfaces | 18.8:1 | 13.9:1 | 4.5:1 |
| `ink-muted` on all surfaces | 5.3:1 | 5.4:1 | 4.5:1 |
| `ink/60` on all surfaces | 5.5:1 | 6.0:1 | 4.5:1 |
| `accent` on all surfaces | 5.2:1 | 5.3:1 | 4.5:1 |
| `success` on all surfaces | 5.3:1 | 6.8:1 | 4.5:1 |
| `danger` on all surfaces | 5.3:1 | 4.9:1 | 4.5:1 |
| `warning` on all surfaces | 4.9:1 | 9.8:1 | 4.5:1 |
| `accent` on `accent-soft` (on canvas or surface) | 4.5:1 | 4.9:1 | 4.5:1 |
| `success` on `success-soft` (on canvas or surface) | 4.5:1 | 6.2:1 | 4.5:1 |
| `danger` on `danger-soft` (on canvas or surface) | 4.5:1 | 4.7:1 | 4.5:1 |
| `warning` on `warning-soft` (on canvas or surface) | 4.5:1 | 8.0:1 | 4.5:1 |
| `ink` on a soft tint (on canvas or surface) | 15.8:1 | 11.4:1 | 4.5:1 |
| `ink` on `fill` and `fill-strong` (on all surfaces) | 15.0:1 | 9.2:1 | 4.5:1 |
| `on-accent` on `accent-solid` | 4.5:1 | 4.5:1 | 4.5:1 |
| `on-success` on `success-solid` | 5.0:1 | 5.0:1 | 4.5:1 |
| `on-danger` on `danger-solid` | 5.0:1 | 5.0:1 | 4.5:1 |
| `on-warning` on `warning-solid` | 13.8:1 | 13.8:1 | 4.5:1 |
| `canvas` on `ink` (selected segment) | 18.8:1 | 21.0:1 | 4.5:1 |
| `ink` on `glass` (darkest and lightest backdrop) | 10.5:1 | 5.3:1 | 4.5:1 |
| `ink` on the halo | 14.0:1 | 12.3:1 | 4.5:1 |
| `ink/60` on the halo | 5.0:1 | 5.5:1 | 4.5:1 |
| `score`, `progress`, `time` on canvas and surface | 3.1:1 | 4.6:1 | 3:1 |
| `border` on all surfaces | 3.2:1 | 3.4:1 | 3:1 |
| `accent`, `success`, `danger` as an outline on canvas and surface | 5.2:1 | 6.0:1 | 3:1 |
| `accent-solid` on canvas and surface | 4.0:1 | 3.7:1 | 3:1 |

---

## 4. Typography

### 4.1 Fonts

| Role | Font | Class | Use |
| --- | --- | --- | --- |
| Text | Inter (variable, with optical size) | `font-sans` (default) | All text |
| Numerals | SN Pro (variable) | `numeral` | Numbers of metrics, timers, scores, grades |
| Code | Geist Mono (variable) | `font-mono` | Code in a question |

`next/font` loads the three fonts. Refer to section 15.2.

The `numeral` class sets the SN Pro font, digits with the same width, and the bold weight. Use it for a number that is a result or a measurement. Do not use it for sentences.

### 4.2 Text styles

Each class sets the size, the line height, the letter spacing, and the weight.

| Class | Size | Line height | Weight | Use |
| --- | --- | --- | --- | --- |
| `text-display` | 56px | 1.1 | 700 | Page title on desktop. Very large numerals |
| `text-large-title` | 34px | 1.2 | 700 | Page title on phone |
| `text-title-1` | 28px | 1.2 | 700 | Title of a hero card. Large numerals |
| `text-title-2` | 22px | 1.27 | 700 | Section title. Title of a sheet |
| `text-title-3` | 20px | 1.3 | 600 | Question text. Title of a small card |
| `text-headline` | 17px | 1.3 | 600 | Title of a row. Label of a button |
| `text-body` | 17px | 1.47 | 400 | Body text. Text of an answer. Text in a field |
| `text-callout` | 16px | 1.375 | 400 | Links in a section title. Items of the sidebar |
| `text-subhead` | 15px | 1.34 | 400 | Labels above a value. Labels of a field |
| `text-footnote` | 13px | 1.38 | 400 | Meta data. Help text. Chips |
| `text-caption` | 12px | 1.34 | 400 | Small labels |
| `text-micro` | 11px | 1.2 | 400 | Labels of the tab bar only |

Sizes are in `rem`, thus they follow the font size setting of the browser.

### 4.3 Rules

- To change a weight, add `font-medium` (500) or `font-semibold` (600). Do not use other weights.
- Do not change the weight of text when its state changes. The text can wrap in a different way and the layout moves.
- Page title: `text-large-title lg:text-display`.
- Eyebrow (the small line above a title): `text-footnote font-semibold uppercase tracking-wide text-ink/60`.
- Unit after a numeral: put the unit in a `<span>` with a smaller text class and `text-ink-muted`. Example: `<dd class="numeral text-title-1 text-score">86<span class="text-subhead text-ink-muted">%</span></dd>`.
- Body text has a maximum line length of 65 characters: `max-w-[65ch]`.
- A title in a row uses `truncate`. Its container needs `min-w-0`. Question text and answer text are never cut.
- A button, a chip, and a tab have one line of text.
- `text-micro` is the smallest size.

---

## 5. Shape

| Token | Class | Value | Use |
| --- | --- | --- | --- |
| `radius-badge` | `rounded-badge` | 6px | Checkboxes. Small square badges |
| `radius-tile` | `rounded-tile` | 10px | Icon tiles. Thumbnails |
| `radius-field` | `rounded-field` | 14px | Fields. Code blocks |
| `radius-block` | `rounded-block` | 18px | Answer options. Banners. Rows of a menu. Blocks in a card |
| `radius-card` | `rounded-card` | 24px | Cards. Grouped lists. Media. Menus |
| `radius-panel` | `rounded-panel` | 32px | Hero cards. Sheets. Dialogs. The sidebar |
| – | `rounded-full` | capsule | Buttons, chips, the tab bar, switches, all circles |

Rules:

- A button, a tab, a chip, and a switch are capsules or circles.
- An element uses the radius of its type from the table. An element in a container always has a smaller radius than the container.
- Do not use a radius value that is not in the table.

---

## 6. Space and layout

### 6.1 Spacing

The grid is 4px. One Tailwind spacing unit is 4px: `p-4` is 16px.

| Use | Phone | Desktop |
| --- | --- | --- |
| Page gutter | 16px (`px-4`) | 32px (`lg:px-8`) |
| Padding of a card | 16px (`p-4`) | 20px (`lg:p-5`) |
| Padding of a hero card and of a question card | 20px (`p-5`) | 32px (`lg:p-8`) |
| Gap between cards | 16px (`gap-4`) | 20px (`lg:gap-5`) |
| Gap between a section title and its content | 8px | 12px |
| Gap between sections | 24px (`mt-6`) | 40px (`lg:mt-10`) |
| Gap between answer options | 10px (`gap-2.5`) | 10px |

### 6.2 Sizes of controls

| Element | Size |
| --- | --- |
| Minimum touch target | 44 × 44px (`size-11`) |
| Small button and segment of a segmented control | Height 36px (`h-9`). They are the only exceptions to the minimum |
| Main button | Height 48px (`h-12`) |
| Row with one line | Minimum height 52px (`min-h-13`) |
| Row with two lines | Minimum height 64px (`min-h-16`) |
| Answer option | Minimum height 56px (`min-h-14`) |
| Field | Height 48px (`h-12`) |

Heights are in `rem`, thus a control becomes larger with the font size of the browser.

### 6.3 Layout modes

Write the phone layout first. Then add `md:` and `lg:` classes.

| Mode | Width | Prefix | Navigation | Columns | Page gutter |
| --- | --- | --- | --- | --- | --- |
| Compact | Below 768px | none | Tab bar at the bottom | 1 | 16px |
| Medium | 768px to 1023px | `md:` | Tab bar at the bottom | 2 | 24px (`md:px-6`) |
| Wide | 1024px and more | `lg:` | Sidebar at the left | Grid of 12 | 32px |

- Content in the wide mode has a maximum width of 72rem (`max-w-6xl`) and is in the center.
- All layouts must work at a width of 320px with no horizontal scroll.
- The layout of a page changes with the screen: use `md:` and `lg:` for the shell, the grid, and the gutters.
- The layout in a component changes with its container: use a container query. Put `@container` on the component and use variants such as `@xl:` on its children. Section 13.2 has an example.

### 6.4 App shell

Compact and medium:

```
+------------------------------+
| FRIDAY, NOV 27          (GB) |  eyebrow, glass icon button
| Exams                        |  page title
|                              |
| Last exam >                  |  section title
| +--------------------------+ |
| | Score          . - - .   | |  hero card:
| | 86%          /  rings  \ | |  numbers at the left,
| | Progress     \         / | |  ring set at the right
| | 24/30          ' - - '   | |
| +--------------------------+ |
| Next exams >        Show all |
| +--------------------------+ |
| | [#] Biology - Unit 3  (o)| |  grouped list
| | [#] Calculus          (o)| |
| +--------------------------+ |
|                              |
| ( *Exams  Leaderboard  Profile ) (Q) |  glass tab bar, round glass button
+------------------------------+
```

Wide:

```
+------------------+-----------------------------------------------------+
| .--------------. | FRIDAY, NOV 27                  ( Search ) (Start)  |
| | (o) Name     | | Exams                                               |
| |              | | +-----------------------------+ +-----------------+ |
| | *Exams       | | | Last exam           . - .   | | Next exam       | |
| |  Leaderboard | | | 86%  24/30  42:10  ( 86% )  | | Calculus        | |
| |  Profile     | | +-----------------------------+ +-----------------+ |
| |              | | All exams >                               Show all  |
| |              | | +-------------+ +-------------+ +-------------+     |
| |              | | | (o) Biology | | (o) Calculus| | (o) History |     |
| '--------------' | +-------------+ +-------------+ +-------------+     |
+------------------+-----------------------------------------------------+
  glass sidebar       content: grid of 12 columns, maximum width 72rem
```

Page container of the app shell:

```html
<main class="px-4 pb-32 pt-safe md:px-6 lg:ml-[17.5rem] lg:px-8 lg:pb-10">
  <div class="mx-auto max-w-6xl pt-4 lg:pt-8"><!-- page --></div>
</main>
```

- The tab bar and the sidebar show the same destinations, in the same order. The product defines them. Use 2 to 5 destinations.
- The page scrolls below the tab bar. The bottom padding of 128px (`pb-32`) keeps the end of the page above the bar.

### 6.5 Focus mode shell

The focus mode is the layout of an exam. It has no tab bar and no sidebar.

```
+------------------------------+
| (x)   Biology - Unit 3   (o 17:50) |  close button, title button, timer capsule
|          7 of 30 v           |
| =======-------------------   |  progress bar
| +--------------------------+ |
| | QUESTION 7               | |  question card
| | Which organelle makes    | |
| | most of the ATP?         | |
| | (A) The nucleus          | |  answer options
| | (B) The mitochondrion    | |
| | (C) The Golgi apparatus  | |
| +--------------------------+ |
|                              |
| ( (<) (flag) [ Next question ] ) |  glass action bar
+------------------------------+
```

- The top bar stays at the top of the screen. The action bar stays at the bottom. The question scrolls between them.
- The content is one column in the center, with a maximum width of 45rem (`max-w-180`) in all modes.
- Wide: the question navigator is a card at the right of the question, with a width of 20rem.

Section 13.3 has the recipe.

### 6.6 Safe areas and screen height

- The viewport uses `viewport-fit=cover`. Refer to section 15.2.
- `pt-safe`, `pb-safe`, and `px-safe` add the safe area of the device as a padding. Put each class on an element that has no other padding on the same side.
- `<body>` has `px-safe`. A bar with `fixed` or `sticky` has its own container with `px-safe` and `pb-safe`.
- For a full height, use `min-h-dvh`. Do not use `h-screen`.
- The app works in portrait and in landscape. In landscape on a phone, the bars stay and the content scrolls.

---

## 7. Glass and halo

### 7.1 Where glass goes

Use glass for an element that floats above content:

- The tab bar and the sidebar
- Icon buttons in a page header
- The close button, the timer capsule, and the action bar of the focus mode
- A search field that floats
- Toasts
- Menus

Do not use glass for:

- Cards, rows, and all other content
- The question and the answers
- A full screen background

### 7.2 The glass class

The `glass` class makes the material: a blur of 24px, a color tint, a light rim, and a soft shadow. There is one glass material. Do not make variants of it in a component.

### 7.3 Rules

- A phone screen shows a maximum of three glass elements that stay on the screen. A toast and a menu are temporary, thus they do not count.
- Do not put glass on glass. A button in a glass bar uses `bg-fill` or `bg-accent-solid`.
- Glass is not a container for content. A tile with a number or a ring is a card (`bg-surface`).
- Glass has its own shadow. Do not add a shadow class or a ring class to a glass element.
- Do not animate the blur.
- Text on glass is `ink`. Do not use `ink-muted`, `accent`, or a status color for text on glass. The placeholder of a glass search field is `ink` (`placeholder:text-ink`).
- An icon on glass is `ink`. Two icons can have a color: the icon of the selected item (`text-accent`) and the status icon of a toast. The text next to them gives the same information. The dial of the timer also keeps its color.
- A glass element is a capsule, a circle, or a panel with `rounded-panel` or `rounded-card`.
- Do not put a sheet, a dialog, or a menu in a glass element in the DOM. Glass changes the position of `fixed` elements in it. Put them at the top level of the document.

### 7.4 Fallbacks

The `glass` class contains the fallbacks. Glass becomes a solid surface in these conditions:

- The browser does not support `backdrop-filter`.
- The device asks for less transparency, in a browser that supports this setting.
- The device asks for more contrast. In this condition glass also gets a border.

### 7.5 Halo

The halo is soft light in the three metric colors. It gives glass something to show.

```html
<div class="relative isolate">
  <div class="halo absolute inset-x-0 top-0 -z-10 h-96"></div>
  <!-- page header and content -->
</div>
```

- The container needs `relative isolate` and the halo needs `-z-10`. Then the halo is behind the content and above the canvas.
- Use a maximum of one halo for each screen. Put it at the top, behind the page header and the hero.
- Text on the halo is `ink`, or `ink/60` for an eyebrow. Do not put body text, muted text, or links on the halo.
- Do not use the halo in the focus mode.

---

## 8. Elevation and layers

Cards have no shadow and no border. The different colors of the canvas and the surface make the layers.

| Class | Use |
| --- | --- |
| `shadow-float` | Solid elements that float, for example the timer capsule in its warning state. The `glass` class contains this shadow |
| `shadow-overlay` | Sheets and dialogs |

Layers:

| Layer | `z-index` class | Elements |
| --- | --- | --- |
| Halo | `-z-10` | The halo, in a container with `isolate` |
| Content | none | Page content |
| Sticky | `z-10` | Sticky headers in content |
| Bars | `z-20` | Tab bar, sidebar, bars of the focus mode |
| Scrim | `z-30` | Scrim |
| Overlay | `z-40` | Sheets, dialogs, menus |
| Toast | `z-50` | Toasts |

---

## 9. Motion

### 9.1 Tokens

| Token | Class | Curve | Use |
| --- | --- | --- | --- |
| `ease-smooth` | `ease-smooth` | Spring with no bounce | Elements that enter. Movement. Rings |
| `ease-spring` | `ease-spring` | Spring with a small bounce (5%) | Press feedback. The thumb of a switch |
| `ease-exit` | `ease-exit` | Fast acceleration | Elements that go out |

| Duration | Class | Use |
| --- | --- | --- |
| 150ms | `duration-150` | Change of color or opacity |
| 200ms | `duration-200` | Press feedback. The thumb of a switch |
| 500ms | `duration-500` | A ring that moves to a new value |

| Animation class | Motion |
| --- | --- |
| `animate-enter` | Opacity from 0 to 1 and a movement of 8px up, in 350ms |
| `animate-exit` | Opacity to 0, in 200ms. Then the code removes the element |
| `animate-sheet-in` | Movement up from the bottom edge, in 500ms |
| `animate-ring-draw` | The arc of a ring draws from zero to its value, in 1200ms |
| `animate-ring-pulse` | Opacity changes between 100% and 45%. It repeats |
| `animate-spin` | One turn each second. It repeats. Only for the spinner of a busy button |

### 9.2 Patterns

| Pattern | Motion |
| --- | --- |
| Press | The element becomes 3% smaller. Use the `pressable` class |
| Hover (pointer devices only) | A neutral surface gets a weak tint. Use the `hoverable` class |
| Enter | A new element uses `animate-enter` |
| Exit | An element that goes out uses `animate-exit`. Exit is faster than enter |
| Sheet | It uses `animate-sheet-in`. A dialog uses `animate-enter` |
| Change of page | Use the React `<ViewTransition>` component. Forward moves to the left. Back moves to the right |
| Shared element | When a card opens a page about the same exam, the ring set moves from the card to the hero of that page |
| Ring | The arc draws clockwise from zero to its value. Each inner ring starts 120ms later |
| Loading | The `skeleton` class moves a weak light across the placeholder |

For the change of page, read `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`.

### 9.3 Rules

- Animate `opacity`, `scale`, `translate`, `rotate`, and color. Do not animate the size, the position properties (`top`, `left`), the blur, or the shadow of an element. The ring and the skeleton animate other properties. Section 15 contains their CSS.
- No motion repeats, with three exceptions: the skeleton, the spinner of a busy button, and the timer in its critical state.
- If the device asks for less motion, all animations and transitions stop. This includes the change of page. Section 15 contains this rule. Each screen must be correct without motion.
- In the focus mode, only press feedback, the change of question, and the timer have motion.

---

## 10. Icons

- Icon set: [Phosphor](https://phosphoricons.com). Package: `@phosphor-icons/react`. It is installed (section 15.4). A Server Component, and a component with no `"use client"` that a Server Component can render, imports icons from `@phosphor-icons/react/ssr`.
- Do not mix icon sets. Do not use emoji as icons.

| Weight | Use |
| --- | --- |
| `regular` | Default |
| `fill` | The selected item of the tab bar or the sidebar. Icons in a chip. The flag of a flagged question |
| `bold` | Icons of 16px and smaller: chevrons, the close cross. The check mark, the cross, and the minus in a status badge |

| Size | Use |
| --- | --- |
| 16px | In a chip. Chevrons |
| 20px | In a button. In a row of the sidebar. In an icon tile |
| 24px | Default. In the tab bar |
| 28px | In a large round glass button |

- An icon takes the color of its text: `currentColor`.
- Set `aria-hidden` on each icon that is only decoration. The package does not set it by default.
- An icon that is the only content of a button needs a name: give the button an `aria-label`.
- An icon that gives information with no text next to it needs a text alternative: add a `<span class="sr-only">` with the text.
- **Icon tile:** a square with an icon in it, at the start of a row. Classes: `grid size-8 flex-none place-items-center rounded-tile bg-fill` for a row with one line, and `size-10` for a row with two lines. All tiles are neutral.

---

## 11. Components

Each recipe passed a test render in the two themes. Start from the recipe.

### 11.1 Button

Base: `pressable inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full`

| Variant | Add to the base | Use |
| --- | --- | --- |
| Primary | `bg-accent-solid text-on-accent hover:brightness-90` | The main action. One for each view |
| Tinted | `bg-accent-soft text-accent hover:brightness-95` | A second action |
| Gray | `bg-fill text-ink hover:bg-fill-strong` | A neutral action |
| Plain | `text-accent hover:bg-fill-subtle` | An action with low importance |
| Plain danger | `text-danger hover:bg-fill-subtle` | An action that ends something but deletes no data, for example "Sign out" |
| Destructive | `bg-danger-solid text-on-danger hover:brightness-90` | An action that deletes data |
| Glass | `glass text-ink` | An action that floats above content |

| Size | Add to the base | Use |
| --- | --- | --- |
| Large | `h-12 px-6 text-headline` | Main actions. Full width on phone (`w-full`) |
| Medium | `h-11 px-5 text-callout font-semibold` | Actions in a header or a card |
| Small | `h-9 px-4 text-subhead font-semibold` | Actions in a row or a banner. Keep a gap of 8px or more between two small buttons |

States:

- Hover makes a solid button darker, not lighter. A lighter blue does not have enough contrast with the white label.
- Focus: the global focus ring. Refer to section 14.
- Disabled: `disabled:pointer-events-none disabled:opacity-40`.
- Busy: keep the label. Put a spinner before the label: the `circle-notch` icon with `animate-spin`. Set `aria-busy="true"`. The button does nothing while it is busy.
- The Tinted button goes on `canvas` or `surface` only.

**Icon button:** `pressable grid size-11 place-items-center rounded-full`. Add `glass` when it floats, or `bg-fill` when it is on a surface. It needs an `aria-label`.

### 11.2 Chip

A chip shows a status. It is not a button.

Base: `inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-3 text-footnote font-semibold`

| Status | Add to the base | Icon (`fill` weight) |
| --- | --- | --- |
| Not started | `bg-fill text-ink` | none |
| In progress | `bg-accent-soft text-accent` | none |
| Passed | `bg-success-soft text-success` | check circle |
| Failed | `bg-danger-soft text-danger` | x circle |
| Flagged | `bg-warning-soft text-warning` | flag |

- Passed, Failed, and Flagged always have an icon and a word. Color is not the only signal.
- A status that is not in the table uses the neutral chip (`bg-fill text-ink`), with an icon if it helps.
- A chip with a soft tint goes on `canvas` or `surface` only.

### 11.3 Card

- Card: `rounded-card bg-surface p-4 lg:p-5`
- Hero card: `rounded-panel bg-surface p-5 lg:p-8`
- A card that the student can press: the card is one `<a>` or one `<button>` with `pressable hoverable`.
- A card has no shadow and no border.
- Do not put a card in a card. In a card, use `bg-surface-inset` with `rounded-block`.

### 11.4 Grouped list

A grouped list is one card that contains rows.

```html
<ul role="list" class="overflow-hidden rounded-card bg-surface">
  <li>
    <a href="#" class="pressable hoverable flex min-h-13 items-center gap-3 px-4 -outline-offset-2">
      <span class="grid size-8 flex-none place-items-center rounded-tile bg-fill"><!-- icon: 20px --></span>
      <span class="flex min-w-0 flex-1 items-center justify-between gap-3 border-b border-separator py-3.5">
        <span class="truncate">Reminders</span>
        <span class="flex flex-none items-center gap-1 text-ink-muted">On <!-- icon: caret right, 13px, text-ink-faint --></span>
      </span>
    </a>
  </li>
  <li>
    <a href="#" class="pressable hoverable flex min-h-13 items-center gap-3 px-4 -outline-offset-2">
      <span class="grid size-8 flex-none place-items-center rounded-tile bg-fill"><!-- icon: 20px --></span>
      <span class="flex min-w-0 flex-1 items-center justify-between gap-3 py-3.5">
        <span class="truncate">Appearance</span>
        <span class="flex flex-none items-center gap-1 text-ink-muted">System <!-- icon: caret right, 13px, text-ink-faint --></span>
      </span>
    </a>
  </li>
</ul>
```

- A row that the student can press is one `<a>` or one `<button>` that fills the `<li>`. Do not put a click handler on the `<li>`.
- `-outline-offset-2` puts the focus ring in the row, thus the card does not cut it.
- The separator starts at the label, not at the icon. Put `border-b border-separator` on the text container. The last row has no separator.
- The text container needs `min-w-0`, or `truncate` does not work.
- `role="list"` keeps the list semantics for screen readers.
- A row with two lines: title in `truncate text-headline`, second line in `truncate text-footnote text-ink-muted`, and `min-h-16`.

### 11.5 Section title

```html
<div class="flex items-center justify-between gap-3">
  <h2 class="min-w-0 text-title-2">
    <a href="#" class="inline-flex min-h-11 items-center gap-1">Next exams <!-- icon: caret right, bold, 16px, text-ink-muted --></a>
  </h2>
  <a href="#" class="inline-flex min-h-11 flex-none items-center text-callout font-semibold text-accent">Show all</a>
</div>
```

- A title with a chevron is a link. A title that is not a link has no chevron and no `<a>`.
- The link at the right is optional.

### 11.6 Page header

```html
<header class="flex items-end justify-between gap-3">
  <div class="min-w-0">
    <p class="text-footnote font-semibold uppercase tracking-wide text-ink/60">Friday, Nov 27</p>
    <h1 class="break-words text-large-title lg:text-display">Exams</h1>
  </div>
  <button aria-label="Profile" class="glass pressable grid size-11 flex-none place-items-center rounded-full text-headline">GB</button>
</header>
```

The page header scrolls with the page. The `<h1>` has `break-words`, thus a long word in a title (for example the title of an exam) does not make the page wider.

### 11.7 Tab bar (compact and medium)

```html
<div class="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-safe pb-safe lg:hidden">
  <div class="mx-auto flex max-w-md items-center justify-between gap-2 px-5 pb-6">
    <nav aria-label="Main" class="glass pointer-events-auto flex min-w-0 gap-1 rounded-full p-1">
      <a href="#" aria-current="page" class="flex h-14 w-20 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full bg-fill">
        <!-- icon: fill weight, 24px, text-accent --><span class="max-w-full truncate text-micro font-semibold">Exams</span>
      </a>
      <a href="#" class="flex h-14 w-20 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full">
        <!-- icon: regular weight, 24px --><span class="max-w-full truncate text-micro font-semibold">Leaderboard</span>
      </a>
      <a href="#" class="flex h-14 w-20 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full">
        <!-- icon: regular weight, 24px --><span class="max-w-full truncate text-micro font-semibold">Profile</span>
      </a>
    </nav>
    <button aria-label="Search" class="glass pressable pointer-events-auto grid size-16 flex-none place-items-center rounded-full"><!-- icon: 28px --></button>
  </div>
</div>
```

- **2 or 3 tabs:** each tab is 80px wide (`w-20`). The bar has the width of its tabs. The round button is permitted. On a narrow screen the tabs become narrower.
- **4 or 5 tabs:** the bar fills the width. Replace `w-20` with `flex-1` on each tab and add `flex-1` to the `<nav>`. Do not use the round button.
- The selected tab has a `bg-fill` capsule and an icon in the `fill` weight and in `text-accent`. All labels are `ink`.
- The round button at the right is for one global action, for example search. It is optional. With no round button, put the bar in the center: replace `justify-between` with `justify-center`.
- A label is one short word.
- The tab bar does not show in the wide mode. The sidebar replaces it.

### 11.8 Sidebar (wide)

```html
<aside class="glass fixed inset-y-3 left-3 z-20 hidden w-64 flex-col rounded-panel p-3 lg:flex">
  <div class="flex items-center gap-2.5 px-3 py-3 text-title-3">Name of the app</div>
  <nav aria-label="Main" class="mt-3 grid gap-1">
    <a href="#" aria-current="page" class="flex h-11 items-center gap-3 rounded-full bg-fill px-4 text-callout font-semibold"><!-- icon: fill weight, 20px, text-accent -->Exams</a>
    <a href="#" class="hoverable flex h-11 items-center gap-3 rounded-full px-4 text-callout font-semibold"><!-- icon: regular weight, 20px -->Leaderboard</a>
  </nav>
  <!-- optional footer at the bottom: mt-auto -->
</aside>
```

- The selected item has a `bg-fill` capsule and an icon in the `fill` weight and in `text-accent`. All labels are `ink`.
- The content has a left margin of 17.5rem in the wide mode. Refer to section 6.4.

### 11.9 Field

```html
<div class="grid gap-1.5">
  <label for="code" class="text-subhead font-medium">Access code</label>
  <input id="code" aria-describedby="code-help" placeholder="Enter the code of your exam"
    class="h-12 rounded-field border border-border bg-surface-inset px-4 text-body placeholder:text-ink-muted focus-visible:border-accent">
  <p id="code-help" class="text-footnote text-ink-muted">Your teacher gives you this code.</p>
</div>
```

- Each field has a label that the student can see. The help text is not in the `<label>`. Connect it with `aria-describedby`.
- Text in a field is `text-body` (17px). iOS zooms the page if the text of a field is smaller than 16px.
- Error: set `aria-invalid="true"` and replace `border-border` with `border-danger`. Show the message below the field in `text-footnote text-danger`, with an icon. Connect it with `aria-describedby`.
- An answer with many lines uses a `<textarea>` with the same classes, `min-h-32 py-3` in the place of `h-12`.
- Search field: use `rounded-full` and an icon at the start. If it floats, add `glass`, remove the border and the background, and use `placeholder:text-ink`.

### 11.10 Switch

```html
<label class="group flex min-h-13 items-center justify-between gap-4">
  <span>Show the timer</span>
  <input type="checkbox" role="switch" class="peer sr-only" checked>
  <span class="flex h-8 w-13 flex-none items-center rounded-full bg-fill-strong p-0.5 inset-ring-1 inset-ring-border transition-colors duration-150 group-has-[:checked]:bg-accent-solid group-has-[:checked]:inset-ring-transparent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
    <span class="size-7 rounded-full bg-white shadow-float transition-[translate] duration-200 ease-spring group-has-[:checked]:translate-x-5"></span>
  </span>
</label>
```

- The full row is the `<label>`, thus the full row is the touch target and the text is the name of the switch.
- The switch is blue when it is on. It is not green, because green means correct.
- The switch that is off has an edge in `border`, thus the student can see its shape.
- Disabled (for example while the change is saved): set `aria-disabled="true"` on the input, not `disabled`. A browser can move the focus of a `disabled` input to `<body>`, and a keyboard or screen reader user loses the place. The handler changes nothing while `aria-disabled` is set. The track adds `group-has-[[aria-disabled=true]]:opacity-40`, the value of a disabled button (section 11.1).
- Help text goes below the row, not in the `<label>`. Connect it with `aria-describedby` (section 11.9).

### 11.11 Segmented control

```html
<div role="radiogroup" aria-label="Show" class="grid grid-cols-3 rounded-full bg-fill p-1 text-subhead font-semibold">
  <label class="focus-ring-within grid h-9 place-items-center rounded-full has-[:checked]:bg-ink has-[:checked]:text-canvas">
    <input type="radio" name="show" class="sr-only" checked>All
  </label>
  <label class="focus-ring-within grid h-9 place-items-center rounded-full has-[:checked]:bg-ink has-[:checked]:text-canvas">
    <input type="radio" name="show" class="sr-only">Passed
  </label>
  <label class="focus-ring-within grid h-9 place-items-center rounded-full has-[:checked]:bg-ink has-[:checked]:text-canvas">
    <input type="radio" name="show" class="sr-only">Failed
  </label>
</div>
```

- Use it for 2 to 4 views of the same content.
- It is a group of radio buttons, thus the arrow keys work with no script.
- The selected segment has the ink color and the text has the canvas color.

### 11.12 Sheet and dialog

```html
<div class="fixed inset-0 z-30 bg-scrim"></div>
<section role="dialog" aria-modal="true" aria-labelledby="sheet-title"
  class="fixed inset-x-2 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-40 flex max-h-[calc(100dvh-4rem)] animate-sheet-in flex-col rounded-panel bg-surface shadow-overlay md:inset-0 md:m-auto md:h-fit md:max-h-[85dvh] md:w-full md:max-w-md md:animate-enter">
  <div class="flex-none px-5 pb-3 pt-3 md:pt-5">
    <div class="mx-auto h-1.5 w-9 rounded-full bg-fill-strong md:hidden"></div>
    <div class="mt-3 flex items-center justify-between gap-3 md:mt-0">
      <h2 id="sheet-title" class="min-w-0 text-title-2">Questions</h2>
      <button aria-label="Close" class="pressable grid size-11 flex-none place-items-center rounded-full bg-fill"><!-- icon: x, bold, 16px --></button>
    </div>
  </div>
  <div class="min-h-0 flex-auto overflow-y-auto overscroll-contain px-5 pb-5"><!-- content --></div>
</section>
```

- Compact: a sheet at the bottom, with a gap of 8px to the edges of the screen.
- Medium and wide: a dialog in the center, with a maximum width of 28rem.
- The title and the close button stay in view. The content below them scrolls.
- The content area uses `flex-auto`. Do not use `flex-1` there: in Safari 18 and earlier, the content then gets no height when the height of the panel is `fit-content`.
- A sheet and a dialog use `bg-surface`. In them, use `bg-surface-inset` for a group of content, not a second card.
- A dialog that asks for a decision has its buttons at the bottom. The main action is at the right on desktop and at the top on phone.
- Use the `<dialog>` element with `showModal()`, or a library with the same behavior: the focus stays in the dialog, the Escape key closes it, a press on the scrim closes it, and the focus returns to the element that opened it.
- Put a sheet and a dialog at the top level of the document.

### 11.13 Menu

```html
<div role="menu" class="glass w-56 rounded-card p-1.5">
  <button role="menuitem" class="hoverable flex h-11 w-full items-center gap-3 rounded-block px-3 text-callout">Review answers</button>
  <button role="menuitem" class="hoverable flex h-11 w-full items-center gap-3 rounded-block px-3 text-callout">Start again</button>
</div>
```

- A menu opens next to the button that opens it.
- Each item is one short label in `ink`, with an optional icon at the start.
- The code must move the focus with the arrow keys and close the menu with the Escape key.

### 11.14 Toast

```html
<div class="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-safe">
  <div role="status" class="glass pointer-events-auto mt-3 flex min-h-12 animate-enter items-center gap-2 rounded-full py-2 pl-3 pr-5 text-subhead font-semibold">
    <!-- icon: check circle, fill, 24px, text-success -->Your answers are saved
  </div>
</div>
```

- A toast confirms an action. It is not for an error.
- Position: top center, below the safe area. The container in the recipe does this.
- Content: one icon and one short sentence.
- Show one toast at a time. It goes away after 4 seconds.
- Do not show a toast in the focus mode.

### 11.15 Banner

```html
<div role="alert" class="flex items-start gap-3 rounded-block bg-danger-soft p-4">
  <!-- icon: warning circle, fill, 24px, text-danger -->
  <div class="min-w-0 flex-1">
    <p class="text-headline">Your last answer is not saved</p>
    <p class="text-subhead">Check your connection. The app tries again.</p>
  </div>
  <button class="pressable inline-flex h-9 flex-none items-center whitespace-nowrap rounded-full bg-fill px-4 text-subhead font-semibold">Try again</button>
</div>
```

- A banner tells the student about a problem that needs attention, for example no connection or an answer that is not saved.
- It is in the page, above the content that it is about. It stays until the problem is solved.
- Text is `ink`. Only the icon has the status color.
- Variants: `bg-danger-soft` with a `text-danger` icon, `bg-warning-soft` with a `text-warning` icon, and `bg-fill` for information.
- A banner goes on `canvas` or `surface` only.

### 11.16 Skeleton

```html
<div aria-busy="true">
  <span class="sr-only">Loading</span>
  <span aria-hidden="true" class="skeleton block h-4 w-40 rounded-full"></span>
  <span aria-hidden="true" class="skeleton mt-2 block h-3 w-28 rounded-full"></span>
</div>
```

- Use the `skeleton` class on an empty element with the shape of the content. The element needs `block`.
- A ring that loads shows only its tracks.

### 11.17 Avatar

`grid size-11 flex-none place-items-center rounded-full bg-fill text-headline` with the initials of the student, or an image with `rounded-full object-cover`. An avatar that floats in a page header uses `glass` in the place of `bg-fill`.

---

## 12. Rings

The rings show the metrics of one exam. The idea comes from the Activity rings of the iPhone. The design is different.

| | Activity rings | Rings of this app |
| --- | --- | --- |
| Colors | Red, green, cyan | Mint, blue, orange |
| Track | The color of the ring, darker | Neutral gray |
| Arc | Gradient | One solid color. A glow in the dark theme |
| Head of the arc | An arrow icon | A small bead that looks like a hole |
| Proportion | Thick rings that almost touch | Thin rings with space between them |
| More than 100% | The arc makes a second turn | The arc stops at 100% |
| Target | none | A pass mark on the Score ring |
| Center | Empty | It can show the score |

### 12.1 Metrics

The order is always the same, from the outer ring to the inner ring.

| Position | Metric | Color | Value of the ring |
| --- | --- | --- | --- |
| Outer | Score | `score` | Points of the student ÷ maximum points |
| Middle | Progress | `progress` | Answered questions ÷ all questions |
| Inner | Time | `time` | Time used ÷ time limit |

- If an exam has no time limit, show two rings: Score and Progress.
- If an exam has no score yet, the Score ring shows only its track.

### 12.2 Parts

- **Track:** a full circle in `ring-track`. It is always visible.
- **Arc:** it starts at 12 o'clock and goes clockwise. Its ends are round. The round ends are a part of the arc: the arc stops exactly at its value.
- **Bead:** a dot in the head of the arc, in the color of the background. It looks like a hole.
- **Pass mark:** a thin line across the Score ring at the pass level. It has the ink color and an edge in the color of the background, thus the student can see it on the arc and on the track. If the arc touches the line, the student passed.
- **Glow:** in the dark theme, each arc has a soft glow in its color. The light theme has no glow.
- **Center readout:** the score as a numeral in `ink`.

### 12.3 Two components

- **Ring set:** two or three rings with the same center. It shows all metrics of an exam.
- **Dial:** one ring. It shows one metric, for example the time that is left.

### 12.4 Geometry

The ring is an SVG with a `viewBox` of `0 0 100 100`. All values are in these units, thus the ring scales to each size.

| Type | Use | Stroke width | Gap | Radius of each ring |
| --- | --- | --- | --- | --- |
| Ring set | 64px and larger | 7.5 | 3.5 | 46.25, 35.25, 24.25 |
| Ring set, dense | Smaller than 64px | 10 | 3 | 45, 32, 19 |
| Dial | 40px and larger | 11 | – | 44.5 |
| Dial, dense | Smaller than 40px | 14 | – | 43 |

- Bead: its diameter is 34% of the stroke width.
- Pass mark: a line with a width of 1.4 and an edge of 1 on each side. It goes across the stroke of the first ring and 1.2 past each edge.
- The bead and the edge of the pass mark have the color of the background. The default is `stroke-surface`. On a different background, set `cutClassName`.

### 12.5 Sizes

| Place | Component | Size | Dense | Bead and pass mark | Center readout |
| --- | --- | --- | --- | --- | --- |
| Timer capsule | Dial (Time) | 24px (`size-6`) | yes | no | no |
| Mark in the sidebar | Ring set | 32px (`size-8`) | yes | no | no |
| Row of a list | Ring set | 44px (`size-11`) | yes | no | no |
| Tile with one metric | Dial | 64px (`size-16`) | no | no | Two characters, `numeral text-subhead` |
| Card | Ring set | 72px (`size-18`) | no | no | no |
| Summary hero | Ring set | 120px to 224px (`size-30`, `size-40`, `size-56`) | no | yes | no. The numbers are next to the rings |
| Results hero | Ring set | 208px to 224px (`size-52`, `size-56`) | no | yes | `numeral text-title-1` |

- Show the bead and the pass mark only at 120px and larger.
- Show a center readout in a ring set only at 160px and larger. Use `numeral text-title-2` below 200px. The hole in the center is 41% of the size.

### 12.6 Values and states

| State | Look |
| --- | --- |
| Value 0 | Only the track |
| Value from 0 to 1 | Track and arc |
| Value 1 | A full circle. No bead |
| Value more than 1 | The same as value 1. The arc does not make a second turn |
| No data | Only the track. The number shows a dash: `–` |
| Loading | Only the tracks |

- A very small value shows a dot. The dot is the minimum size of an arc.
- **The Time ring fills.** After an exam, the ring shows the time that the student used.
- **The timer dial drains.** During an exam, the dial in the timer capsule shows the time that is left. It becomes shorter.

### 12.7 Motion

- When a ring appears on the page, each arc draws from zero to its value in 1200ms with `ease-smooth`. Each inner ring starts 120ms later. The bead moves with the head of the arc.
- When a value changes, the arc and the bead move to the new value in 500ms with `ease-smooth`.
- Set `animate={false}` for a ring that must not draw, for example the timer dial.
- In the focus mode, set `--ring-glow` to `none` on the shell: `class="[--ring-glow:none]"`. Rings have no glow during an exam.

### 12.8 Accessibility

- The ring is one image with a text alternative: `role="img"` and `aria-label="Score 86%, pass mark 60%, progress 24 of 30, time 42 of 60 minutes"`. The label gives each value that the ring shows.
- Show each value as text near the ring. The ring is never the only place that shows a value.
- Do not use color as the only signal. The order of the rings and the order of the labels are always Score, Progress, Time.

### 12.9 Reference component

Put this file at `src/components/rings.tsx`. It is a Server Component and it has no client JavaScript.

```tsx
import { useId, type ReactNode } from "react";

export type Metric = "score" | "progress" | "time";

const TONE: Record<Metric, string> = {
  score: "text-score",
  progress: "text-progress",
  time: "text-time",
};

type RingsProps = {
  /** One to three rings, from the outer ring to the inner ring. Each value is a fraction from 0 to 1. */
  rings: { metric: Metric; value: number }[];
  /** Pass mark of the first ring, as a fraction from 0 to 1. Use it at 120px and larger. */
  passMark?: number;
  /** Set to true below 64px for a ring set, and below 40px for a dial. */
  dense?: boolean;
  /** Set to true at 120px and larger. */
  bead?: boolean;
  /** Set to false to show the rings with no draw animation. */
  animate?: boolean;
  /** Stroke class in the color of the background. The bead and the edge of the pass mark use it. */
  cutClassName?: string;
  /** Text alternative, for example "Score 86%, pass mark 60%, progress 24 of 30, time 42 of 60 minutes". */
  label: string;
  /** Size classes, for example "size-40". */
  className?: string;
  /** Center readout. */
  children?: ReactNode;
};

export function Rings({
  rings,
  passMark,
  dense = false,
  bead = false,
  animate = true,
  cutClassName = "stroke-surface",
  label,
  className = "",
  children,
}: RingsProps) {
  const glowId = `ring-glow-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const single = rings.length === 1;
  const width = single ? (dense ? 14 : 11) : dense ? 10 : 7.5;
  const gap = dense ? 3 : 3.5;
  const motion = `${animate ? "animate-ring-draw " : ""}transition-[stroke-dashoffset] duration-500 ease-smooth`;

  const arcs = rings.map(({ metric, value }, index) => {
    const radius = 50 - width / 2 - index * (width + gap);
    const amount = Math.min(1, Math.max(0, value));
    const full = amount >= 1;
    // Length of one round end of the stroke. The full circle has a length of 100.
    const cap = (width / 2 / (2 * Math.PI * radius)) * 100;
    // The round ends are a part of the arc: the arc starts at 12 o'clock and stops at the value.
    const length = full ? 100 : Math.max(0.01, amount * 100 - 2 * cap);
    const start = full ? -90 : -90 + cap * 3.6;
    return { metric, radius, amount, full, length, start, delay: `${index * 120}ms` };
  });
  const visible = arcs.filter((arc) => arc.amount > 0);

  const drawArc = (arc: (typeof arcs)[number]) => (
    <circle
      key={arc.metric}
      cx="50"
      cy="50"
      r={arc.radius}
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      pathLength={100}
      strokeDasharray="100 100"
      strokeDashoffset={100 - arc.length}
      transform={`rotate(${arc.start} 50 50)`}
      className={`${TONE[arc.metric]} ${motion}`}
      style={{ animationDelay: arc.delay }}
    />
  );

  // The pass mark goes across the first ring and 1.2 units past each edge.
  const outer = arcs[0]?.radius ?? 0;
  const markFrom = 50 - outer - width / 2 - 1.2;
  const markTo = 50 - outer + width / 2 + 1.2;

  return (
    <div role="img" aria-label={label} className={`relative ${className}`}>
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="absolute inset-0 size-full overflow-visible"
      >
        <defs>
          <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2" />
          </filter>
        </defs>

        {/* Tracks */}
        {arcs.map((arc) => (
          <circle
            key={arc.metric}
            cx="50"
            cy="50"
            r={arc.radius}
            fill="none"
            strokeWidth={width}
            className="stroke-ring-track"
          />
        ))}

        {/* Glow: a copy of the arcs with a blur. Only the dark theme shows it. */}
        <g filter={`url(#${glowId})`} className="ring-glow opacity-70">
          {visible.map(drawArc)}
        </g>

        {/* Arcs */}
        {visible.map(drawArc)}

        {/* Beads: a dash with almost no length and round ends. It is a dot in the head of the arc. */}
        {bead &&
          visible
            .filter((arc) => !arc.full)
            .map((arc) => (
              <circle
                key={arc.metric}
                cx="50"
                cy="50"
                r={arc.radius}
                fill="none"
                strokeWidth={width * 0.34}
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="0.01 100"
                strokeDashoffset={100 - arc.length}
                transform={`rotate(${arc.start} 50 50)`}
                className={`${cutClassName} ${motion}`}
                style={{ animationDelay: arc.delay }}
              />
            ))}

        {/* Pass mark: a line in the ink color with an edge in the color of the background */}
        {passMark !== undefined && (
          <g transform={`rotate(${passMark * 360} 50 50)`}>
            <line x1="50" x2="50" y1={markFrom} y2={markTo} strokeWidth="3.4" className={cutClassName} />
            <line x1="50" x2="50" y1={markFrom} y2={markTo} strokeWidth="1.4" className="stroke-ink" />
          </g>
        )}
      </svg>
      {children ? (
        <div className="absolute inset-0 grid place-items-center">{children}</div>
      ) : null}
    </div>
  );
}
```

Examples:

```tsx
const rings = [
  { metric: "score", value: 0.86 },
  { metric: "progress", value: 0.8 },
  { metric: "time", value: 0.7 },
] as const;
const label = "Score 86%, pass mark 60%, progress 24 of 30, time 42 of 60 minutes";

{/* Summary hero: the numbers are next to the rings. The size follows the container. */}
<Rings rings={[...rings]} passMark={0.6} bead label={label} className="size-30 flex-none @[18rem]:size-40 @xl:size-56" />

{/* Results hero: center readout */}
<Rings rings={[...rings]} passMark={0.6} bead label={label} className="mx-auto size-52">
  <p className="numeral text-title-1">86<span className="text-footnote">%</span></p>
</Rings>

{/* Row of a list */}
<Rings rings={[...rings]} dense label={label} className="size-11 flex-none" />

{/* Timer dial: it shows the time that is left. The text of the timer is next to it. */}
<Rings rings={[{ metric: "time", value: 0.7 }]} dense animate={false} label="70% of the time is left" className="size-6" />
```

---

## 13. Exam patterns

### 13.1 Exam row and exam card

An exam in a list shows: a title, a status, meta data, and a ring set.

- Row (compact): icon tile of a row with two lines (`grid size-10 flex-none place-items-center rounded-tile bg-fill`, icon 20px, section 10), title (`truncate text-headline`), one line with the status and the meta data (`truncate text-footnote text-ink-muted`), ring set of 44px at the end.
- In a row, the status is the first word of the second line: `<span class="font-semibold text-success">Passed</span> · 30 questions · 60 min`. Use `text-accent` for In progress, `text-success` for Passed, and `text-danger` for Failed. Not started and Time ended have no color.
- Card (medium and wide): ring set of 72px at the start, then the title, the meta data, and a chip.
- Meta data has this format: `30 questions · 60 min`. An exam with no time limit shows only the number of questions.
- An exam that is not started shows only the tracks of the rings.

| State of the exam | Chip | Rings |
| --- | --- | --- |
| Not started | Not started | Only tracks |
| In progress | In progress | Progress and Time have values. Score shows only its track |
| Passed | Passed | All values |
| Failed | Failed | All values |
| Time ended | Time ended (neutral chip) | Progress has its value. Time is full. Score shows only its track |

The product can have more states, for example an exam that waits for a score. Such a state uses the neutral chip.

### 13.2 Summary hero

The hero card of the summary page. It uses the layout of the Fitness card: numbers at the left and the ring set at the right.

```html
<section class="@container rounded-panel bg-surface p-5 lg:p-8">
  <div class="flex items-center justify-between gap-4">
    <dl class="grid min-w-0 gap-2.5 @xl:flex @xl:gap-10">
      <div>
        <dt class="text-subhead text-ink-muted">Score</dt>
        <dd class="numeral text-title-1 text-score @xl:text-large-title">86<span class="text-subhead text-ink-muted">%</span></dd>
      </div>
      <div>
        <dt class="text-subhead text-ink-muted">Progress</dt>
        <dd class="numeral text-title-1 text-progress @xl:text-large-title">24<span class="text-subhead text-ink-muted">/30</span></dd>
      </div>
      <div>
        <dt class="text-subhead text-ink-muted">Time</dt>
        <dd class="numeral text-title-1 text-time @xl:text-large-title">42:10</dd>
      </div>
    </dl>
    <!-- <Rings className="size-30 flex-none @[18rem]:size-40 @xl:size-56" bead passMark={0.6} ... /> -->
  </div>
</section>
```

The card adapts to its own width with container queries:

| Width of the content of the card | Numbers | Ring set |
| --- | --- | --- |
| Below 288px | In a column, `text-title-1` | 120px |
| 288px to 575px | In a column, `text-title-1` | 160px |
| 576px and more | In a row, `text-large-title` | 224px |

### 13.3 Focus mode

During an exam, the screen helps the student to think.

- No tab bar, no sidebar, no halo, no toast.
- Rings have no glow.
- The glass elements are the close button, the timer capsule, and the action bar.
- Color shows only the selected answer, the progress, the timer, and a flag.
- The app does not show a message after each answer that it saves. If an answer is not saved, or the connection is lost, a banner shows above the question card. Refer to section 11.15.
- The result of an answer does not show during an exam, unless the product decides that it must.

**Shell:**

```html
<div class="flex min-h-dvh flex-col bg-canvas [--ring-glow:none]">
  <div class="sticky top-0 z-20 bg-canvas pt-safe">
    <div class="mx-auto w-full max-w-180 px-4 py-3 md:px-6">
      <header class="grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-3">
        <button aria-label="Close the exam" class="glass pressable grid size-11 place-items-center justify-self-start rounded-full"><!-- icon: x, bold, 20px --></button>
        <button aria-haspopup="dialog" aria-label="Question 7 of 30. Show all questions" class="pressable hoverable min-h-11 min-w-0 rounded-full px-3 text-center">
          <span class="block truncate text-headline">Biology · Unit 3</span>
          <span class="block text-footnote text-ink-muted">7 of 30 <!-- icon: caret down, bold, 12px --></span>
        </button>
        <div class="justify-self-end"><!-- timer capsule, section 13.7 --></div>
      </header>
      <div role="progressbar" aria-label="Answered questions" aria-valuemin="0" aria-valuemax="30" aria-valuenow="7" class="mt-3 h-1 overflow-hidden rounded-full bg-fill">
        <div class="h-full w-[23%] rounded-full bg-progress"></div>
      </div>
    </div>
  </div>

  <main class="mx-auto w-full max-w-180 flex-1 px-4 pt-2 md:px-6">
    <!-- banner (only for a problem), question card, help text -->
  </main>

  <div class="pointer-events-none sticky bottom-0 z-20 px-safe pb-safe">
    <div class="mx-auto w-full max-w-120 px-5 pb-6 pt-4">
      <div class="glass pointer-events-auto flex items-center gap-2 rounded-full p-1.5">
        <button aria-label="Previous question" class="pressable grid size-12 flex-none place-items-center rounded-full bg-fill"><!-- icon: arrow left, bold, 20px --></button>
        <button aria-label="Flag this question" aria-pressed="false" class="pressable grid size-12 flex-none place-items-center rounded-full bg-fill"><!-- icon: flag, 20px --></button>
        <button class="pressable h-12 min-w-0 flex-1 truncate rounded-full bg-accent-solid px-4 text-headline text-on-accent">Next question</button>
      </div>
    </div>
  </div>
</div>
```

- **Top bar.** It is solid (`bg-canvas`) and it stays at the top. The question scrolls below it.
- **Title button.** The title in the center is a button. It opens the question navigator in a sheet. The caret shows that it opens. In the wide mode the navigator is always visible: the title is then plain text with no caret.
- **Close button.** It asks for a confirmation in a dialog before it closes an exam that is in progress.
- **No time limit.** The timer capsule does not show. Keep its empty container, thus the title stays in the center.
- **Progress bar.** It shows the Progress metric: answered questions ÷ all questions. It does not show the position in the exam. The count in the title button shows the position.
- **Action bar.** It stays at the bottom of the screen, above the question. At the end of the page it is below the last answer, thus it never hides content. In the wide mode it has the width of the question column.
- **Flag button.** When the question is flagged, the button is `bg-warning-solid text-on-warning`, its icon has the `fill` weight, and `aria-pressed` is `true`.
- **Last question.** The main button has the label "Submit exam" and stays Primary. A dialog asks for a confirmation. The dialog shows the number of questions with no answer and the number of flagged questions.
- **Wide.** The question navigator is a card at the right of the question column. Use a grid for `<main>`: `grid max-w-[67rem] grid-cols-[minmax(0,45rem)_20rem] gap-6`.

### 13.4 Question card

```html
<article class="rounded-card bg-surface p-5 lg:p-8">
  <p class="text-caption font-semibold uppercase tracking-wide text-ink/60">Question 7</p>
  <div role="heading" aria-level="1" id="question-7" class="mt-2 text-title-3"><p>Which organelle makes most of the ATP in a eukaryotic cell?</p></div>
  <p class="mt-4 text-footnote text-ink-muted">Choose one answer.</p>
  <div role="radiogroup" aria-labelledby="question-7" class="mt-2 grid gap-2.5"><!-- answer options --></div>
</article>
```

- The question text is Markdown with block elements, thus it is a `<div role="heading">`, not an `<h1>` or an `<h2>`. The runner uses `aria-level="1"`. The review card uses `aria-level="2"`.
- The question text is `text-title-3`. A question of more than 140 characters uses `text-body` with a maximum width of 65 characters.
- A line above the options tells the student how many answers are permitted: "Choose one answer." or "Choose all correct answers."
- The group of options has the question as its name: `aria-labelledby`. Use `role="radiogroup"` for one answer and `role="group"` for more than one answer.
- An image in a question has `rounded-block` and a text alternative.
- Code in a question uses `font-mono text-footnote` in an `overflow-x-auto rounded-field bg-surface-inset p-4` block. A long line scrolls in the block.
- A table in a question scrolls in its own `overflow-x-auto` container.
- An action of the card, for example a button that copies the question, is an icon button at the top right, in the line of the eyebrow: `pressable hoverable grid size-11 place-items-center rounded-full text-ink-muted`. After the action, the icon changes to a check mark for 2 seconds. Use a maximum of one such button.
- An answer that the student writes uses the field of section 11.9.

### 13.5 Answer option

```html
<label class="pressable hoverable focus-ring-within flex min-h-14 items-center gap-3 rounded-block bg-surface-inset px-4 py-3.5 has-[:checked]:bg-accent-soft has-[:checked]:inset-ring-2 has-[:checked]:inset-ring-accent">
  <input type="radio" name="question-7" class="peer sr-only">
  <span class="grid size-7 flex-none place-items-center rounded-full border-[1.5px] border-ink-muted text-footnote font-semibold text-ink-muted peer-checked:border-transparent peer-checked:bg-accent-solid peer-checked:text-on-accent">A</span>
  <span class="min-w-0 flex-1 break-words">The nucleus</span>
</label>
<label class="pressable hoverable focus-ring-within mt-2.5 flex min-h-14 items-center gap-3 rounded-block bg-surface-inset px-4 py-3.5 has-[:checked]:bg-accent-soft has-[:checked]:inset-ring-2 has-[:checked]:inset-ring-accent">
  <input type="radio" name="question-7" class="peer sr-only" checked>
  <span class="grid size-7 flex-none place-items-center rounded-full border-[1.5px] border-ink-muted text-footnote font-semibold text-ink-muted peer-checked:border-transparent peer-checked:bg-accent-solid peer-checked:text-on-accent">B</span>
  <span class="min-w-0 flex-1 break-words">The mitochondrion</span>
</label>
```

- The option is a `<label>` with a real radio button or checkbox in it. The input is hidden with `sr-only`. The full option is the touch target.
- The state comes from the input: `has-[:checked]:` on the option and `peer-checked:` on the badge.
- **Do not use an `outline` class for a state.** The outline is for the keyboard focus only. Draw the edge of a state with `inset-ring-2`.
- `focus-ring-within` shows the focus ring on the option when the hidden input has the keyboard focus.
- An answer can have many lines. The option becomes higher. The text is never cut.
- One answer is permitted: the badge is a circle (`rounded-full`) and the input is a radio button.
- More than one answer is permitted: the badge is a square (`rounded-badge`) and the input is a checkbox.
- Locked (the student cannot change the answer): keep the look of the state, remove `pressable hoverable`, and set `disabled` on the input.
- Not available (the student cannot select the option): add `opacity-40` and set `disabled` on the input.

Review states. The options are not inputs. Each option shows its result with words and an icon at the end.

```html
<ul role="list" class="mt-2 grid grid-cols-1 gap-2.5">
  <li class="flex min-h-14 items-center gap-3 rounded-block bg-success-soft px-4 py-3.5 inset-ring-2 inset-ring-success">
    <span class="grid size-7 flex-none place-items-center rounded-full bg-success-solid text-footnote font-semibold text-on-success">B</span>
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
      <div class="min-w-0 flex-[1_1_10rem] break-words">The mitochondrion</div>
      <span class="ml-auto flex flex-none items-center gap-1 text-footnote font-semibold text-success"><!-- icon: check circle, fill, 20px -->Your answer</span>
    </div>
  </li>
  <li class="flex min-h-14 items-center gap-3 rounded-block bg-danger-soft px-4 py-3.5 inset-ring-2 inset-ring-danger">
    <span class="grid size-7 flex-none place-items-center rounded-full bg-danger-solid text-footnote font-semibold text-on-danger">D</span>
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
      <div class="min-w-0 flex-[1_1_10rem] break-words">The ribosome</div>
      <span class="ml-auto flex flex-none items-center gap-1 text-footnote font-semibold text-danger"><!-- icon: x circle, fill, 20px -->Your answer</span>
    </div>
  </li>
  <li class="flex min-h-14 items-center gap-3 rounded-block bg-surface-inset px-4 py-3.5 inset-ring-2 inset-ring-success">
    <span class="grid size-7 flex-none place-items-center rounded-full border-[1.5px] border-ink-muted text-footnote font-semibold text-ink-muted">B</span>
    <div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
      <div class="min-w-0 flex-[1_1_10rem] break-words">The mitochondrion</div>
      <span class="ml-auto flex flex-none items-center gap-1 text-footnote font-semibold text-success"><!-- icon: check circle, regular, 20px -->Correct answer</span>
    </div>
  </li>
</ul>
```

On a narrow screen the words at the end go below the text, at the end of the option.

| Review state | Option | Badge | End of the option |
| --- | --- | --- | --- |
| The student selected it and it is correct | `bg-success-soft inset-ring-2 inset-ring-success` | `bg-success-solid text-on-success` | Check circle (`fill`) and "Your answer", in `text-success` |
| The student selected it and it is incorrect | `bg-danger-soft inset-ring-2 inset-ring-danger` | `bg-danger-solid text-on-danger` | X circle (`fill`) and "Your answer", in `text-danger` |
| It is correct and the student did not select it | `bg-surface-inset inset-ring-2 inset-ring-success` | Default | Check circle (`regular`) and "Correct answer", in `text-success` |
| All other options | `bg-surface-inset` | Default | Nothing |

Each icon at the end has a text alternative: "Correct" or "Incorrect", in a `<span class="sr-only">`.

### 13.6 Question navigator

A grid of round cells. Each cell is a button with the number of a question. On phone it is in a sheet. In the wide mode it is a card next to the question.

```html
<div class="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2.5 text-subhead font-semibold">
  <button aria-label="Question 1, answered" class="pressable grid aspect-square place-items-center rounded-full bg-accent-solid text-on-accent">1</button>
  <button aria-label="Question 2, answered, flagged" class="pressable relative grid aspect-square place-items-center rounded-full bg-accent-solid text-on-accent">2<span class="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-surface bg-warning"></span></button>
  <button aria-label="Question 3, not answered" aria-current="step" class="pressable grid aspect-square place-items-center rounded-full inset-ring-2 inset-ring-border ring-2 ring-ink ring-offset-2 ring-offset-surface">3</button>
  <button aria-label="Question 4, not answered" class="pressable grid aspect-square place-items-center rounded-full inset-ring-2 inset-ring-border">4</button>
  <button aria-label="Question 5, correct" class="pressable grid aspect-square place-items-center rounded-full bg-success-solid text-on-success">5</button>
  <button aria-label="Question 6, incorrect" class="pressable grid aspect-square place-items-center rounded-full bg-danger-soft text-danger inset-ring-2 inset-ring-danger">6</button>
</div>
```

| State | Classes of the state |
| --- | --- |
| Not answered | `inset-ring-2 inset-ring-border`. The cell is empty |
| Answered | `bg-accent-solid text-on-accent`. The cell is solid |
| Current question | Add `ring-2 ring-ink ring-offset-2 ring-offset-surface` and `aria-current="step"` |
| Flagged | Add a dot at the top right: `absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-surface bg-warning`. The cell needs `relative` |
| Review: correct | `bg-success-solid text-on-success` |
| Review: incorrect | `bg-danger-soft text-danger inset-ring-2 inset-ring-danger` |
| Review: not answered | `inset-ring-2 inset-ring-border` |

- A solid cell and an empty cell have different shapes. Color is not the only signal.
- Each cell is 44px or larger at each width of the screen.
- Each cell has an `aria-label` with its states.
- The edge of a state is a ring (`ring-*`, `inset-ring-*`), not an outline. The outline is for the keyboard focus.
- An exam with many questions makes a long grid. The sheet or the card scrolls.
- Below the grid, show a summary line: `24 of 30 answered · 2 flagged`.

### 13.7 Timer capsule

```html
<button aria-pressed="true" aria-label="Hide the time" class="glass pressable flex h-11 items-center gap-2 rounded-full pl-2.5 pr-3.5">
  <!-- <Rings dense animate={false} rings={[{ metric: "time", value: 0.7 }]} label="70% of the time is left" className="size-6" /> -->
  <span role="timer" class="numeral min-w-[4.5ch] text-center text-callout">17:50</span>
</button>
<p role="status" class="sr-only"><!-- one message at each limit, for example "5 minutes left" --></p>
```

| State | When | Look |
| --- | --- | --- |
| Normal | More than 10% of the time is left | `glass`. Timer dial of 24px in `time`. Numerals in `ink` |
| Warning | 10% of the time or less is left | Replace `glass` with `bg-warning-solid text-on-warning shadow-float`. A timer icon (`fill`, 20px) replaces the dial |
| Critical | 60 seconds or less are left | Replace `glass` with `bg-danger-solid text-on-danger shadow-float`. The icon uses `animate-ring-pulse` |

- The two limits are defaults. The product can change them. If the two limits are the same moment, the critical state shows.
- The capsule is a button. It hides or shows the time. If the time is hidden, the capsule shows only the dial. When the warning state starts, the time shows again.
- The time uses `numeral` and a minimum width, thus the capsule does not change its width each second. Use `min-w-[4.5ch]` for `mm:ss` and `min-w-[7ch]` for `h:mm:ss`.
- Format: `mm:ss` below one hour, and `h:mm:ss` for one hour and more.
- The text of the time has `role="timer"`. A screen reader does not read it each second.
- A separate element with `role="status"` and `sr-only` gets one message when a state starts: "5 minutes left", "1 minute left", "Time is up".
- The change of state is not only a change of color: the capsule becomes solid and an icon replaces the dial.
- When the time is zero, a dialog tells the student. The product defines the next step.

### 13.8 Results

The results page shows, from top to bottom:

1. The page header. The eyebrow is the name of the exam.
2. A hero card (`rounded-panel`) with a ring set of 208px, the score in the center, and the pass mark.
3. A Passed or Failed chip below the rings.
4. The numbers in one row: `grid grid-cols-3 divide-x divide-separator text-center`. Each number uses `numeral text-title-2` in its metric color. Each unit uses `text-footnote text-ink-muted`. An exam with no time limit has two numbers: use `grid-cols-2`.
5. The review list: one row for each question, with a status badge at the start and the status as a word at the end.

Status badge of a review row: `grid size-7 flex-none place-items-center rounded-full`, with these classes and icons:

| Result | Classes | Icon | Word at the end of the row |
| --- | --- | --- | --- |
| Correct | `bg-success-solid text-on-success` | check, `bold` | "Correct" in `text-success` |
| Incorrect | `bg-danger-solid text-on-danger` | x, `bold` | "Incorrect" in `text-danger` |
| Not answered | `bg-fill text-ink` | minus, `bold` | "Not answered" in `text-ink-muted` |

The word at the end of a review row uses `text-footnote font-semibold`, smaller than the value at the end of a row of section 11.4, thus a row has space for "Question N" and the word at a width of 320px. "Question N" is never cut. With no space next to the title (a narrow screen, large text), the word and the caret go below the title, at the end of the row.

A question that the student flagged shows a flag icon (`fill`, 16px, `text-warning`) after its title.

The second line of a review row is the excerpt of the prompt: `block truncate text-footnote text-ink-muted`, and `-my-1 py-1`. An inline formula of the excerpt can go above or below the line of text, for example a fraction. `truncate` cuts at the edge of the padding, thus the padding keeps the formula complete. The negative margin keeps the height of the row.

The results page can use the halo. Do not use confetti or sound.

### 13.9 Review of a question

After an exam, the student can open a question from the review list. The page shows the question card of section 13.4 with these changes:

- The answer options use the review states of section 13.5. The student cannot press them.
- A chip shows the result: Correct (`bg-success-soft text-success`, check circle), Incorrect (`bg-danger-soft text-danger`, x circle), or Not answered (`bg-fill text-ink`). The chip is in the line of the eyebrow, immediately before the copy button of section 13.4. The eyebrow is at the start of the line; the chip and the button are at the end.
- An explanation, if the exam has one, is below the options: a `rounded-block bg-surface-inset p-4` block with the title "Explanation" in `text-footnote font-semibold text-ink-muted` and the text in `text-body`.
- The review uses the app shell, not the focus mode.
- The page has a page header "Review" with the title of the exam as its eyebrow. The question is a heading of level 2 (section 13.4).

### 13.10 Empty state

Center it in the available space: one icon of 28px in `text-ink-muted`, a title in `text-title-3`, one sentence in `text-ink-muted`, and an optional button.

On a page with a halo, put the empty state in a card.

### 13.11 Auth page

The pages for the sign-in, the sign-up, and a forgotten password. They have no tab bar and no sidebar.

```html
<main class="flex flex-1 flex-col pt-safe pb-safe">
  <div class="flex flex-1 items-center justify-center px-4 py-10 md:px-6 lg:px-8">
    <div class="w-full max-w-md">
      <p class="text-title-2">Name of the app</p>
      <div class="mt-4 rounded-panel bg-surface p-5 lg:p-8">
        <h1 class="text-title-1">Sign in</h1>
        <!-- optional banner of section 11.15 (tone danger), then the fields of section 11.9 -->
        <form class="mt-6 grid gap-4">
          <!-- fields -->
          <button type="submit" class="pressable mt-2 inline-flex h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-accent-solid px-6 text-headline text-on-accent hover:brightness-90">Sign in</button>
        </form>
        <div class="mt-4 flex flex-col items-center gap-1">
          <a href="#" class="pressable inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-callout font-semibold text-accent hover:bg-fill-subtle">Create an account</a>
        </div>
      </div>
    </div>
  </div>
</main>
```

- One card (`rounded-panel bg-surface p-5 lg:p-8`) in the center of the canvas, with a maximum width of 28rem (`max-w-md`).
- The name of the app is above the card, in `text-title-2`.
- The page title is in the card, in `text-title-1`.
- The fields use section 11.9. The main action is one Large Primary button with the full width (`w-full`).
- An error shows in a banner of section 11.15 with the tone danger, above the fields.
- Links to the other auth pages are Medium Plain buttons (section 11.1), in the center below the form.
- A note below the form uses `text-footnote text-ink-muted`.
- The page has no halo.

### 13.12 Markdown content

The description of an exam, a question, an answer option, and an explanation are Markdown. The component `Markdown` (`src/components/markdown.tsx`) renders it on the server and maps each element to these classes:

| Element | Render |
| --- | --- |
| Paragraph, bold, italic, list, block quote | The element with the text classes of the guide. The size and the color of the text come from the container: the component takes a `className`, for example `text-body` or `text-title-3`. Blocks have `space-y-3` between them. A bullet list is `list-disc pl-6`, a numbered list is `list-decimal pl-6`, and a task list has no bullets. The items of a list have `space-y-1`. A loose list (blank lines between its items) has `space-y-3` between its items, and an item with paragraphs has `space-y-3` between them. An item of a tight list has no space class, because a margin would make the line of a checkbox or an image taller. A block quote has `border-l-2 border-separator pl-4 text-ink-muted` |
| Heading (all levels) | A paragraph with `font-semibold` |
| Inline code | `font-mono text-footnote rounded-badge bg-surface-inset px-1.5 py-0.5` |
| Code block | The `pre` element gets `overflow-x-auto rounded-field bg-surface-inset p-4 font-mono text-footnote` (section 13.4). No color for the syntax |
| Inline formula | The output of KaTeX in the line of text. The color is the color of the text. KaTeX sets the font and the size |
| Display formula | A block in the center. The space above and below is the space between blocks. A formula that is wider than the container scrolls in its own block. A display formula in a line of text is a block between the two parts of the text, with `0.5rem` above and below |
| Table | The table in a `<div class="overflow-x-auto">`. Each cell has `border-b border-separator px-3 py-2`. A header cell adds `text-left font-semibold` |
| Link | Only for an address that starts with `https://`: `<a target="_blank" rel="noopener noreferrer" class="text-accent underline">`. All other addresses: the text of the link with no `<a>` |
| Image | Only for an address that starts with `https://`: `<img>` with `alt`, `loading="lazy"`, `referrerPolicy="no-referrer"`, and `rounded-block max-w-full`. All other addresses: the text alternative |

- HTML in the source shows as text. A block of HTML is a paragraph with the source as text. The component does not use `dangerouslySetInnerHTML`.
- The container has `break-words`, thus a long word does not make the page wider. A table and a code block scroll in their own container.
- The component never puts a block element in a `<p>`. A refused link or image is plain text.
- Footnotes are not supported.
- A formula uses `$…$` (inline) and `$$…$$` (display). `remark-math` and `rehype-katex` render it on the server with KaTeX. The browser gets the style sheet and the fonts of KaTeX, and no JavaScript.
- The style sheet of KaTeX has no cascade layer. Do not put it in a layer below `base`: the reset of Tailwind is in `base`, and it then removes the margins, the padding, and the borders that KaTeX uses for fractions, indexes, roots, and boxes.
- The three rules of section 15.1 for the display formula are also out of a layer, and each one has the class two times. Thus they win against the style sheet of KaTeX in each order of the files.
- A formula with an error shows its source, or the name of the unknown command, in `--danger`.
- A code block with the language `math` stays a code block.

### 13.13 Leaderboard row

The leaderboard of an exam (spec 17.3 and 17.4) is a grouped list (section 11.4) with one row with two lines for each student.

```html
<ul role="list" class="overflow-hidden rounded-card bg-surface">
  <li class="group flex min-h-16 items-center gap-3 px-4">
    <span class="numeral w-8 flex-none text-center text-headline text-ink-muted">1</span>
    <span aria-hidden="true" class="grid size-11 flex-none place-items-center rounded-full bg-fill text-headline">AB</span>
    <span class="flex min-w-0 flex-1 items-center justify-between gap-3 border-b border-separator py-3 group-last:border-b-0">
      <span class="block min-w-0">
        <span class="flex min-w-0 items-center gap-2">
          <span class="truncate text-headline">Ana B.</span>
          <!-- optional: the chip "You" (section 11.2, tone In progress), flex-none -->
        </span>
        <span class="block truncate text-footnote text-ink-muted">31:02 · attempt 1</span>
      </span>
      <span class="numeral flex-none text-title-3 text-score">98<span class="text-footnote text-ink-muted">%</span></span>
    </span>
  </li>
</ul>
```

- At the start: the rank as `numeral text-headline text-ink-muted` with a fixed width (`w-8 text-center`), thus the names of all rows start at the same place. Then the avatar of section 11.17 with the initials.
- Then the name (`truncate text-headline`) with an optional chip, and the second line (`truncate text-footnote text-ink-muted`): the duration and the number of the attempt.
- At the end: the percent as `numeral text-title-3 text-score`. The unit `%` is gray (`text-footnote text-ink-muted`), as each unit after a metric number.
- The separator starts at the name, not at the rank. The row is not a link.
- A long name is cut with `truncate`. The chip, the rank, and the percent are never cut.

### 13.14 Exam facts

The exam page (spec 13.2) shows the facts of the exam in one card, below the title and the description.

```html
<ul role="list" class="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 rounded-card bg-surface p-4 text-headline md:grid-cols-4 lg:p-5">
  <li>30 questions</li>
  <li>60 min</li>
  <li>Pass mark 70%</li>
  <li>1 of 3 attempts</li>
</ul>
```

- The facts are, in this order: the number of questions, the time limit, the pass mark, and the attempts that the student used.
- The time limit uses the format of section 13.1 (`60 min`). An exam with no time limit shows `No time limit`.
- The attempts show `1 of 3 attempts` with a maximum, and `2 attempts` with no maximum.
- Two columns on phone, four columns from the medium width. The card uses the padding of a card (section 11.3).

---

## 14. Accessibility

Each screen must obey these rules.

- **Contrast.** Use only the pairs of section 3.7. Text has a contrast of 4.5:1 or more. The edges of controls, the rings, and the icons that give information have 3:1 or more.
- **Color is not the only signal.** A status has an icon or a word. A state has a different shape: solid or empty. Rings have a fixed order and labels.
- **Touch targets.** 44 × 44px or more. A small control gets a larger area with padding. The two exceptions are in section 6.2.
- **Focus.** Each element that the student can use shows the focus ring: a blue outline of 2px with an offset of 2px. Section 15 sets it for all elements. Do not remove it. Do not use an `outline` class for a different purpose. For a hidden input in a `<label>`, use `focus-ring-within` on the label.
- **Keyboard.** The student can do an exam with only the keyboard. Answer options are real radio buttons or checkboxes.
- **Bars do not hide the focus.** The page has a scroll padding, thus an element that gets the focus is not below a bar. Section 15 sets it.
- **Motion.** If the device asks for less motion, nothing moves.
- **Transparency and contrast.** If the device asks for more contrast, glass becomes solid.
- **Text size.** Sizes are in `rem`. A screen must work at 200% zoom and at a width of 320px. A container of text that can have many lines uses `min-h-*`, not `h-*`.
- **Names.** A button with only an icon has an `aria-label`. A ring has an `aria-label`. A field has a label that the student can see. A group of options has the question as its name.
- **Time.** Tell the student about low time with a change of shape and with a screen reader message, not only with color. Do not announce each second.
- **Contrast themes of Windows.** A control that shows its state only with a background color must also work in a contrast theme (forced colors). Test it. Add a transparent border of 1px (`border border-transparent`) to such a control: the border shows in a contrast theme.
- **Language.** Set the `lang` attribute of `<html>` to the language of the content.

---

## 15. Implementation

Apply sections 15.1 to 15.4 in one change. The page `src/app/page.tsx` of the scaffold uses classes that section 15.1 removes, for example `bg-zinc-50` and `text-3xl`. Replace that page in the same change.

### 15.1 Tokens: `src/app/globals.css`

Replace the content of the file with this block.

```css
@import "tailwindcss";

/* 1. THEME SWITCH ---------------------------------------------------------
   <html> has data-theme="light" or data-theme="dark".
   A subtree can set data-theme to use the other theme locally.
   The tokens change with the theme. Do not use the `dark:` variant in components. */
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

/* 2. RAW TOKENS ----------------------------------------------------------- */
:root,
[data-theme="light"] {
  color-scheme: light;

  /* Surfaces */
  --canvas: #f2f2f7;
  --surface: #ffffff;
  --surface-inset: #f2f2f7;

  /* Text */
  --ink: #000000;
  --ink-muted: #636366;
  --ink-faint: #aeaeb2;

  /* Lines and neutral fills */
  --separator: rgb(60 60 67 / 0.16);
  --border: #85858a;
  --fill-subtle: rgb(120 120 128 / 0.08);
  --fill: rgb(120 120 128 / 0.12);
  --fill-strong: rgb(120 120 128 / 0.2);
  --scrim: rgb(0 0 0 / 0.3);

  /* Accent (interactive) */
  --accent: #0058eb;
  --accent-solid: #006dff;
  --accent-soft: rgb(0 88 235 / 0.1);
  --on-accent: #ffffff;

  /* Status */
  --success: #00732b;
  --success-solid: #1a7f37;
  --success-soft: rgb(0 115 43 / 0.12);
  --on-success: #ffffff;
  --danger: #c6140d;
  --danger-solid: #d42a1f;
  --danger-soft: rgb(198 20 13 / 0.1);
  --on-danger: #ffffff;
  --warning: #8f5f00;
  --warning-solid: #ffcc00;
  --warning-soft: rgb(255 204 0 / 0.2);
  --on-warning: #000000;

  /* Metrics (rings) */
  --score: #007c89;
  --progress: #006dff;
  --time: #e45e00;
  --ring-track: rgb(120 120 128 / 0.16);
  --ring-glow: none;

  /* Glass and halo */
  --glass: rgb(255 255 255 / 0.72);
  --glass-rim: inset 0 1px 0 0 rgb(255 255 255 / 0.9), inset 0 0 0 1px rgb(255 255 255 / 0.5);
  --halo-strength: 22%;

  /* Elevation */
  --elevation-float: 0 0 0 1px rgb(0 0 0 / 0.04), 0 2px 6px rgb(0 0 0 / 0.06), 0 12px 32px rgb(0 0 0 / 0.12);
  --elevation-overlay: 0 0 0 1px rgb(0 0 0 / 0.05), 0 24px 64px rgb(0 0 0 / 0.24);
}

[data-theme="dark"] {
  color-scheme: dark;

  --canvas: #000000;
  --surface: #1c1c1e;
  --surface-inset: #2c2c2e;

  --ink: #ffffff;
  --ink-muted: #a1a1a8;
  --ink-faint: #636368;

  --separator: rgb(235 235 245 / 0.14);
  --border: #7d7d84;
  --fill-subtle: rgb(120 120 128 / 0.16);
  --fill: rgb(120 120 128 / 0.24);
  --fill-strong: rgb(120 120 128 / 0.36);
  --scrim: rgb(0 0 0 / 0.5);

  --accent: #4da3ff;
  --accent-solid: #006dff;
  --accent-soft: rgb(77 163 255 / 0.16);
  --on-accent: #ffffff;

  --success: #30d158;
  --success-solid: #1a7f37;
  --success-soft: rgb(48 209 88 / 0.16);
  --on-success: #ffffff;
  --danger: #ff6961;
  --danger-solid: #d42a1f;
  --danger-soft: rgb(255 105 97 / 0.16);
  --on-danger: #ffffff;
  --warning: #ffd60a;
  --warning-solid: #ffcc00;
  --warning-soft: rgb(255 214 10 / 0.16);
  --on-warning: #000000;

  --score: #63e6e2;
  --progress: #0a84ff;
  --time: #ff9f0a;
  --ring-track: rgb(120 120 128 / 0.24);
  --ring-glow: inline;

  --glass: rgb(44 44 46 / 0.7);
  --glass-rim: inset 0 1px 0 0 rgb(255 255 255 / 0.2), inset 0 0 0 1px rgb(255 255 255 / 0.1);
  --halo-strength: 26%;

  --elevation-float: 0 2px 8px rgb(0 0 0 / 0.4), 0 12px 36px rgb(0 0 0 / 0.55);
  --elevation-overlay: 0 24px 64px rgb(0 0 0 / 0.7);
}

/* 3. TAILWIND THEME -------------------------------------------------------
   The default color, radius, shadow, and text scales are removed.
   Only the tokens of this file exist. */
@theme {
  --color-*: initial;
  --radius-*: initial;
  --shadow-*: initial;
  --text-*: initial;

  --color-white: #ffffff;
  --color-black: #000000;

  /* Radius */
  --radius-badge: 0.375rem; /* 6px: checkboxes, small square badges */
  --radius-tile: 0.625rem; /* 10px: icon tiles, thumbnails */
  --radius-field: 0.875rem; /* 14px: fields, code blocks */
  --radius-block: 1.125rem; /* 18px: answer options, banners, rows of a menu */
  --radius-card: 1.5rem; /* 24px: cards, grouped lists, media, menus */
  --radius-panel: 2rem; /* 32px: hero cards, sheets, dialogs, sidebar */

  /* Type scale: size, line height, letter spacing, weight */
  --text-display: 3.5rem;
  --text-display--line-height: 1.1;
  --text-display--letter-spacing: -0.03em;
  --text-display--font-weight: 700;
  --text-large-title: 2.125rem;
  --text-large-title--line-height: 1.2;
  --text-large-title--letter-spacing: -0.022em;
  --text-large-title--font-weight: 700;
  --text-title-1: 1.75rem;
  --text-title-1--line-height: 1.2;
  --text-title-1--letter-spacing: -0.02em;
  --text-title-1--font-weight: 700;
  --text-title-2: 1.375rem;
  --text-title-2--line-height: 1.27;
  --text-title-2--letter-spacing: -0.018em;
  --text-title-2--font-weight: 700;
  --text-title-3: 1.25rem;
  --text-title-3--line-height: 1.3;
  --text-title-3--letter-spacing: -0.015em;
  --text-title-3--font-weight: 600;
  --text-headline: 1.0625rem;
  --text-headline--line-height: 1.3;
  --text-headline--letter-spacing: -0.01em;
  --text-headline--font-weight: 600;
  --text-body: 1.0625rem;
  --text-body--line-height: 1.47;
  --text-body--letter-spacing: -0.01em;
  --text-callout: 1rem;
  --text-callout--line-height: 1.375;
  --text-callout--letter-spacing: -0.008em;
  --text-subhead: 0.9375rem;
  --text-subhead--line-height: 1.34;
  --text-subhead--letter-spacing: -0.005em;
  --text-footnote: 0.8125rem;
  --text-footnote--line-height: 1.38;
  --text-caption: 0.75rem;
  --text-caption--line-height: 1.34;
  --text-micro: 0.6875rem;
  --text-micro--line-height: 1.2;
  --text-micro--letter-spacing: 0.01em;

  /* Motion */
  --ease-smooth: linear(0, 0.005 1.3%, 0.022 2.8%, 0.054 4.5%, 0.097 6.3%, 0.192 9.5%, 0.406 16%, 0.507 19.3%, 0.606 22.8%, 0.686 26%, 0.755 29.3%, 0.813 32.5%, 0.863 36%, 0.903 39.5%, 0.938 43.5%, 0.965 48%, 0.985 53%, 0.997 58.5%, 1.004 64.5%, 1.006 72%, 1);
  --ease-spring: linear(0, 0.007 1.3%, 0.027 2.5%, 0.065 4%, 0.113 5.5%, 0.223 8.3%, 0.479 14%, 0.585 16.5%, 0.69 19.3%, 0.781 22%, 0.857 24.8%, 0.917 27.5%, 0.963 30.3%, 1 33.3%, 1.02 35.8%, 1.035 38.5%, 1.043 41.3%, 1.046 44.5%, 1.042 49.3%, 1.014 63.7%, 1.003 72.8%, 0.998 84.8%, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);

  --animate-enter: enter 350ms var(--ease-smooth) both;
  --animate-exit: exit 200ms var(--ease-exit) both;
  --animate-sheet-in: sheet-in 500ms var(--ease-smooth) both;
  --animate-ring-draw: ring-draw 1.2s var(--ease-smooth) backwards;
  --animate-ring-pulse: ring-pulse 1.2s var(--ease-exit) infinite alternate;
  --animate-shimmer: shimmer 1.6s linear infinite;

  @keyframes enter {
    from {
      opacity: 0;
      translate: 0 0.5rem;
    }
  }
  @keyframes exit {
    to {
      opacity: 0;
    }
  }
  @keyframes sheet-in {
    from {
      translate: 0 100%;
    }
  }
  @keyframes ring-draw {
    from {
      stroke-dashoffset: 100;
    }
  }
  @keyframes ring-pulse {
    to {
      opacity: 0.45;
    }
  }
  @keyframes shimmer {
    to {
      background-position: -200% 0;
    }
  }
}

@theme inline {
  /* Fonts: next/font sets the three variables on <html> */
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
  --font-numeral: var(--font-sn-pro), ui-rounded, system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, "SF Mono", Menlo, monospace;

  /* Colors */
  --color-canvas: var(--canvas);
  --color-surface: var(--surface);
  --color-surface-inset: var(--surface-inset);
  --color-ink: var(--ink);
  --color-ink-muted: var(--ink-muted);
  --color-ink-faint: var(--ink-faint);
  --color-separator: var(--separator);
  --color-border: var(--border);
  --color-fill-subtle: var(--fill-subtle);
  --color-fill: var(--fill);
  --color-fill-strong: var(--fill-strong);
  --color-scrim: var(--scrim);
  --color-accent: var(--accent);
  --color-accent-solid: var(--accent-solid);
  --color-accent-soft: var(--accent-soft);
  --color-on-accent: var(--on-accent);
  --color-success: var(--success);
  --color-success-solid: var(--success-solid);
  --color-success-soft: var(--success-soft);
  --color-on-success: var(--on-success);
  --color-danger: var(--danger);
  --color-danger-solid: var(--danger-solid);
  --color-danger-soft: var(--danger-soft);
  --color-on-danger: var(--on-danger);
  --color-warning: var(--warning);
  --color-warning-solid: var(--warning-solid);
  --color-warning-soft: var(--warning-soft);
  --color-on-warning: var(--on-warning);
  --color-score: var(--score);
  --color-progress: var(--progress);
  --color-time: var(--time);
  --color-ring-track: var(--ring-track);

  /* Shadows */
  --shadow-float: var(--elevation-float);
  --shadow-overlay: var(--elevation-overlay);
}

/* 4. BASE ----------------------------------------------------------------- */
@layer base {
  html {
    background-color: var(--canvas);
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
    -webkit-tap-highlight-color: transparent;
    /* An element that gets the focus stays clear of the bars at the top and the bottom. */
    scroll-padding-top: 6rem;
    scroll-padding-bottom: 9rem;
  }

  /* Text takes the ink of its theme, also in a part of the page with a local theme. */
  [data-theme] {
    color: var(--ink);
  }

  :focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }

  ::selection {
    background-color: color-mix(in srgb, var(--accent-solid) 24%, transparent);
  }

  /* A view transition does not stop presses on the page. */
  ::view-transition {
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    ::before,
    ::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }

    ::view-transition-old(*),
    ::view-transition-new(*),
    ::view-transition-group(*) {
      animation-duration: 0s !important;
      animation-delay: 0s !important;
    }
  }
}

/* 5. UTILITIES ------------------------------------------------------------ */

/* Glass for controls that float above content. It has its own shadow:
   do not add a shadow class or a ring class to the same element. */
@utility glass {
  background-color: var(--glass);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  box-shadow: var(--glass-rim), var(--elevation-float);

  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    background-color: var(--surface);
  }
  @media (prefers-reduced-transparency: reduce) {
    background-color: var(--surface);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  @media (prefers-contrast: more) {
    background-color: var(--surface);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: 0 0 0 1px var(--border), var(--elevation-float);
  }
}

/* Ambient light behind the header of a page. One halo for each screen. */
@utility halo {
  background-image:
    radial-gradient(60% 70% at 15% 0%, color-mix(in srgb, var(--score) var(--halo-strength), transparent), transparent 70%),
    radial-gradient(55% 65% at 90% 5%, color-mix(in srgb, var(--progress) var(--halo-strength), transparent), transparent 70%),
    radial-gradient(50% 60% at 55% 55%, color-mix(in srgb, var(--time) calc(var(--halo-strength) * 0.5), transparent), transparent 72%);
  pointer-events: none;
}

/* Numbers of metrics, timers, and scores. */
@utility numeral {
  font-family: var(--font-numeral);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  letter-spacing: -0.01em;
}

/* Glow layer of a ring. Only the dark theme shows it. */
@utility ring-glow {
  display: var(--ring-glow);
}

/* Press feedback for buttons, cards, and rows that the student can press. */
@utility pressable {
  transition:
    scale 200ms var(--ease-spring),
    background-color 150ms linear,
    opacity 150ms linear;

  &:active {
    scale: 0.97;
  }
}

/* Hover feedback for neutral surfaces that the student can press: cards, rows, options. */
@utility hoverable {
  @media (hover: hover) {
    &:hover {
      background-image: linear-gradient(var(--fill-subtle), var(--fill-subtle));
    }
  }
}

/* Focus ring on a container when an input in it has the keyboard focus.
   Use it on a <label> that contains a hidden radio button or checkbox. */
@utility focus-ring-within {
  &:has(:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
}

/* Placeholder for content that loads. */
@utility skeleton {
  background-image: linear-gradient(90deg, var(--fill) 25%, var(--fill-strong) 50%, var(--fill) 75%);
  background-size: 200% 100%;
  animation: var(--animate-shimmer);
}

/* Padding that keeps content away from the notch and the home indicator.
   Each class sets a padding. Put it on an element that has no other padding on the same side. */
@utility pt-safe {
  padding-top: env(safe-area-inset-top, 0px);
}
@utility pb-safe {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
@utility px-safe {
  padding-left: env(safe-area-inset-left, 0px);
  padding-right: env(safe-area-inset-right, 0px);
}

/* MATH (section 13.12) -----------------------------------------------------
   These rules are out of a layer, because the style sheet of KaTeX is out of a layer.
   Each selector has the class two times, thus the rule wins against KaTeX in each order of the files.
   A formula that is wider than the container scrolls in its own block. */
.katex-display.katex-display {
  margin: 0;
  overflow-x: auto;
  overflow-y: hidden;
  padding-block: 0.25rem;
}
/* A display formula in a line of text. */
p > .katex-display.katex-display {
  margin-block: 0.5rem;
}
/* The space between blocks (space-y-3). The first rule also wins against the space class of the container. */
:not(p) > .katex-display.katex-display:not(:last-child) {
  margin-block-end: 0.75rem;
}
```

### 15.2 Fonts, theme, and viewport: `src/app/layout.tsx`

```tsx
import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, SN_Pro } from "next/font/google";
import { ThemeSync } from "@/components/theme-sync";
import "katex/dist/katex.min.css";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

const snPro = SN_Pro({
  variable: "--font-sn-pro",
  subsets: ["latin"],
  // next/font has no fallback metrics for SN Pro. An explicit fallback list prevents a build warning.
  fallback: ["ui-rounded", "system-ui", "sans-serif"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Examinatooooor",
  description: "Exams for students",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

// Runs before the first paint. It reads the stored theme, or it uses the device setting.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${inter.variable} ${snPro.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-canvas px-safe font-sans text-body text-ink">
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
```

Notes:

- The script in `<head>` sets the theme before the first paint, thus the page does not flash. It follows the guide `node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md`. Read the section about development mode before you write the theme switch.
- To change the theme, set the attribute and store the choice: `document.documentElement.setAttribute("data-theme", "dark")` and `localStorage.setItem("theme", "dark")`.
- To follow the device setting again, remove the stored value with `localStorage.removeItem("theme")`. Then set the attribute from `matchMedia("(prefers-color-scheme: dark)")`.
- The `themeColor` of the viewport follows the device setting. When the student selects a theme, the theme switch must also change the content of `<meta name="theme-color">`.
- Do not read a theme cookie in the root layout. It makes all pages dynamic.
- Change the `metadata` values to the real name and description of the app.

### 15.3 Ring component: `src/components/rings.tsx`

Refer to section 12.9.

### 15.4 Package to add

```bash
pnpm add @phosphor-icons/react
```

In a Server Component, import icons from `@phosphor-icons/react/ssr`.

```bash
pnpm add -E katex@0.16.47 rehype-katex@7.0.1 remark-math@6.0.0 remark-parse@11.0.0 unified@11.0.5
```

`katex` stays at 0.16, because `rehype-katex` 7 needs it. The style sheet and the HTML must come from the same version.

### 15.5 What was tested

Date of the tests: 2026-11-27.

| Test | Result |
| --- | --- |
| The CSS of section 15.1 compiles with Tailwind CSS 4.3.3 | Pass |
| The code of sections 12.9, 15.1, and 15.2 builds with Next.js 16.4.6 (production build, TypeScript, ESLint) | Pass |
| Each class in a `class` attribute of this file gives a style | Pass |
| The contrast values of section 3.8 | Calculated from the token values. All pairs are at their target or above |
| The HTML recipes of sections 6, 7, 11, and 13, rendered in Chrome in the two themes | Examined on screenshots |
| The ring component, rendered in Chrome from a Next.js build, in the two themes | Examined on screenshots |
| The ring colors for red-green color blindness | Calculated with a simulation |
| The `@phosphor-icons/react` package (2.1.10) in this project, on 2026-11-27 | Pass. It builds in Server and Client Components. It does not set `aria-hidden` by default (section 10) |
| The math render with KaTeX 0.16.47 (sections 13.12 and 15.1) in Chrome (headless, production build, two themes, 390 and 1280 pixels), on 2026-12-02 | Pass. Safari is not checked yet (pending: the owner) |

Not tested:

- Safari and Firefox
- Real phones, for example the press feedback and the safe areas of an iPhone
- Screen readers and the keyboard
- The contrast themes of Windows
- The setting for less transparency

---

## 16. Do and do not

| Do | Do not |
| --- | --- |
| Use `bg-surface` cards on `bg-canvas` | Put content on glass |
| Use `glass` for bars and buttons that float | Put glass on glass |
| Use `text-ink` on glass, on fills, and on the halo | Use `text-ink-muted` on glass, on fills, or on the halo |
| Use blue for actions and for the selected or active item | Use blue as decoration |
| Use green, red, and yellow only for a status | Use red or green for a metric |
| Show a status with an icon and a word | Show a status with only a color |
| Draw the edge of a state with `inset-ring-2` | Use an `outline` class for a state |
| Use `rounded-full` for buttons | Use small radius values for buttons |
| Use the `numeral` class for results | Use the `numeral` class for sentences |
| Keep the order Score, Progress, Time | Change the order or the colors of the rings |
| Use one halo at the top of a browse screen | Use the halo in the focus mode |
| Write the phone layout first, and test it at 320px | Hide content on phone that desktop shows |
| Add a missing token to this file first | Write a raw value in a component |

---

## 17. Decision log

| Date | Decision | By |
| --- | --- | --- |
| 2026-11-27 | The rings show Score, Progress, and Time | Owner |
| 2026-11-27 | The accent is the iOS blue | Owner |
| 2026-11-27 | Content is on solid surfaces. Glass is only for controls that float | Design |
| 2026-11-27 | The app has a light theme and a dark theme. The device setting selects the first theme | Design |
| 2026-11-27 | The blue is a small quantity darker than the iOS blue, to get a contrast of 4.5:1 | Design |
| 2026-11-27 | Score is mint, not purple. Purple and blue look the same with red-green color blindness | Design |
| 2026-11-27 | Text uses Inter. Numerals use SN Pro. Code uses Geist Mono | Design |
| 2026-11-27 | Icons are Phosphor | Design |
| 2026-11-27 | A switch that is on is blue, not green | Design |
| 2026-11-27 | The default Tailwind scales for color, radius, shadow, and text size are removed | Design |
| 2026-11-27 | Phone and tablet use a glass tab bar. Desktop uses a glass sidebar | Design |
| 2026-11-27 | An exam uses the focus mode | Design |
| 2026-11-27 | On phone, the title of the top bar opens the question navigator | Design |
| 2026-11-27 | The style has three surface colors and one glass material. Sheets and dialogs use the surface color | Design |
| 2026-11-27 | A unit after a metric number is gray, not in the metric color, to get a contrast of 4.5:1 | Design |
| 2026-11-27 | The round ends of an arc are a part of its value, thus an arc never goes past a pass mark that the student did not reach | Design |
| 2026-11-27 | The edge of a state is a ring. The outline is only for the keyboard focus | Design |
| 2026-11-27 | An error during an exam shows as a banner in the page, not as a toast | Design |
| 2026-11-27 | The destinations are Exams, Leaderboard, and Profile | Owner |
| 2026-11-27 | The auth pages are one card in the center of the canvas, with the name of the app above it, and no navigation and no halo | Design |
| 2026-11-27 | The Button has a variant Plain danger: Plain in `text-danger`, for an action that ends something but deletes no data. The element has one text color class only | Design |
| 2026-11-27 | Markdown content takes its text size from its container. A heading in Markdown is bold text. Links and images accept only `https` addresses. HTML shows as text | Design |
| 2026-11-27 | The facts of an exam are one card with a grid of two columns on phone and four columns from the medium width, in `text-headline` | Design |
| 2026-11-27 | The icon tile of a two-line exam row is `size-10`. The title of the page header has `break-words` | Design |
| 2026-11-27 | The result chip of the review card is in the line of the eyebrow, immediately before the copy button. Thus the two items at the top right of the card do not take the same place | Design |
| 2026-11-27 | In a review state, the words at the end of an option go below the text on a narrow screen. The one-line recipe overflowed at 320px | Design |
| 2026-11-27 | The word at the end of a review row of the results page is `text-footnote font-semibold`, not the size of the value at the end of a row of section 11.4. "Question N" is never cut | Design |
| 2026-11-27 | The leaderboard row is a row with two lines of the grouped list: the rank (`w-8`) and the avatar at the start, the name and `31:02 · attempt 2` in the middle, and the percent in the Score color at the end | Design |
| 2026-11-27 | A disabled switch has the opacity of a disabled button (40%) on its track | Design |
| 2026-11-28 | The question text of the question card is a `<div role="heading">` with `aria-level`, not a heading element. The Markdown of the question has block elements, and a block element in a heading element is not valid HTML | Design |

"Owner" is a decision of the product owner. "Design" is a design decision that the owner can change.
