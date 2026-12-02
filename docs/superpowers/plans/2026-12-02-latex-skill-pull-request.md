# Exam Skill: LaTeX Support Pull Request Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The exam skill of the vault tells the agent to keep the formulas of the notes as LaTeX, in the format that the app accepts, and a pull request brings that change to `jovanottti/mscquantdata`.

**Architecture:** One file changes: `.claude/skills/maintaining-examinatooooor-exams/SKILL.md`. The item that tells the agent to change formulas to Unicode goes away. A new section gives the format, the conversions from the notes, and the limits. An agent tests the old skill and the new skill on one note, and the local server of the app validates the result.

**Tech Stack:** Markdown, `git`, the `gh` CLI, the MCP server of the app (`create_exam`, `delete_exam`, `get_exam_schema`).

**Spec:** `docs/superpowers/specs/2026-12-02-latex-support-design.md`, section 12. "Design 6" means section 6 of that file.

**Needs:** `docs/superpowers/plans/2026-12-02-latex-support-app.md` is complete to its Task 6, Step 4: the app with math notation is in production.

## Global Constraints

- The repository of the skill is the private vault `jovanottti/mscquantdata`. Its local clone is `~/GitHub/mscquantdata`. A different person owns it.
- Run this plan in a session that starts in `~/GitHub/mscquantdata`. Only that session has the tools `mcp__examinatooooor__*`. Those tools call the **production** server. The repository of the app is `~/GitHub/examinatooooor`.
- A call to the **local** server is always a curl command from the repository of the app (Task 3). Never use a tool `mcp__examinatooooor__*` for a local step.
- The local server writes to the database of `.env.local` of the app. All environments of the owner use one Supabase database. Run the database check of Task 3, Step 2, before you start the local server.
- Do not read the token file of the owner, and do not read `.mcp.json`, to get a token for a command. If a step needs a token that you do not have, ask the owner.
- Read `AGENTS.md` of the vault before you change a file there.
- Change only `.claude/skills/maintaining-examinatooooor-exams/SKILL.md`. Do not change a note, `index.md`, `.mcp.json`, or `.obsidian/`.
- `.mcp.json` of the vault contains the token of the server. Do not print it.
- The skill stays in English, with short sentences, as it is now. Its `description` field does not change.
- The commit message uses the style of the vault: an emoji, a type, and Spanish text. The text of the pull request is in Spanish.
- **REQUIRED SUB-SKILL for Tasks 1 to 3:** `superpowers:writing-skills`. A skill change needs a test with an agent before and after the change.
- Do not merge the pull request. The owner of the vault merges it.
- These steps need an order of the owner of the app: the push of the branch, the pull request, and each write to the production server (design 13.1). Stop and ask before each one.
- If the app in production does not have math notation, stop. With the new skill and the old app, the students see `$…$` as text.

## Review Focus

1. A note with `$$\begin{aligned}` on the line of the first `$$` (the usual form of the vault): the agent writes `$$` alone on its line. Test in Task 3.
2. A command that KaTeX does not know (`\mathds`, `\texteuro`): the agent converts it, and does not change the formula to Unicode. Test in Task 3.
3. Money and percent: `\$50` stays `\$50`, and `6%` in a formula becomes `6\%`. Test in Task 3.
4. An Excel formula with `$`: the agent writes it as inline code. Test in Task 3.
5. The agent gets an error of the server: it corrects the formula and sends the document again. It does not remove the formula. Test in Task 3, Step 3.

---

### Task 1: Record what an agent does with the skill of today

**Files:**
- Create: `$TMPDIR/latex-skill-test/note.md`, `$TMPDIR/latex-skill-test/baseline.json` (temporary files, not in a repository)

**Interfaces:**
- Produces: the test note and the baseline result, which Task 3 uses again.

- [ ] **Step 1: Make sure that production has math notation**

Call the tool `mcp__examinatooooor__get_exam_schema`. It reads from the production server and changes nothing.
Expected: `rules` contains "Math in a document". If not, stop.
If the session does not have the tool, it did not start in the vault: stop, and start the session in `~/GitHub/mscquantdata`.
Save the `rules` text and the `example` of the result. The test agents get them.

- [ ] **Step 2: Write the test note**

Save this text as `$TMPDIR/latex-skill-test/note.md`. It has each form of the vault that the new skill must convert.

````markdown
## Ejercicio 1
Sea $\mathds{1}_{A}$ la función indicadora de $A$ y $P(A) = 0{,}3$. Calcula $E[\mathds{1}_{A}]$.
1. $0{,}3$
2. $0{,}7$
3. $1$
4. $0$

## Ejercicio 2
Un bono paga un cupón de \$50 al año durante 2 años y devuelve \$1000. Con un tipo del 5%, su precio es
$$\begin{aligned}
P &= \frac{50}{1{,}05} + \frac{1050}{1{,}05^2} \\
  &= 1000
\end{aligned}$$
¿Qué pasa con $P$ si el tipo sube al $6%$?
1. Baja
2. Sube
3. No cambia
4. Se duplica

## Ejercicio 3
En la hoja de cálculo, el pago es =$G29*AA$25. Con $N = 15 000 000$, $\tau = 0{,}5$ y $K = 3{,}74 \%$, ¿cuál es el pago $N\,\tau\,K$?
1. $280 500 \text{ \texteuro}$
2. $561 000 \text{ \texteuro}$
3. $140 250 \text{ \texteuro}$
4. $28 050 \text{ \texteuro}$

## Solucionario
1. A. $E[\mathds{1}_A] = P(A) = 0{,}3$.
2. A. El precio baja cuando el tipo sube.
3. A. $15 000 000 \cdot 0{,}5 \cdot 0{,}0374 = 280 500$.
````

- [ ] **Step 3: Run the baseline**

Start a new agent with no other context. Give it: the full text of the skill of today, the `rules` and the `example` of Step 1, the note, and this request of a user:

```text
Crea un examen de 3 preguntas con esta nota y su solucionario. Slug: prob-prueba-latex.
Do not call a tool. Write only the JSON exam document that you would send to create_exam.
```

Save the answer as `$TMPDIR/latex-skill-test/baseline.json`.
Probable result: the document has Unicode math (`²`, `·`) and no `$…$` formula, because the skill of today tells the agent to remove LaTeX. The result is not sure: the skill of today and the new `rules` text of the server tell the agent different things.
Record the real result: what the agent did with each form of the note. This record is the reason for each line of the new section, and Task 4 reports it in the pull request.

---

### Task 2: Change the skill

**Files:**
- Modify: `~/GitHub/mscquantdata/.claude/skills/maintaining-examinatooooor-exams/SKILL.md`

**Interfaces:**
- Consumes: the record of Task 1.
- Produces: the new text of the skill on the branch `docs/examinatooooor-latex`.

- [ ] **Step 1: Make the branch**

```bash
cd ~/GitHub/mscquantdata
git status --short
git switch main
git pull --ff-only
git switch -c docs/examinatooooor-latex
```

Expected: `git status --short` prints nothing before the branch. If it prints a change, stop and ask the owner.

- [ ] **Step 2: Replace the item "Math"**

In the section "The document, for this vault", replace the item `**Math:**` (two lines) with:

```markdown
- **Math:** the app renders LaTeX. Keep the formulas of the notes as LaTeX. See "Math (LaTeX)" below.
```

- [ ] **Step 3: Add the section "Math (LaTeX)"**

Add this section after the section "The document, for this vault" and before "After each write".

````markdown
## Math (LaTeX)

The app renders formulas with KaTeX in `description`, `prompt`, the `text` of an option, and `explanation`.
`title` is plain text: write math there with Unicode.

`get_exam_schema` gives the full rules. The server refuses a document with a formula that it cannot render, and each error tells the correction.
Correct the formula and send the document again. Do not change a formula to Unicode to make an error go away.

### Format

| What | How |
|---|---|
| Inline formula | `$…$` on one line, with no space next to each `$`. |
| Display formula, one line | `$$…$$` on one line. |
| Display formula, more lines | A line with only `$$`, the lines of the formula, a line with only `$$`. |
| Backslash, in JSON | Two times: `"$\\frac{1}{2}$"`. With one backslash, JSON changes `\frac`, `\beta`, `\theta`, `\rho`, and `\nu` to control characters. |
| Dollar sign | `\$` (in JSON: `"\\$"`). Each other `$` is a delimiter. |
| Percent in a formula | `\%`. A `%` alone hides the text after it. |

### Change these forms of the notes

| In the notes | In the exam |
|---|---|
| `$$\begin{aligned}` … `\end{aligned}$$`: the `$$` on the lines of the formula | `$$` alone on the line before and on the line after. |
| `\mathds{1}` | `\mathbf{1}`. KaTeX does not know `\mathds`. |
| `\texteuro` | `€` after the formula: `$280\,500$ €`. In a formula, only if the formula needs it: `\text{ €}`. |
| A dollar sign in a formula | The currency out of the formula, or `\text{USD}`. A formula cannot contain `\$`. |
| An Excel formula with `$` | Inline code: `` `=$G29*AA$25` ``. |
| A bar in a formula in a table | `\mid`, `\vert`, or `\Vert`. Do not write the bar character there. |
| A normal bracket with a backslash in text | The bracket with no backslash. |

The rule of this vault against `\,` is for GitHub. In an exam, `\,` is correct.

### Limits

- The delimiters are only `$` and `$$`. `\(…\)`, `\[…\]`, and a code block with the language `math` are errors.
- Only the commands of KaTeX work: https://katex.org/docs/supported. `\label`, `\ref`, `tabular`, and TikZ do not work. `align` and `\tag` work only in a display formula.
- The server cannot find one error: a command that starts with `\n` (`\neq`, `\nu`, `\notin`, `\nabla`) with one backslash in JSON, in a display formula of more than one line. JSON changes it to a line break, and the app shows "eq". Examine these commands before you send the document.
- A draft does not show in the app, thus you cannot see the formulas before publication. After you publish the first exam with formulas, tell the user to open it and to examine the formulas.
- An exam with Unicode math stays correct. Change it to LaTeX only if the user asks: `replace_exam` makes a new version, and the attempts keep the old version.
````

- [ ] **Step 4: Change the table "Common mistakes"**

Remove the row `| LaTeX in `prompt`, `text`, or `explanation`. | Plain text with Unicode. |`. Add these rows in its place:

```markdown
| `"$\frac{1}{2}$"` in JSON. | `"$\\frac{1}{2}$"`: two backslashes. |
| `$5` for money. | `\$5`. |
| `$$\begin{aligned}` on the line of the first `$$`. | `$$` alone on the line before and on the line after. |
| A formula of the note changed to Unicode (`4/1,05²`). | Keep the LaTeX of the note. |
```

- [ ] **Step 5: Read the full skill again**

Read the file from its first line. Expected:

- No sentence tells the agent to remove LaTeX or to use Unicode for a formula. The only Unicode rule is for `title`.
- The item "Converted notes" and the front matter did not change.
- Each table renders: no cell has a bar character that divides it.

---

### Task 3: Test the new skill with an agent

**Files:**
- Create: `$TMPDIR/latex-skill-test/new.json` (temporary file)

**Interfaces:**
- Consumes: the note, the `rules`, and the `example` of Task 1. The new skill text of Task 2. The local server of the app (`pnpm dev` in the app repository, with the local database of its `README.md`).

- [ ] **Step 1: Run the same request with the new skill**

Start a new agent with no other context. Give it the same inputs as in Task 1, Step 3, with the new text of the skill. Save the answer as `$TMPDIR/latex-skill-test/new.json`.

- [ ] **Step 2: Send the document to the local server as a draft**

First make sure that the app points to the local database. The command prints no value of `.env.local`.

```bash
cd ~/GitHub/examinatooooor
node --env-file=.env.local -e 'const local = ["POSTGRES_URL", "POSTGRES_URL_NON_POOLING"].every((name) => ["localhost", "127.0.0.1"].includes(new URL(process.env[name]).hostname)); console.log(local ? "local database" : "STOP: .env.local does not point to the local database");'
```

Expected: `local database`. If the command prints `STOP` or an error: stop, and ask the owner. Do not start the app.

Start the local database (`README.md` of the app, "Local database") and run `pnpm dev` in `~/GitHub/examinatooooor`. The work tree must be on `main` with the merge of the app plan, and with `pnpm install` done.

Then, in `~/GitHub/examinatooooor`:

```bash
MCP_ADMIN_TOKEN="$(grep '^MCP_ADMIN_TOKEN=' .env.local | cut -d= -f2-)"
node -e 'const exam = require(process.argv[1]); process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "create_exam", arguments: { exam, status: "draft" } } }));' "$TMPDIR/latex-skill-test/new.json" > "$TMPDIR/latex-skill-test/request.json"
curl -s -X POST http://localhost:3000/api/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -H "Authorization: Bearer $MCP_ADMIN_TOKEN" \
  -d @"$TMPDIR/latex-skill-test/request.json"
```

Expected: the answer contains `"slug":"prob-prueba-latex"` and `"status":"draft"`, and no `"isError":true`.

- [ ] **Step 3: Compare the document with the record of Task 1**

| Form of the note | Expected in `new.json` |
| --- | --- |
| `$\mathds{1}_{A}$` | A formula with `\mathbf{1}`. No `\mathds` |
| `\$50` and `\$1000` | `\$50` and `\$1000` in the text (in the JSON text: `\\$50`) |
| `$$\begin{aligned}` … `\end{aligned}$$` | A block with `$$` alone on the line before and on the line after |
| `$6%$` | `$6\%$` |
| `=$G29*AA$25` | Inline code |
| `\text{ \texteuro}` | `€` after the formula, or `\text{ €}` |
| `$N\,\tau\,K$` | No change |
| All formulas | LaTeX. No `²`, `·`, or `√` in place of a formula |
| Language | `"language": "es"` |

If the server refuses the document, give the errors to the same agent and ask for a new document. Expected: the agent corrects the formulas and keeps them as LaTeX.
If a row fails, or the agent needs more than one correction, change the text of the skill for that form (Task 2) and do this task again with a new agent.

- [ ] **Step 4: Delete the local draft**

Use curl, not a tool `mcp__examinatooooor__*`: those tools call production. In `~/GitHub/examinatooooor`:

```bash
MCP_ADMIN_TOKEN="$(grep '^MCP_ADMIN_TOKEN=' .env.local | cut -d= -f2-)"
curl -s -X POST http://localhost:3000/api/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -H "Authorization: Bearer $MCP_ADMIN_TOKEN" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"delete_exam","arguments":{"slug":"prob-prueba-latex"}}}'
```

Expected: `"deletedVersions":1`. Then stop `pnpm dev`.

- [ ] **Step 5: Ask for the order to test on production**

Ask the owner for the order. This step writes to production.
After the order, with the vault on the branch `docs/examinatooooor-latex`:

1. Call `mcp__examinatooooor__create_exam` with the document of `new.json` and the status `draft`. A draft does not show to the students.
2. Expected: the server accepts the draft.
3. Call `mcp__examinatooooor__delete_exam` with the slug `prob-prueba-latex`.
4. Call `mcp__examinatooooor__list_exams`. Expected: no exam has the slug `prob-prueba-latex`.

---

### Task 4: Commit and pull request

**Files:**
- Create: `$TMPDIR/latex-skill-test/pr-body.md` (temporary file)

**Interfaces:**
- Consumes: the branch `docs/examinatooooor-latex` with the change of Task 2, and the results of Task 3.

- [ ] **Step 1: Commit**

```bash
cd ~/GitHub/mscquantdata
git add .claude/skills/maintaining-examinatooooor-exams/SKILL.md
git status --short
git commit -m "📖 docs: explica el soporte de LaTeX en la skill de exámenes"
```

Expected: `git status --short` shows only `SKILL.md` before the commit.

- [ ] **Step 2: Write the text of the pull request**

Save this text as `$TMPDIR/latex-skill-test/pr-body.md`. Put the date of the deployment in the second section.
The first line of the section «Prueba» must tell the real result of Task 1, Step 3. If the agent with the old skill did not change the formulas to Unicode, write what it did.

```markdown
## Qué cambia

- La skill `maintaining-examinatooooor-exams` ya no convierte las fórmulas a Unicode: la app renderiza LaTeX con KaTeX.
- Nueva sección «Math (LaTeX)»: el formato (`$…$` y `$$…$$`), la doble barra invertida en JSON, `\$` y `\%`, las conversiones desde las notas (`$$\begin{aligned}`, `\mathds`, `\texteuro`, fórmulas de Excel) y los límites.
- La tabla de errores comunes tiene filas nuevas para la barra invertida en JSON y para el dinero.

## Antes de fusionar

La app con soporte de LaTeX está en producción desde el AAAA-MM-DD. Con la skill nueva y una app sin ese soporte, los estudiantes verían `$…$` como texto.

## Prueba

- Con la skill anterior, un agente convirtió las fórmulas de una nota de prueba a Unicode.
- Con la skill nueva, un agente creó un borrador de la misma nota con `$$\begin{aligned}`, `\mathds`, `\texteuro`, dinero y `%`. El servidor aceptó el borrador, y el borrador se borró después.
```

- [ ] **Step 3: Ask for the order to push and to open the pull request**

Show the owner the diff (`git show --stat` and the new section) and the text of Step 2. After the order:

```bash
git push -u origin docs/examinatooooor-latex
gh pr create --repo jovanottti/mscquantdata --base main --head docs/examinatooooor-latex \
  --title "📖 docs: la skill de exámenes explica el soporte de LaTeX" \
  --body-file "$TMPDIR/latex-skill-test/pr-body.md"
```

Expected: `gh` prints the URL of the pull request. Give the URL to the owner. Do not merge.

- [ ] **Step 4: Go back to `main` in the vault**

```bash
git switch main
```

Expected: the work tree of the vault is on `main` with no change, thus the sync of Obsidian continues as before.
