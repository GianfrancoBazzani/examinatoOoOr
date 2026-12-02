# Math notation in exams (LaTeX): design

| | |
| --- | --- |
| Date | 2026-12-02 |
| Status | Approved. The owner approved the design on 2026-12-02 |
| Review | One independent review of the design, and one of its two plans, on 2026-12-02. This text contains their corrections |
| Changes after the approval | The example of `get_exam_schema` is a separate document (section 9). Calls 16 and 17 (section 3.2), and the changes that follow from them in sections 8.3, 8.4, and 14. Rule 2 and Windows line ends (section 7.2). The checks through the MCP server (section 11.2). The merge and the deployment (section 13.1) |
| Scope | Math notation in the Markdown fields of an exam document, in the app. Then a change of the exam skill of the vault of the owner |
| Replaces | The lines "Math notation: not supported" of the app design of 2026-11-27 (its sections 3.2 and 8.5) and of the rules text of `get_exam_schema` |
| Look of the screens | `STYLE.md` (repository root) |

This document says what changes and why. A plan in `docs/superpowers/plans/` will say how, step by step.

## Contents

1. [Intent](#1-intent)
2. [Goals, non-goals, and anti-goals](#2-goals-non-goals-and-anti-goals)
3. [Decisions](#3-decisions)
4. [Facts from tests](#4-facts-from-tests)
5. [Approaches](#5-approaches)
6. [Format](#6-format)
7. [Validation](#7-validation)
8. [Render](#8-render)
9. [Other places that use a prompt](#9-other-places-that-use-a-prompt)
10. [Exams that exist](#10-exams-that-exist)
11. [Tests and checks](#11-tests-and-checks)
12. [Change of the skill](#12-change-of-the-skill)
13. [Order of the work](#13-order-of-the-work)
14. [Left to the builder](#14-left-to-the-builder)
15. [Risks](#15-risks)

## 1. Intent

The exams come from the course notes of a master in quantitative finance. The notes have formulas in LaTeX.
Today the app shows no math. Thus the exam skill changes each formula to plain text with Unicode.
A fraction, a sum, an integral, and aligned steps become hard to read.

After this change:

- The agent writes `$…$` and `$$…$$` in the exam document.
- The app renders the formulas in each place that shows Markdown.
- The server refuses a document with a formula that it cannot render correctly. It tells the agent how to correct it.
- The skill of the vault teaches the format, the edge cases, and the limits.

## 2. Goals, non-goals, and anti-goals

### 2.1 Goals

1. An inline formula and a display formula work in `description`, `prompt`, the `text` of an option, and `explanation`.
2. The exam page, the runner, the review, and the review list show the same formula in the same way.
3. The browser gets no new JavaScript. It gets only the style sheet and the fonts of KaTeX.
4. A bad formula does not reach a student. The server refuses the document when the agent sends it.
5. Each refusal has the path of the field and a sentence that tells the correction.
6. The skill of the vault gives the agent the format and the conversions from the notes.

### 2.2 Non-goals

| Area | Not in this change |
| --- | --- |
| Fields | Math in `title`. The title is plain text |
| Delimiters | `\(…\)` and `\[…\]`. Only `$` and `$$` are delimiters |
| Macros | Macros of the app for commands that KaTeX does not know (`\mathds`, `\texteuro`). The agent converts them |
| LaTeX features | Equation references (`\label`, `\ref`), chemistry (`mhchem`), diagrams (TikZ), tables (`tabular`) |
| Old exams | A conversion of the exams that have Unicode math. They stay correct |
| Draft | A page that shows a draft to the owner before publication |
| Format | A change of `schemaVersion` |

### 2.3 Anti-goals

- A formula that renders wrong and gives no error.
- Content of an exam document that runs a script or loads a resource through a formula.
- Raw `$` text that shows for a moment before the formula.
- A stored exam that was correct before the change and is wrong after it.

## 3. Decisions

### 3.1 Decisions of the owner (2026-12-02)

| Decision | Source |
| --- | --- |
| Inline math uses `$…$`. Display math uses `$$…$$` | Request |
| The UI renders the formulas | Request |
| The design must control the cases where `$` or `\` causes a problem | Request |
| The server refuses a document with a bad formula. It returns the reasons | Answer |
| A display formula has two accepted forms: `$$…$$` on one line, and `$$` alone on a line before and after the formula. The server refuses other forms. The skill converts the notes | Answer |
| The review list renders the formulas of the excerpt | Answer |
| The design and the plans are new files in `docs/superpowers/`. The deleted files stay deleted. The session that writes them makes no commit | Answer |

### 3.2 Calls of the design

The owner did not decide these points. The owner can change each one.

| # | Call | Reason |
| --- | --- | --- |
| 1 | KaTeX renders on the server, in the `Markdown` component that exists | The component already renders on the server. No JavaScript goes to the browser |
| 2 | `$$…$$` is always a display formula, also in a line of text | The notes have 92 formulas of this form. The standard parser shows them inline |
| 3 | Each `$` that is not a delimiter must be `\$`. The server refuses a `$` with no backslash that is not part of a formula | One rule for the agent. `$5 and $10` cannot become a formula by accident |
| 4 | An inline formula stays on one line and has no space next to its `$` | These two rules find money, and a `\n` that JSON changed to a line break |
| 5 | The server refuses `%` with no backslash in a formula | In LaTeX, `%` starts a comment. `$r = 5%$` shows only "r = 5" |
| 6 | The server refuses `\\` directly before a letter | A document with too many backslashes (`\\frac` in the text) shows "frac" with no error |
| 7 | The server refuses `\(` and `\[` in text | An agent writes these delimiters often. Markdown removes the backslash, thus the student sees the source |
| 8 | The app has no macros of its own | A shared macro list keeps definitions between requests. The skill is the correct place for the conversions of one vault |
| 9 | The example of `get_exam_schema` gets a third question with formulas | The example shows the agent the double backslash in JSON |
| 10 | The check of the long prompt (`isLongPrompt`) does not change. It counts the source | A prompt with formulas then gets the body text size more often, which fits math |
| 11 | One new test file for the rules of section 7 | The rules are pure functions and they are the only gate before a student sees the exam |
| 12 | The text of the pull request to the vault is in Spanish. The skill stays in English | The commits of the vault are in Spanish. The skill is in English now |
| 13 | A code block with the language `math` stays a code block, and the server refuses it in a new document | The render library shows such a block as a formula. That is a third display form, and the rules of section 7 do not see it |
| 14 | A display formula is never a part of the excerpt of the review list | `\tag` and `align` work only in a display formula. A row of the list has one line |
| 15 | The builder commits on a branch of its own. The steps of section 13.1 need an order of the owner | A commit on a branch is easy to undo. A deployment and a call to production are not |
| 16 | The style sheet of KaTeX stays out of a cascade layer. The rules of the app for a display formula are also out of a layer | In a layer below the `base` layer, the reset of Tailwind removes the margins, the padding, and the borders of KaTeX. The review of the plans measured it in a browser (section 8.3) |
| 17 | The app does not stop the warning line that KaTeX writes for a character with no metrics, for example `€` | The line has no effect on the page. A filter must replace `console.warn` around each call of KaTeX. The skill puts `€` after the formula, thus the line is rare. The builder counts the lines of a large exam and reports the number |

## 4. Facts from tests

Tests of 2026-12-02 with `react-markdown` 10.1.0, `remark-gfm` 4.0.1, `remark-math` 6.0.0, `rehype-katex` 7.0.1, and `katex` 0.16.47.
`rehype-katex` 7.0.1 needs `katex` `^0.16.0`. The newest `katex` is 0.19.1 and does not fit.

### 4.1 The parser (`remark-math`)

| Source | Result |
| --- | --- |
| `It costs $5 and $10.` | A formula with the content `5 and `. No error |
| `It costs $5.` | Text. One `$` alone is not a formula |
| `It costs \$5 and \$10.` | Text with two dollar signs. `\$` is the escape |
| `$$E = mc^2$$` on one line | An inline formula, not a display formula |
| `$$`, the formula on the next lines, `$$` | A display formula |
| `$$\begin{aligned}`, more lines, `\end{aligned}$$` at the start of a line | Broken. The text after the first `$$` is lost, and the formula takes all text to the end of the field |
| `$$a = b`, then `$$` on the next line | An empty display formula. The formula is lost with no error |
| `$p = \$5$` | The `\$` closes the formula. A dollar sign in a formula is not possible with `\$` |
| `$a_1 * b_2$`, `$a\,b$`, `$\{1,2\}$`, `$a \\ b$` | Correct. Markdown does not change the content of a formula |
| `` `$x$` `` and a code block | Text. Code is not math |
| A code block with the language `math` (three backticks or three tildes, then `math`) | The parser gives a code node. `rehype-katex` then renders it as a display formula |
| `$\|x\|$` in a table cell | Broken. The table divides the cell at each bar |
| `$P(A \| B)$` in a table cell | A formula with `\|`, which is the double bar ‖ |
| `\(x^2\)` and `\[x^2\]` | Text `(x^2)` and `[x^2]`. Not a formula |
| A `$$` block in a list item or in a block quote | A display formula |

### 4.2 JSON and the backslash

A JSON string needs two backslashes for one backslash of LaTeX: `"$\\frac{1}{2}$"`.
With one backslash, JSON reads five commands as control characters. The other commands make the JSON text invalid.

| JSON text | The string has | KaTeX result |
| --- | --- | --- |
| `"\frac"`, `"\forall"` | A form feed, then `rac` | Error |
| `"\beta"`, `"\bar"`, `"\binom"` | A backspace, then `eta` | Error |
| `"\theta"`, `"\tau"`, `"\times"`, `"\text"`, `"\to"` | A tab, then `heta` | "heta". No error |
| `"\rho"`, `"\right"`, `"\rightarrow"` | A carriage return, then `ho` | "ho". No error |
| `"\nu"`, `"\neq"`, `"\notin"`, `"\nabla"` | A line break, then `u` | "u". No error |
| `"\\\\frac"` (four backslashes) | `\\frac` | A line break of LaTeX, then "frac". No error |

### 4.3 KaTeX

| Source | Result |
| --- | --- |
| `\mathds{1}`, `\texteuro`, `\euro`, `\label{a}`, `\begin{tabular}` | Error: KaTeX does not know them |
| `\mathbf{1}`, `\mathbb{R}`, `\text{año}`, `\text{\textdollar}`, `3{,}74 \%` | Correct |
| `aligned`, `cases`, `pmatrix`, `array` | Correct in inline and display |
| `align`, `equation`, `\tag` | Correct only in a display formula |
| `r = 5% per year` | "r = 5". The text after `%` is a comment. No error |
| `100\text{ €}` | Correct. KaTeX writes one warning line to the log of the server, because its fonts have no `€` |
| `\href`, `\url`, `\includegraphics`, `\htmlClass`, `\htmlId`, `\htmlStyle`, `\htmlData` | With `trust: false`, KaTeX shows the name of the command in red. No link, no image. With `strict: "ignore"`, each of the seven commands calls the `trust` function |
| `\tag`, `align`, `gather` in an inline formula | Error. `aligned` is correct there |
| `\def\a{\a\a}\a` | Error: too many expansions (`maxExpand`) |
| `\gdef` in one formula | No effect on the next formula, if the app gives no `macros` object |

### 4.4 The notes of the vault

| Fact | Number |
| --- | --- |
| Formulas `$$…$$` on one line | 92 |
| Lines that open `$$` and do not close it (`$$\begin{aligned}` … `\end{aligned}$$`) | 82 lines, about 41 formulas |
| `$$` alone on a line | 0 |
| `\mathds` (not in KaTeX) | 35 |
| `\texteuro` (not in KaTeX) | 22 |
| `%` with no backslash in a formula | Some |
| Money with `\$` in text, and `$` in Excel formulas | Many |

## 5. Approaches

### 5.1 Approach A: KaTeX on the server, in the `Markdown` component (selected)

`remark-math` finds the formulas. `rehype-katex` changes each formula to elements. `react-markdown` makes React elements from them.

- For: the component already renders on the server. The browser gets HTML, MathML, a style sheet, and fonts.
- For: no `dangerouslySetInnerHTML`. The rule of the app design (its section 19.1) stays true.
- For: the same parser can validate a document when the agent sends it.
- Against: the page data of an exam become larger (section 15).

### 5.2 Approach B: render in the browser

- Against: the browser gets the JavaScript of KaTeX or MathJax.
- Against: the student sees `$…$` first, then the formula. This is an anti-goal.

### 5.3 Approach C: MathML only

- For: no style sheet and no fonts.
- Against: each browser draws MathML with its own rules. Aligned steps and large operators are different in each browser.

### 5.4 Approach D: MathJax on the server, as SVG

- For: no fonts.
- Against: the output is larger and the render is slower. It gives no better support for the commands of the notes.

### 5.5 Result

Approach A. The validation of section 7 uses the same parser and the same KaTeX as the render.

## 6. Format

This section is the contract for the agent that writes a document.

### 6.1 Where

Math works in the four Markdown fields: `description`, `prompt`, the `text` of an option, and `explanation`.
It does not work in `title`. In `title`, write math as plain text with Unicode.

### 6.2 Inline formula

`$…$` in a line of text.

- The formula is on one line.
- No space after the first `$`. No space before the last `$`.
- The character after the last `$` is not a digit.

### 6.3 Display formula

A display formula is in its own block, in the center. It has two accepted forms.

Form 1, on one line:

```markdown
$$E = mc^2$$
```

Form 2, with `$$` alone on the line before and on the line after:

```markdown
$$
\begin{aligned}
a &= b \\
c &= d
\end{aligned}
$$
```

- Form 1 can be in a line of text. The formula then shows in its own block between the two parts of the text.
- In a list item or a block quote, each line of form 2 keeps the indent or the `>` of the block.
- All other forms are errors, for example `$$\begin{aligned}` with the formula on the next lines.
- A code block with the language `math` is not a display form. It is an error.

### 6.4 The dollar sign

- `$` is always a delimiter. Write a dollar sign as `\$`.
- In inline code and in a code block, `$` is text. Write an Excel formula as inline code: `` `=$G29*AA$25` ``.
- A formula cannot contain `\$`. Put the currency out of the formula, or write `\text{USD}` or `\text{\textdollar}`.

### 6.5 The backslash

- In JSON, write each backslash of LaTeX two times: `"$\\frac{1}{2}$"`.
- A dollar sign in text is `"\\$"` in JSON.
- In a formula, Markdown does not change a backslash. `\,`, `\{`, `\\`, and `\_` go to KaTeX with no change.
- After `\\` (the line break of LaTeX), put a space or a line break, not a letter.

### 6.6 Other characters

| Character | Rule |
| --- | --- |
| `%` | In a formula, write `\%`. In text, `%` needs no backslash |
| `_`, `*` | In a formula, no escape. The rule of the old skill (inline code for `_` and `*`) is not necessary for a formula |
| `\|` | In a formula in a table, do not write the bar or `\|`. Write `\vert`, `\mid`, `\lvert … \rvert`, or `\Vert` |
| `<`, `>`, `&` | In a formula, no escape |
| Letters with accents, `€` | Correct in `\text{…}` |

### 6.7 What KaTeX supports

The formula must be correct for KaTeX 0.16. The list of functions is at `https://katex.org/docs/supported`.
The server refuses a command that KaTeX does not know.
The commands that make a link, an image, or HTML are not permitted: `\href`, `\url`, `\includegraphics`, `\htmlClass`, `\htmlId`, `\htmlStyle`, `\htmlData`.

## 7. Validation

### 7.1 Where it runs

`parseExamDocument` runs the rules for each Markdown field of the document, in its second pass.
Thus `create_exam` and `replace_exam` refuse a document with a bad formula. They store nothing.
A stored version is not validated again.

The rules read the value that the server stores, not the value of the input.
The schema removes the spaces at the start and the end of `prompt` and of the `text` of an option.
The second pass of today gets the input before that step. A prompt with four spaces at its start is then a code block for the rules and a formula for the render.
Thus the math rules use the value with those spaces removed.

The rules are in one new module of pure functions in `src/lib/exam/`.
The module also holds the list of the parser plugins for math. The `Markdown` component uses the same list.
Thus the validation and the render read a source in the same way.

### 7.2 Rules

The rules run in this order. One formula gives a maximum of one error: the first rule that it breaks.

| # | Rule | Example that the server refuses | The message tells |
| --- | --- | --- | --- |
| 1 | A Markdown field has no control character. A tab, a line break, and a carriage return are not control characters for this rule | JSON `"$\frac{1}{2}$"`, `"$\beta$"` | To write each backslash two times in JSON |
| 2 | A formula has no tab and no carriage return. A Windows line end (a carriage return and then a line break) is a line break for this rule, not a carriage return | JSON `"$\theta$"`, `"$\rho$"` | To write each backslash two times in JSON |
| 3 | An inline formula, and a `$$…$$` formula of form 1, has no line break | JSON `"$\nu$"` | To write the formula on one line. To write each backslash two times in JSON |
| 4 | The line of the first `$$` of a block has no other text | `$$\begin{aligned}`, then the formula | To put `$$` alone on its line, or the full formula on one line |
| 5 | A `$$` block has a last line with `$$` alone | `$$`, then `a = b$$` | To put the last `$$` alone on its line |
| 6 | A formula is not empty | `$ $` | To remove the delimiters, or to write `\$` for money |
| 7 | An inline formula has no space next to its `$` | `It costs $5 and $10.` | To write `\$` for money, or to remove the space |
| 8 | The character after the last `$` of an inline formula is not a digit | `$5/$10` | To write `\$` for money |
| 9 | A formula has no `%` without a backslash | `$r = 5%$` | To write `\%` |
| 10 | A formula has no `\\` directly before a letter | `$\\frac{1}{2}$` in the text | To write one backslash for a command, or a space after a line break |
| 11 | A formula in a table has no `\|` | `$P(A \| B)$` in a cell | To write `\mid`, `\vert`, or `\Vert` |
| 12 | KaTeX can parse the formula | `$\mathds{1}$`, `$\frac{1}{2$`, `$p = \$5$` | The message of KaTeX |
| 13 | The formula uses no command of the list of section 6.7 | `$\href{https://a.b}{x}$` | That the command is not permitted |
| 14 | Text has no `$` without a backslash. Code is not text | `It costs $5.`, `$\|x\|$` in a table | To write `\$` for money. To use `\vert` in a table |
| 15 | Text has no `\(` and no `\[` | `\(x^2\)` | To use `$…$` and `$$…$$`. To remove the backslash for a normal bracket |
| 16 | A code block does not have the language `math`, in each letter case | Three backticks, then `math` | To use a `$$` block for a formula, or a different language for code |

- Each error has the path of the field, for example `questions[3].options[1].text`.
- Each message shows the start of the formula or of the text, with a maximum of 60 characters.
- The messages follow the style of the messages that exist: one or two sentences that tell the correction.

### 7.3 KaTeX settings for the validation

| Setting | Value | Reason |
| --- | --- | --- |
| `displayMode` | True for a display formula | `align` and `\tag` work only there |
| `throwOnError` | `true` | The error becomes rule 12 |
| `strict` | `"ignore"` | Letters with accents and `€` are correct in Spanish text. With an error for the HTML commands, they do not get to the `trust` function, and the message of KaTeX gives no correction |
| `trust` | A function that records the command and returns `false` | The record becomes rule 13, for each of the seven commands of section 6.7 |
| `maxSize` | 50 | A formula cannot cover the page |
| `maxExpand` | The default, 1000 | A macro cannot expand with no end |
| `macros` | Not given | A shared object keeps `\gdef` definitions between requests |

### 7.4 What the validation cannot find

- A `\n…` command that JSON changed to a line break in a display formula of form 2. Example: JSON `"a \neq b"` in a block gives "a", a line break, and "eq b". The skill gives the warning.
- A formula that is correct LaTeX but has the wrong meaning.
- Money of the form `$5$`. It is a correct formula.

## 8. Render

### 8.1 Component

`src/components/markdown.tsx` gets three changes:

1. The parser plugins get `remark-math`, then two small plugins of the app.
   - The first marks an inline math node as a display formula if its source starts with `$$`.
   - The second changes the language of a code block from `math` to a language that is not math. Thus the block stays a code block, also in a stored version.
2. The HTML plugins get `rehype-katex`.
3. The three parser plugins come from the module of section 7.1.

The KaTeX settings of the render are those of section 7.3, with two differences: `throwOnError` is `false`, and `trust` is `false`.

### 8.2 A formula with an error in a stored version

The validation stops a bad formula for each new document. A stored version from before this change can break a rule.
The render never throws.

- For a command that KaTeX does not know, the name of the command shows in the error color. The other parts of the formula render.
- For the other errors, the source of the formula shows as text in the error color.
- The error color is the danger color of the style guide, through the `errorColor` setting. A CSS variable works there.

### 8.3 Style sheet and fonts

- The root layout imports `katex/dist/katex.min.css`, before `globals.css`.
- The style sheet of KaTeX is not in a cascade layer. Almost all rules of the app are in a layer. A rule with no layer wins against a rule in a layer, in each order of the files.
- Thus the `margin` of KaTeX for a display formula wins against the space between blocks of the `Markdown` component.
- Thus the new rules for a display formula in `globals.css` are also out of a layer (call 16). Each selector has the class two times, thus the rule wins against KaTeX in each order of the files.
- The rule that removes the margin also wins against the space class of the container. Thus one more rule gives the display block the space below it.
- A layer for KaTeX below the layers of Tailwind is wrong. The reset of Tailwind (`margin: 0`, `padding: 0`, `border: 0` for each element) is in the `base` layer, and a higher layer wins against each selector of a lower layer. A test in a browser showed the result: the index of a root, the pad of a box, and the fix of a fraction (`.vlist-t2`) lose their values.
- A layer for KaTeX between `base` and `components` gives correct values in the same test. It needs `@import … layer()` in the bundler and a fixed order of the files, which no test proved. It is not used.
- The bundler serves the fonts of KaTeX from the origin of the app. The security policy (`font-src 'self'`, `style-src 'unsafe-inline'`) needs no change.
- `katex` is a direct dependency with an exact version of 0.16. The app has one version of `katex`: the HTML and the style sheet must come from the same version.

### 8.4 Additions to `STYLE.md`

`STYLE.md` gets the change first, then the code. `globals.css` and section 15.1 of `STYLE.md` stay equal: a test makes sure.

| Section | Addition |
| --- | --- |
| 13.12, table | A row "Inline formula": the output of KaTeX in the line of text. The color is the color of the text |
| 13.12, table | A row "Display formula": a block in the center. A formula that is wider than the container scrolls in its own block. The space above and below is the space between blocks |
| 13.12, list | A formula with an error shows its source in the danger color |
| 13.12, list | The style sheet of KaTeX and the rules for the display formula are out of a cascade layer, and why |
| 15.1 | The CSS rules for the display formula, out of a layer: no margin of its own, horizontal scroll, no vertical scroll bar, and the space below a block |
| 15.2 | The import of the style sheet of KaTeX in the code of the root layout |
| 15.4 | The packages to add |

### 8.5 Accessibility

KaTeX gives HTML for the eye and MathML for a screen reader (`output: "htmlAndMathml"`, the default). The app keeps both.

## 9. Other places that use a prompt

| Place | Change |
| --- | --- |
| Review list of the results page (`promptExcerpt`, `ReviewList`) | See section 9.1 |
| Copy button of the review (`questionMarkdown`) | None. The copied text keeps the source with `$…$`, which an AI agent reads |
| Long prompt (`isLongPrompt`) | None (call 10) |
| Rules text of `get_exam_schema` (`EXAM_RULES_TEXT`) | The line "Math notation: not supported" becomes the format of section 6 in short form |
| Example of `get_exam_schema` | The tool gives a new example: the example of today and a third question. That question has an inline formula, a display formula of form 2, and a command that starts with `\t`. The tests keep the example of today (`EXAMPLE_EXAM`), because the score tests depend on its points |
| `README.md` | No change |

### 9.1 Excerpt of the review list

Today the excerpt is plain text: the first line of the prompt that has text, with a maximum of 80 characters.
Its code removes Markdown characters, thus it would damage a formula (`\,` becomes `,` and `_` goes away).

New behavior:

- The excerpt is a list of parts. Each part is text or an inline formula.
- A display formula is never a part of the excerpt (call 14).
  - The lines of a `$$` block of form 2 are not a source for the excerpt.
  - A line that starts with a `$$…$$` formula of form 1 is not a source for the excerpt.
  - If the source line has a `$$…$$` formula after some text, the excerpt ends before the formula with "…".
- The excerpt comes from the first line that is a source and that has text or an inline formula.
- The Markdown rules of today apply only to the text parts.
- The limit of 80 characters counts the text and the source of the formulas.
- The cut never divides a formula. If a formula goes past the limit, the excerpt ends before it with "…". If the first part is a formula, it stays complete.
- The row renders a formula part with KaTeX as an inline formula. It uses no `dangerouslySetInnerHTML`.
- The row stays one line. The CSS cuts the line at the end of the row, as today.

## 10. Exams that exist

- An exam with Unicode math stays correct. Nothing converts it.
- Risk: a stored version with two `$` in one paragraph shows a formula after the change. The old skill told the agent to remove `$…$`, thus this is improbable.
- Risk: a stored version with a code block of the language `math`. The second plugin of section 8.1 keeps it a code block, thus it does not change.
- Before the deployment, the owner makes sure that no stored version has a `$`. The plan gives one read-only query for the database.
- If a stored version has a `$`, the builder stops and asks the owner. One solution is a date rule: math only for versions made after the deployment.
- `get_exam`, an edit, and `replace_exam` of an old document run the new rules. A `$` in it gives an error with the correction.

## 11. Tests and checks

### 11.1 Tests

One new test file for the module of section 7. It is one table of short cases, with a minimum of one case for each rule:

- Accepted: an inline formula, the two forms of a display formula, a `$$` block with Windows line ends, `\$` money, `$` in code.
- Refused, each with its path: `$5 and $10`, one `$` alone, `%` in a formula, a form feed, a tab in a formula, the notes form `$$\begin{aligned}`, an unknown command, `\\frac`, a code block with the language `math`, and a prompt that starts with four spaces and then a bad formula.

The tests that exist for the schema make sure that the new example of `get_exam_schema` is correct.
The test of `STYLE.md` makes sure that `globals.css` and the guide are equal.
No test needs a browser or a database.

### 11.2 Checks by hand

With the local database and `pnpm dev`, the builder creates one exam that has each case of section 6. Then:

| Check | Expected |
| --- | --- |
| Exam page, runner, review, review list | Each formula renders. No `$` shows |
| A long display formula on a phone width | The formula scrolls in its block. The page does not scroll to the side |
| Options with formulas, with the keyboard and with a press | The option works as before |
| Dark theme | The formulas have the color of the text |
| `pnpm build`, then the network tool of the browser | The fonts of KaTeX come from the origin of the app. The console has no error of the security policy |
| Three documents, each with one error of section 7.2, through the MCP server. The tests of section 11.1 cover each rule | Each error has its path and its correction. Nothing is stored |
| The files of the build for the browser | They do not contain the JavaScript of KaTeX (goal 3 of section 2.1) |
| Safari and Chrome | The same result |

## 12. Change of the skill

The skill is `.claude/skills/maintaining-examinatooooor-exams/SKILL.md` in the private repository `jovanottti/mscquantdata`. The owner has permission to push a branch there.

### 12.1 What changes in the skill

| Part of the skill | Change |
| --- | --- |
| "The document, for this vault", item "Math" | It no longer tells the agent to change formulas to Unicode. It points to the new section |
| New section "Math (LaTeX)" | The format of section 6, in short form: where, inline, the two display forms, `\$`, the double backslash in JSON, `\%` |
| New section, conversions from the notes | `$$\begin{aligned}` … `\end{aligned}$$` to form 2. `\mathds{1}` to `\mathbf{1}`. `\texteuro` to `€` after the formula, or `\text{ €}` only if the formula needs it. An Excel formula to inline code. A bar in a table to `\mid` or `\vert` |
| New section, limits | No math in `title`. No `\(…\)`. No code block with the language `math`. No `$` in a formula. Only KaTeX commands. The server cannot find a `\n…` command that JSON changed (section 7.4). A draft does not show in the app, thus the server check is the only check before publication |
| New section, errors | The server refuses a bad formula with a path and a correction. Correct the document and send it again. Do not change the formula to Unicode to pass |
| "Common mistakes" | The row "LaTeX in `prompt`, `text`, or `explanation`: plain text with Unicode" goes away. New rows: one backslash in JSON, `$` for money, the notes form of `$$` |
| Note on the vault rule for `\,` | The rule "no `\,`" of the vault is for GitHub. In an exam, `\,` is correct |
| Old exams | An exam with Unicode math stays correct. Convert it only if the user asks. A conversion makes a new version, and the attempts keep the old version |

The description of the skill (the text that decides when the skill loads) does not change.

### 12.2 The pull request

- A branch in `jovanottti/mscquantdata`, from `main`. One commit, with the commit style of the vault: `📖 docs: …` in Spanish.
- The text of the pull request says what changes and that the app must be in production first.
- The change follows the skill for skill changes (`superpowers:writing-skills`): a test with an agent before the pull request.
- Test: an agent with the new skill makes a draft from a note that has `$$\begin{aligned}`, `\mathds`, `\texteuro`, money, and `%`. The server must accept the draft. Then the agent deletes the draft.
- The owner of the vault merges the pull request. This design does not merge it.

## 13. Order of the work

1. The app: the change of this document, in one branch.
2. The check of section 10 on the database of production.
3. The deployment by hand to production. No migration of the database.
4. The test of the new skill against production, with a draft.
5. The pull request to the vault.

If the skill changes before the app is in production, the agent sends `$…$` and the students see the source.

### 13.1 Steps that need an order of the owner

The builder works on a branch of its own, in a work tree of git that starts from the last commit. It commits there after each task.
The work tree of the owner has changes that are not part of this work (`STYLE.md` and `src/components/ui/sheet.tsx`, for the sheet in Safari). The branch does not take them.

The builder stops and asks before each of these steps:

| Step | Reason |
| --- | --- |
| The merge of the branch to `main` | The owner decides when the change is complete |
| The query on the database of production | It uses the secrets of production |
| The deployment to production | The students see the result |
| The draft that the test of the skill makes and deletes in production | It writes to production with the MCP token |
| The push of the branch and the pull request in the vault | A different person owns that repository |

Two facts for the merge and the deployment:

- The branch changes `STYLE.md`. Git refuses a merge into a work tree that has a change in that file with no commit. Thus the owner commits that change, or decides about it, before the merge. The builder does not move or remove a change of the owner.
- The deployment by hand sends the files of the work tree, not the last commit. Thus the builder shows the owner each file with a change that has no commit before the deployment.

Each step that writes to a database uses the local database. The builder makes sure of the database address before it starts the app, because all environments use one Supabase database.

## 14. Left to the builder

- The exact text of each message of section 7.2.
- The name of the new module and the form of its functions.
- If the excerpt code uses the tree of the parser or the pattern code that exists.
- The component that renders a formula part of the excerpt.
- The size of the KaTeX text against the text of the app. Check it in the browser.
- The text of the third question of the example.

The plan of the app decides the other points that this section left open before the review: the file that imports the style sheet, the CSS of the display formula (section 8.3, call 16), and the warning line for `€` (call 17).

## 15. Risks

| Risk | Effect | Control |
| --- | --- | --- |
| The page data of a large exam become much larger: one formula is 0.4 to 4 KB of HTML and MathML | A slow first load of the runner | The builder measures an exam of 60 questions with formulas. If the load is slow, the builder reports it. One solution is `output: "html"` with no MathML |
| The rule of the build tool sends each CSS file through the Tailwind loader | The style sheet of KaTeX or its fonts do not load | A test showed that the loader returns the style sheet with no change. No test proved the paths of the fonts in a build: the check of the production build in section 11.2 does |
| The owner cannot see a draft in the app | The first view of the formulas is after publication | The validation of section 7, and a first exam with formulas that the owner examines immediately after publication |
| `rehype-katex` needs `katex` 0.16, and the newest `katex` is 0.19 | A later upgrade gives two versions of `katex` | An exact version in `package.json`, and the rule of section 8.3 |
| Rule 14 refuses an old document with a `$` at `replace_exam` | The agent must correct text that it did not want to change | The message gives the correction: `\$` |
| Rule 15 refuses `\[` for a normal bracket | The agent must remove a backslash | The message gives the correction |
