[note to claude before executing this plan: I caught a likely defect while writing — the wikilink-masking in ledger.js splitRow used a sentinel character that may not have survived to the file. Confirmed — the sentinel got stripped, leaving broken JS (replace(/\|/g '') deletes the pipe; replace(//g, ...) is an invalid empty regex).]

# Phase 1 Teaching Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the claude-tutor teaching layer — a deterministic spacing engine plus six teaching skills — on top of the Phase 0 vault, so Claude runs active-recall sessions, scores them objectively, and drives exam-anchored spaced review off the result.

**Architecture:** The driftable, deterministic logic (box-scheduling math; ledger parse/validate/render) lives in two small pure-function node modules (`lib/scheduler.js`, `lib/ledger.js`) with `node` unit tests — mirroring the existing `hooks/enforce-vault.js` + `tests/test-hook.js` precedent. Teaching *judgment* (running a session, grading an answer, generating a hypo) stays as prose `SKILL.md` files that invoke those modules via `node` for anything numeric or schema-bound. Ledger integrity is enforced by `lint` (full-file audit via `lib/ledger.js`) + a single grading rubric owned by `mark-my-answer` + per-skill evals — **not** by the guard hook (left unchanged). The `status` skill is rewritten to parse the new ledger by header name (a breaking migration that must land first).

**Tech Stack:** Node.js (CommonJS, no dependencies — `require`/`assert` only, matching Phase 0); Claude Code skills (`.claude/skills/<name>/SKILL.md`) + commands (`commands/<name>.md`); JSON eval harness (`evals/evals.json`).

**Spec:** `docs/specs/2026-05-31-phase1-teaching-layer-design.md`. Section references below (e.g. §3) point there.

**Reference materials cited by the skills:** `reference materials/active-recall-with-claude.md`, `active-recall-in-practice.md`, `irac-method.md`, `session-template.md`, `learning-science-evidence-base.md`.

---

## File Structure

**New node modules (deterministic core):**
- `lib/scheduler.js` — pure scheduling: `nextReview`, `applyGrade`, `prioritise`, date helpers + CLI. One responsibility: the box math (§3).
- `lib/ledger.js` — pure ledger I/O: `parseLedger`, `validateLedger`, `dueRows`, `renderLedger`, `upsertRow` + CLI. One responsibility: the §4 contract.
- `tests/test-scheduler.js`, `tests/test-ledger.js` — node test files (same `check()` harness as `tests/test-hook.js`).

**New skills (prose) + their commands:**
- `.claude/skills/mark-my-answer/SKILL.md` + `commands/mark-my-answer.md` — owns the grading rubric (§7).
- `.claude/skills/diagnostic/SKILL.md` + `commands/diagnostic.md` — seeds the ledger (§6).
- `.claude/skills/active-recall/SKILL.md` + `commands/active-recall.md` — Mode A (§6).
- `.claude/skills/deep-drill/SKILL.md` + `commands/deep-drill.md` — Mode B (§6).
- `.claude/skills/post-mortem/SKILL.md` + `commands/post-mortem.md` — Mode C (§6).
- `.claude/skills/hypo/SKILL.md` + `commands/hypo.md` — synthetic hypo generator (§8).

**Modified:**
- `.claude/skills/status/SKILL.md` + `commands/status.md` — Part B rewrite (§10, C1).
- `.claude/skills/lint/SKILL.md` + `commands/lint.md` — add Check 6: ledger audit (§10).
- `evals/evals.json` — trigger + functional evals for the 6 new skills + status migration + e2e.
- `CLAUDE.md` (project root) — add the 6 skills to the skill table; document `lib/` and `library/<subject>/practice/`.

**Conventions:** absolute vault path is `vault`. All dates ISO `YYYY-MM-DD`. Node modules use CommonJS and no external packages.

---

## Task 0: Initialise git (recommended)

The repo is not currently a git repository (Phase 0 was built without git), so the commit steps below are otherwise no-ops.

- [ ] **Step 1: Initialise git and make a baseline commit**

```bash
cd C:/Users/Archie/Projects/claude-tutor
git init
git add -A
git commit -m "chore: baseline before Phase 1 teaching layer"
```

If you (or the user) decline git, skip every "Commit" step in this plan and treat each task boundary as a manual checkpoint instead.

---

## Task 1: `lib/scheduler.js` — the box-scheduling math (§3)

**Files:**
- Create: `lib/scheduler.js`
- Test: `tests/test-scheduler.js`

- [ ] **Step 1: Write the failing test**

Create `tests/test-scheduler.js`:

```javascript
const assert = require('assert');
const S = require('../lib/scheduler.js');
let n = 0, pass = 0;
function check(name, got, want) {
  n++;
  try { assert.deepStrictEqual(got, want); pass++; }
  catch (e) { console.error('FAIL', name, '\n ', e.message); }
}

// --- date helpers ---
check('addDays', S.addDays('2026-06-01', 5), '2026-06-06');
check('daysBetween', S.daysBetween('2026-06-01', '2026-06-15'), 14);

// --- nextReview: normal exam-anchored, fraction of REMAINING time ---
// 30 days to exam, box 3 (0.30) -> 9 days
check('nextReview box3 mid', S.nextReview({box:3, last_tested:'2026-05-16', exam_date:'2026-06-15', today:'2026-05-16'}),
  {date:'2026-05-25', stale:false, final:false});
// box 0 (0.03) of 30 -> round(0.9)=1 -> floor 1 day
check('nextReview box0 floor', S.nextReview({box:0, last_tested:'2026-05-16', exam_date:'2026-06-15', today:'2026-05-16'}),
  {date:'2026-05-17', stale:false, final:false});

// --- nextReview: candidate on/after exam -> final pre-exam pass (exam-eve) ---
check('nextReview final pass', S.nextReview({box:4, last_tested:'2026-06-10', exam_date:'2026-06-15', today:'2026-06-10'}),
  {date:'2026-06-14', stale:false, final:true});

// --- nextReview: no exam date -> flat gap (4) ---
check('nextReview no exam', S.nextReview({box:2, last_tested:'2026-05-16', exam_date:'', today:'2026-05-16'}),
  {date:'2026-05-20', stale:false, final:false});

// --- nextReview: stale exam date (<= today) -> flat gap + stale flag ---
check('nextReview stale', S.nextReview({box:2, last_tested:'2026-06-20', exam_date:'2026-06-15', today:'2026-06-20'}),
  {date:'2026-06-24', stale:true, final:false});

// --- applyGrade ---
check('grade mastered', S.applyGrade({box:2, score:'mastered', confidence:3, shaky_run:0}),
  {box:3, shaky_run:0, lapses_delta:0, flags:[]});
check('grade missed normal', S.applyGrade({box:3, score:'missed', confidence:2, shaky_run:0}),
  {box:1, shaky_run:0, lapses_delta:1, flags:[]});
check('grade felt-sure-wrong', S.applyGrade({box:3, score:'missed', confidence:3, shaky_run:0}),
  {box:0, shaky_run:0, lapses_delta:1, flags:['weakest']});
check('grade shaky stays', S.applyGrade({box:2, score:'shaky', confidence:2, shaky_run:0}),
  {box:2, shaky_run:1, lapses_delta:0, flags:[]});
check('grade shaky-trap', S.applyGrade({box:2, score:'shaky', confidence:2, shaky_run:2}),
  {box:1, shaky_run:0, lapses_delta:1, flags:['deep-drill']});
check('grade missed floors at 0', S.applyGrade({box:1, score:'missed', confidence:1, shaky_run:0}),
  {box:0, shaky_run:0, lapses_delta:1, flags:[]});

// --- prioritise: ★ desc then box asc, cap applied ---
const due = [
  {topic:'A', star:'★', box:0}, {topic:'B', star:'★★★', box:3},
  {topic:'C', star:'★★★', box:1}, {topic:'D', star:'★★', box:0},
];
check('prioritise', S.prioritise(due, 2),
  {session:[{topic:'C', star:'★★★', box:1}, {topic:'B', star:'★★★', box:3}],
   overflow:[{topic:'D', star:'★★', box:0}, {topic:'A', star:'★', box:0}]});

console.log(`${pass}/${n} passed`);
process.exit(pass === n ? 0 : 1);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/test-scheduler.js`
Expected: throws `Cannot find module '../lib/scheduler.js'` (module not created yet).

- [ ] **Step 3: Write `lib/scheduler.js`**

```javascript
const FRACTION = { 0: 0.03, 1: 0.07, 2: 0.15, 3: 0.30, 4: 0.50 };
const CFG = { boxMax: 4, shakyTrap: 3, dailyCap: 8, missedStep: 2, flatGapDays: 4 };
const STAR_RANK = { '★★★': 3, '★★': 2, '★': 1, '': 0 };

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

// §3 scheduling. Returns { date, stale, final }.
function nextReview({ box, last_tested, exam_date, today }, cfg = CFG) {
  const lt = last_tested || today;
  const hasExam = exam_date && /^\d{4}-\d{2}-\d{2}$/.test(exam_date);
  const rem = hasExam ? daysBetween(today, exam_date) : null;
  if (!hasExam || rem <= 0) {
    return { date: addDays(lt, cfg.flatGapDays), stale: hasExam && rem <= 0, final: false };
  }
  const frac = FRACTION[box] != null ? FRACTION[box] : FRACTION[cfg.boxMax];
  const interval = Math.max(1, Math.round(rem * frac));
  const cand = addDays(lt, interval);
  if (daysBetween(cand, exam_date) <= 0) {
    return { date: addDays(exam_date, -1), stale: false, final: true };
  }
  return { date: cand, stale: false, final: false };
}

// §3 box moves. Returns { box, shaky_run, lapses_delta, flags }.
function applyGrade({ box, score, confidence, shaky_run = 0 }, cfg = CFG) {
  let b = box, sr = shaky_run, dl = 0; const flags = [];
  if (score === 'mastered') {
    b = Math.min(cfg.boxMax, box + 1); sr = 0;
  } else if (score === 'missed') {
    sr = 0; dl = 1;
    if (confidence === 3) { b = 0; flags.push('weakest'); }
    else { b = Math.max(0, box - cfg.missedStep); }
  } else if (score === 'shaky') {
    sr = shaky_run + 1;
    if (sr >= cfg.shakyTrap) { b = Math.max(0, box - 1); sr = 0; dl = 1; flags.push('deep-drill'); }
  }
  return { box: b, shaky_run: sr, lapses_delta: dl, flags };
}

// §3 daily cap. Order: ★ desc, then box asc. Returns { session, overflow }.
function prioritise(dueRows, cap = CFG.dailyCap) {
  const sorted = [...dueRows].sort((x, y) => {
    const s = (STAR_RANK[y.star] || 0) - (STAR_RANK[x.star] || 0);
    return s !== 0 ? s : Number(x.box) - Number(y.box);
  });
  return { session: sorted.slice(0, cap), overflow: sorted.slice(cap) };
}

module.exports = { FRACTION, CFG, addDays, daysBetween, nextReview, applyGrade, prioritise };

if (require.main === module) {
  const [cmd, json] = process.argv.slice(2);
  const arg = json ? JSON.parse(json) : {};
  if (cmd === 'next') process.stdout.write(JSON.stringify(nextReview(arg)));
  else if (cmd === 'grade') process.stdout.write(JSON.stringify(applyGrade(arg)));
  else if (cmd === 'prioritise') process.stdout.write(JSON.stringify(prioritise(arg.rows, arg.cap)));
  else { process.stderr.write('usage: scheduler.js next|grade|prioritise <json>'); process.exit(1); }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/test-scheduler.js`
Expected: `15/15 passed`, exit 0.

- [ ] **Step 5: Commit**

```bash
git add lib/scheduler.js tests/test-scheduler.js
git commit -m "feat(scheduler): exam-anchored box scheduling with tests"
```

---

## Task 2: `lib/ledger.js` — ledger parse / validate / render (§4)

**Files:**
- Create: `lib/ledger.js`
- Test: `tests/test-ledger.js`

- [ ] **Step 1: Write the failing test**

Create `tests/test-ledger.js`:

```javascript
const assert = require('assert');
const L = require('../lib/ledger.js');
let n = 0, pass = 0;
function check(name, got, want) {
  n++;
  try { assert.deepStrictEqual(got, want); pass++; }
  catch (e) { console.error('FAIL', name, '\n ', e.message); }
}

const SAMPLE = `---
subject: evidence
exam_date: 2026-06-15
updated: 2026-05-31
---

| topic | box | last_tested | next_review | last_score | confidence | shaky_run | lapses | first_seen | star | weak_point | page |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Hearsay | 2 | 2026-05-29 | 2026-06-02 | shaky | 2 | 1 | 0 | 2026-05-20 | ★★★ | s59 | [[hearsay|Hearsay rule]] |
| Relevance | 0 | 2026-05-30 | 2026-05-30 | missed | 1 | 0 | 1 | 2026-05-25 | ★★ |  | [[relevance]] |
`;

const parsed = L.parseLedger(SAMPLE);
check('frontmatter', parsed.frontmatter, { subject: 'evidence', exam_date: '2026-06-15', updated: '2026-05-31' });
check('row count', parsed.rows.length, 2);
// aliased wikilink with internal | must NOT break columns
check('aliased page cell', parsed.rows[0].page, '[[hearsay|Hearsay rule]]');
check('row field', parsed.rows[0].box, '2');

// dueRows: next_review <= today
check('dueRows', L.dueRows(parsed, '2026-05-31').map(r => r.topic), ['Relevance']);

// validate clean
check('validate clean', L.validateLedger(parsed, '2026-05-31'), []);

// validate catches bad box + stale exam + bad score
const bad = L.parseLedger(`---
subject: x
exam_date: 2026-05-01
updated: 2026-05-31
---

| topic | box | last_tested | next_review | last_score | confidence | shaky_run | lapses | first_seen | star | weak_point | page |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bad | 9 | 2026-05-29 | 2026-06-02 | great | 5 | 0 | 0 | 2026-05-20 | ★ |  |  |
`);
const issues = L.validateLedger(bad, '2026-05-31');
check('validate stale exam', issues.some(s => s.includes('stale')), true);
check('validate bad box', issues.some(s => s.includes('box')), true);
check('validate bad score', issues.some(s => s.includes('last_score')), true);
check('validate bad confidence', issues.some(s => s.includes('confidence')), true);

// upsertRow + renderLedger round-trips through parseLedger
let p2 = L.upsertRow(parsed, { topic: 'Hearsay', box: '3', last_score: 'mastered' });
const rendered = L.renderLedger(p2.frontmatter, p2.rows);
const reparsed = L.parseLedger(rendered);
check('upsert updated box', reparsed.rows.find(r => r.topic === 'Hearsay').box, '3');
check('upsert preserved page', reparsed.rows.find(r => r.topic === 'Hearsay').page, '[[hearsay|Hearsay rule]]');
check('render row count', reparsed.rows.length, 2);

console.log(`${pass}/${n} passed`);
process.exit(pass === n ? 0 : 1);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/test-ledger.js`
Expected: throws `Cannot find module '../lib/ledger.js'`.

- [ ] **Step 3: Write `lib/ledger.js`**

```javascript
const COLUMNS = ['topic', 'box', 'last_tested', 'next_review', 'last_score',
  'confidence', 'shaky_run', 'lapses', 'first_seen', 'star', 'weak_point', 'page'];
const SCORES = ['mastered', 'shaky', 'missed'];
const STARS = ['★', '★★', '★★★', ''];
const isISO = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  const fm = {};
  if (m) for (const line of m[1].split('\n')) {
    const mm = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (mm) fm[mm[1]] = mm[2].trim();
  }
  return fm;
}

// Split a markdown table row on |, but protect | inside [[wikilink|alias]].
function splitRow(line) {
  const masked = line.replace(/[[(.*?)]]/g, m => m.replace(/|/g, String.fromCharCode(0)));
  return masked.split('|').slice(1, -1).map(c => c.replace(/ /g, '|').trim());
}

function parseLedger(text) {
  const frontmatter = parseFrontmatter(text);
  const lines = text.split('\n').filter(l => l.trim().startsWith('|'));
  if (lines.length < 2) return { frontmatter, headers: [], rows: [] };
  const headers = splitRow(lines[0]);
  const rows = [];
  for (let i = 2; i < lines.length; i++) {            // line 1 is the |---| separator
    const cells = splitRow(lines[i]);
    if (cells.length !== headers.length) { rows.push({ __malformed: true, raw: lines[i] }); continue; }
    const row = {}; headers.forEach((h, j) => row[h] = cells[j]); rows.push(row);
  }
  return { frontmatter, headers, rows };
}

function validateLedger(parsed, today) {
  const issues = [];
  const missing = COLUMNS.filter(h => !parsed.headers.includes(h));
  if (missing.length) issues.push(`ledger missing columns: ${missing.join(', ')}`);
  const ed = parsed.frontmatter.exam_date;
  if (ed && isISO(ed) && ed <= today) issues.push(`exam_date ${ed} is stale (on/before ${today})`);
  parsed.rows.forEach((r, i) => {
    const id = r.topic || `row ${i + 1}`;
    if (r.__malformed) { issues.push(`${id}: malformed row (column count)`); return; }
    const box = Number(r.box);
    if (!Number.isInteger(box) || box < 0 || box > 4) issues.push(`${id}: box "${r.box}" out of 0–4`);
    if (![1, 2, 3].includes(Number(r.confidence))) issues.push(`${id}: confidence "${r.confidence}" not 1–3`);
    if (!SCORES.includes(r.last_score)) issues.push(`${id}: last_score "${r.last_score}" invalid`);
    for (const f of ['last_tested', 'next_review', 'first_seen'])
      if (!isISO(r[f])) issues.push(`${id}: ${f} "${r[f]}" not ISO date`);
    for (const f of ['shaky_run', 'lapses']) {
      const v = Number(r[f]);
      if (!Number.isInteger(v) || v < 0) issues.push(`${id}: ${f} "${r[f]}" not a non-negative integer`);
    }
    if (!STARS.includes(r.star)) issues.push(`${id}: star "${r.star}" invalid`);
  });
  return issues;
}

function dueRows(parsed, today) {
  return parsed.rows.filter(r => !r.__malformed && isISO(r.next_review) && r.next_review <= today);
}

function renderLedger(frontmatter, rows) {
  const fm = `---\nsubject: ${frontmatter.subject || ''}\n` +
    `exam_date: ${frontmatter.exam_date || ''}\nupdated: ${frontmatter.updated || ''}\n---\n`;
  const head = '| ' + COLUMNS.join(' | ') + ' |';
  const sep = '|' + COLUMNS.map(() => '---').join('|') + '|';
  const body = rows.filter(r => !r.__malformed)
    .map(r => '| ' + COLUMNS.map(h => (r[h] != null ? r[h] : '')).join(' | ') + ' |').join('\n');
  return `${fm}\n${head}\n${sep}\n${body}\n`;
}

function upsertRow(parsed, row) {
  const i = parsed.rows.findIndex(r => !r.__malformed && r.topic === row.topic);
  if (i >= 0) parsed.rows[i] = { ...parsed.rows[i], ...row };
  else parsed.rows.push(row);
  return parsed;
}

module.exports = { COLUMNS, parseLedger, validateLedger, dueRows, renderLedger, upsertRow };

if (require.main === module) {
  const fs = require('fs');
  const [cmd, path, today] = process.argv.slice(2);
  const parsed = parseLedger(fs.readFileSync(path, 'utf8'));
  if (cmd === 'due') process.stdout.write(JSON.stringify(dueRows(parsed, today)));
  else if (cmd === 'validate') process.stdout.write(JSON.stringify(validateLedger(parsed, today)));
  else { process.stderr.write('usage: ledger.js due|validate <path> <today>'); process.exit(1); }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/test-ledger.js`
Expected: `13/13 passed`, exit 0.

- [ ] **Step 5: Commit**

```bash
git add lib/ledger.js tests/test-ledger.js
git commit -m "feat(ledger): contract-aware parse/validate/render with tests"
```

---

## Task 3: Rewrite `status` Part B (breaking migration — §10, C1)

**Files:**
- Modify: `.claude/skills/status/SKILL.md` (Part B, lines 37–71)
- Modify: `commands/status.md` (allowed-tools)

- [ ] **Step 1: Replace Part B in `.claude/skills/status/SKILL.md`**

Replace the entire `## Part B — Due Reviews ...` section (from the `## Part B` header through the `---` before `## Part C`) with:

````markdown
## Part B — Due Reviews (from each `vault/history/<subject>/ledger.md`)

The ledger schema is the Phase 1 contract (12 columns: `topic | box | last_tested | next_review | last_score | confidence | shaky_run | lapses | first_seen | star | weak_point | page`). **Do not parse the table by hand** — use the deterministic helper so column order never matters.

### Finding ledgers

```bash
find vault/history -name "ledger.md" -type f
```

If `history/` does not exist or nothing is returned: report **"No history yet — no subjects have been studied."** and skip to Part C. Do not error.

### Computing due rows (per ledger)

For each `ledger.md` found, run (substitute the real path and today's `currentDate`):

```bash
node lib/ledger.js due "<ledger-path>" "<today>"
```

This prints a JSON array of the due rows (those with `next_review <= today`). Then determine the at-capacity session ordering:

```bash
node lib/scheduler.js prioritise '{"rows":<due-json>,"cap":8}'
```

This returns `{session, overflow}` — `session` is what to study today (≤ 8, ordered ★ desc then box asc), `overflow` rolls to the next day.

### Reporting per subject

```
### Evidence  (exam 2026-06-15)
Due today (3) — session order:
| Topic | Box | Next Review | ★ | Weak Point | Flags |
|---|---|---|---|---|---|
| Hearsay rule | 0 | 2026-05-28 | ★★★ | Exception categories | weakest |
| Tendency | 1 | 2026-05-30 | ★★★ | s97 threshold | deep-drill |
...
(+2 more rolled to tomorrow)
```

- A row carries a **flag** if `weak_point` notes it or `box=0` after a felt-sure-wrong, or `lapses` rose from the shaky-trap — surface "deep-drill" for any topic the engine flagged for escalation (a row at `box 0` with `shaky_run` reset and `lapses > 0`).
- If a subject has no due rows: "No reviews due for <subject>."
- If `node ... ledger.js due` prints `[]` because the table is empty: "Ledger found but no entries yet for <subject>."

### Stale exam anchor

Also run once per ledger:

```bash
node lib/ledger.js validate "<ledger-path>" "<today>"
```

If the returned issues array contains a `stale` message, surface a warning: **"⚠ <subject> exam_date is stale — set a current exam_date or the schedule is using the flat fallback."** Do not block; just warn.
````

- [ ] **Step 2: Update `commands/status.md` allowed-tools**

Change the `allowed-tools` line in `commands/status.md` to:

```
allowed-tools: Read, Glob, Grep, Bash(find *), Bash(node *)
```

- [ ] **Step 3: Verify against a fixture**

Create a throwaway ledger and confirm `status` surfaces the due row that the old positional parser would have missed.

```bash
mkdir -p vault/history/evidence
node lib/ledger.js due tests/fixtures/ledger-sample.md 2026-05-31
```

First create the fixture `tests/fixtures/ledger-sample.md` with the SAMPLE content from Task 2 Step 1.
Expected: JSON array containing the `Relevance` row (its `next_review` 2026-05-30 ≤ 2026-05-31), not `Hearsay`.

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/status/SKILL.md commands/status.md tests/fixtures/ledger-sample.md
git commit -m "feat(status): parse Phase 1 ledger by header via lib/ledger.js (breaking migration)"
```

---

## Task 4: Extend `lint` with Check 6 — ledger audit (§10)

**Files:**
- Modify: `.claude/skills/lint/SKILL.md` (add Check 6; update Output Format)
- Modify: `commands/lint.md` (allowed-tools)

- [ ] **Step 1: Add Check 6 to `.claude/skills/lint/SKILL.md`**

Insert before `## Output Format`:

````markdown
## Check 6: Ledger Contract & Schedule Health

Every `vault/history/<subject>/ledger.md` must satisfy the Phase 1 contract (spec §4). Use the deterministic validator — do not eyeball the table.

**How to check:**
- `find vault/history -name "ledger.md" -type f`
- For each ledger, run:
  ```bash
  node lib/ledger.js validate "<ledger-path>" "<today>"
  ```
  where `<today>` is the `currentDate` from context. The command prints a JSON array of issue strings (empty array = clean).
- Report every issue string verbatim, attributed to its ledger.

**What it catches:** missing/renamed columns, `box` outside 0–4, `confidence` not 1–3, invalid `last_score`, non-ISO dates, negative `shaky_run`/`lapses`, malformed rows (wrong column count), and a stale `exam_date` (on/before today).

**Generated practice pages:** pages under `vault/library/<subject>/practice/` carry `provenance: generated`. Exclude them from Check 2 (orphans) and Check 5 (resource pointer pages) — they are synthetic and are never cited as authoritative.

**Report format:**
```
- vault/history/evidence/ledger.md — Hearsay: box "9" out of 0–4
- vault/history/evidence/ledger.md — exam_date 2026-05-01 is stale (on/before 2026-05-31)
```
````

Also add to the Output Format report block, after the "Resources Missing a Pointer Page" section:

```markdown
### Ledger Contract & Schedule Health (N found)
- vault/history/evidence/ledger.md — Hearsay: box "9" out of 0–4
```

And update the scope note at the top of the skill to mention ledger contract auditing.

- [ ] **Step 2: Update `commands/lint.md` allowed-tools**

Ensure the `allowed-tools` line includes `Bash(find *)` and `Bash(node *)`:

```
allowed-tools: Read, Glob, Grep, Bash(find *), Bash(node *)
```

- [ ] **Step 3: Verify against a fixture**

Create `tests/fixtures/ledger-bad.md` with the `bad` ledger content from Task 2 Step 1, then:

```bash
node lib/ledger.js validate tests/fixtures/ledger-bad.md 2026-05-31
```

Expected: JSON array containing issues mentioning `box`, `last_score`, `confidence`, and `stale`.

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/lint/SKILL.md commands/lint.md tests/fixtures/ledger-bad.md
git commit -m "feat(lint): add ledger contract audit (Check 6) via lib/ledger.js"
```

---

## Task 5: `mark-my-answer` skill — the grading authority (§7)

**Files:**
- Create: `.claude/skills/mark-my-answer/SKILL.md`
- Create: `commands/mark-my-answer.md`

- [ ] **Step 1: Write `.claude/skills/mark-my-answer/SKILL.md`**

```markdown
---
name: mark-my-answer
description: >
  Score a single study answer objectively against a model rule/IRAC and return one of
  {mastered, shaky, missed} plus the student's 1–3 confidence. This skill OWNS the grading
  rubric for the whole teaching layer — the active-recall, deep-drill, and post-mortem
  skills route grading through this rubric. Triggers on: "rate my answer", "mark my answer",
  "score this", "how did I do", "grade my IRAC".
---

# Mark My Answer — The Grading Authority

This skill is the single home of the `{mastered, shaky, missed}` vocabulary (spec §7). Grading is **objective-first**: drive the outcome off whether the student produced the rule/IRAC correctly and unaided, not off how confident they felt. Confidence is a secondary cross-check (`active-recall-with-claude.md`; `learning-science-evidence-base.md`).

## Inputs

- The student's answer (their recall / IRAC attempt).
- The model rule or model IRAC skeleton for the topic (from the session, the past paper, or a `hypo` page). If you do not have a model to score against, anchor the rule statement first — do **not** invent a citation (see verify-gate below).

## The rubric — return exactly one grade

| Grade | Criteria |
|---|---|
| `mastered` | Rule/IRAC produced **unaided, fast, and complete** — all material elements present, correct, in structure. |
| `shaky` | **Correct but slow, incomplete, or needed a prompt** — right direction, missing an element, or only got there after a nudge. |
| `missed` | **Wrong, or only correct after being told** the answer. |

Then record the student's stated confidence as `1`, `2`, or `3`. If the student does not volunteer it, ask once: "Confidence 1–3?".

## Output

Return a compact verdict the calling skill can write to the ledger:

```
GRADE: shaky   CONFIDENCE: 2
Missed: did not name the s59 first-hand exception; rule statement otherwise sound.
```

The `Missed:`/weak-point line becomes the ledger `weak_point` and the session-summary miss note.

## Verify-gate (spec §11)

Any case name or statute section you cite while explaining the model answer must resolve to a file in `vault/resources/<subject>/statutes-cases/` (confirm by Glob/Grep). If you cannot confirm it, mark it `^[unverified]` and do not present it as authoritative. Never assert a citation from memory.

## What this skill does NOT do

It does not move the box, write the ledger, or run a session — it only grades. The calling skill takes `GRADE` + `CONFIDENCE` and feeds them to `lib/scheduler.js` (`applyGrade`) and `lib/ledger.js` (`upsertRow`). When invoked standalone ("rate my answer"), report the verdict and stop.
```

- [ ] **Step 2: Write `commands/mark-my-answer.md`**

```markdown
---
description: Score one answer against a model rule/IRAC → {mastered, shaky, missed} + confidence (the grading authority)
argument-hint: "[optional: the topic or paste your answer]"
allowed-tools: Read, Glob, Grep
---

Follow the `mark-my-answer` skill.
```

- [ ] **Step 3: Verify trigger + behaviour**

Manually: invoke `/mark-my-answer` with a sample answer + model rule; confirm it returns exactly one of `{mastered, shaky, missed}` + a confidence and does not move any box or write a file.

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/mark-my-answer/ commands/mark-my-answer.md
git commit -m "feat(mark-my-answer): grading authority skill (objective 3-outcome rubric)"
```

---

## Task 6: `diagnostic` skill — seed the ledger (§6, S1)

**Files:**
- Create: `.claude/skills/diagnostic/SKILL.md`
- Create: `commands/diagnostic.md`

- [ ] **Step 1: Write `.claude/skills/diagnostic/SKILL.md`**

````markdown
---
name: diagnostic
description: >
  Build a subject's study baseline — a "session 0" that cold-rates each topic to SEED the
  ledger before any spaced drilling. Use when the user says "baseline for <unit>",
  "session 0 for <unit>", "diagnose where I'm at in <unit>", "set up evidence for study",
  or starts a new subject with no ledger rows yet. Creates the ledger; does not run a
  spaced session.
---

# Diagnostic — Seed the Ledger (Session 0)

Goal: produce `vault/history/<subject>/ledger.md` populated with one row per topic, each cold-rated so the spacing engine has a starting point (spec §6). This is the only skill that creates topics; the session skills only update them.

## Step 1 — Confirm the subject and exam date

Ask for the unit and its `exam_date` (ISO `YYYY-MM-DD`); if the user does not know it yet, leave `exam_date` empty (the engine uses the flat-gap fallback). Record both in the ledger frontmatter.

## Step 2 — Build the topic list

Source topics from (in priority order): past papers in `vault/resources/<subject>/past-papers/`, the unit roadmap/notebook in `vault/resources/<subject>/notebooks/`, and `vault/library/<subject>/` pages. Tag each topic with a past-paper frequency star: `★★★` (frequent) / `★★` / `★` (rare). Each topic maps to its library page via `[[wikilink]]` in the `page` column when one exists.

Do **not** read exam notebooks to *teach* during the session — here you are only enumerating the topic list and judging recall (`active-recall-with-claude.md`).

## Step 3 — Cold-rate each topic

For each topic, run a 60–90s cold blurt (the student says everything they recall, no notes). Grade each via the **mark-my-answer** rubric (`{mastered, shaky, missed}`) and record confidence 1–3.

## Step 4 — Set the initial box (cold grade → box)

| Cold grade | Initial box |
|---|---|
| `missed` | 0 |
| `shaky` | 1 |
| `mastered` | 2 |

Even a `mastered` cold topic starts at box 2 (never higher) — it still needs at least one pre-exam pass. For each row set `first_seen = today`, `last_tested = today`, `shaky_run = 0`, `lapses = 0`.

## Step 5 — Compute next_review and write the ledger

For each row, compute the first review date deterministically:

```bash
node lib/scheduler.js next '{"box":<box>,"last_tested":"<today>","exam_date":"<exam_date>","today":"<today>"}'
```

Take `.date` as `next_review`. Build the full ledger text. Render it deterministically rather than hand-formatting — assemble the rows and produce the file via the contract columns (`lib/ledger.js` `COLUMNS` order). Write `vault/history/<subject>/ledger.md`.

## Step 6 — Write the session summary

Write `vault/history/<subject>/sessions/<today>-diagnostic.md` (spec §5): frontmatter (`subject`, `type: diagnostic`, `date`, `duration_min`) + topics cold-rated with outcome+confidence, and the list of `missed`/`shaky` topics as carryover.

## Verify-gate

Any citation you state must resolve to `vault/resources/<subject>/statutes-cases/` or be marked `^[unverified]` (spec §11).
````

- [ ] **Step 2: Write `commands/diagnostic.md`**

```markdown
---
description: Session 0 — cold-rate a subject's topics to seed the ledger (sets initial box + first next_review)
argument-hint: "<unit> (e.g. evidence)"
allowed-tools: Read, Glob, Grep, Bash(find *), Bash(node *), Write
---

Follow the `diagnostic` skill.
```

- [ ] **Step 3: Verify**

Run `/diagnostic evidence` against a vault with at least one library/evidence page; confirm it writes a 12-column `ledger.md` whose rows pass `node lib/ledger.js validate`, with non-empty `next_review`, and a `<date>-diagnostic.md` session file.

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/diagnostic/ commands/diagnostic.md
git commit -m "feat(diagnostic): session-0 ledger seeding with cold-grade→box mapping"
```

---

## Task 7: `active-recall` skill — Mode A mixed deck (§6)

**Files:**
- Create: `.claude/skills/active-recall/SKILL.md`
- Create: `commands/active-recall.md`

- [ ] **Step 1: Write `.claude/skills/active-recall/SKILL.md`**

````markdown
---
name: active-recall
description: >
  Run the default daily active-recall study session (Mode A — mixed deck) for a unit:
  pull the due topics from the ledger, interleave them, drill with the five AR modalities,
  grade objectively, and update the ledger + write a session summary. Triggers on:
  "ready for <unit> AR", "active recall for <unit>", "drill me on <unit>", "let's study
  <unit>", "run my <unit> session".
---

# Active Recall — Mode A (Mixed Deck)

Method authority: `active-recall-with-claude.md` and `active-recall-in-practice.md`. Testing dominates the session (≥50% retrieval, not reading); interleave topics rather than blocking; poke holes (desirable difficulty). Do not read the exam notebook to teach — the session tests recall (spec §2).

## Step 1 — Build today's deck

```bash
find vault/history/<unit> -name "ledger.md"
node lib/ledger.js due "<ledger-path>" "<today>"
node lib/scheduler.js prioritise '{"rows":<due-json>,"cap":8}'
```

Drill the `session` set (≤ 8, ordered ★ desc then box asc). Mention the `overflow` count at the end. If `due` is empty: tell the user nothing is due today and offer a `deep-drill` on their lowest-box topic instead.

## Step 2 — Warm-up

Cold blurt on any topic that was `missed`/`shaky` last session (read the most recent `sessions/` carryover) plus one fresh due topic.

## Step 3 — Interleaved drill loop (per topic)

Cycle the five modalities across topics (don't finish one topic before starting the next — interleave): cold blurt → cued recall (case↔holding, rule↔elements) → rule drilling with hole-poking → Feynman teach-back → mini-hypo issue-spotting. If a topic has no past-paper hypo to hand, invoke the **hypo** skill to generate one.

## Step 4 — Grade every meaningful answer

Grade through the **mark-my-answer** rubric (`{mastered, shaky, missed}` + confidence 1–3). Do not invent your own scale.

## Step 5 — Update the ledger (deterministic)

For each drilled topic, compute the box move and next review:

```bash
node lib/scheduler.js grade '{"box":<box>,"score":"<grade>","confidence":<c>,"shaky_run":<sr>}'
node lib/scheduler.js next '{"box":<new-box>,"last_tested":"<today>","exam_date":"<exam_date>","today":"<today>"}'
```

Set `last_tested=today`, `last_score=<grade>`, `confidence=<c>`, `box`/`shaky_run` from `grade`, `lapses += lapses_delta`, `next_review` from `next`. If `grade.flags` contains `deep-drill`, note the topic for escalation; if `weakest`, set the `weak_point` accordingly. Re-render the whole ledger via the contract columns and Write it. Update the `updated:` frontmatter date.

## Step 6 — Session summary

Write `vault/history/<unit>/sessions/<today>-ar.md` (spec §5): topics drilled with outcome+confidence+highest difficulty band, misses/weak points, and the carryover list (anything `missed`/`shaky`, plus any `confidence=3 ∧ missed`).

## Mid-session controls (spec §9)

`harder` · `easier` · `drill me more on this` · `move on` · `rate my answer` · `switch to <modality>`. Difficulty bands: foundational / standard / hard. Auto-nudge **within this session only**: step difficulty up after ~2 consecutive `mastered` on an item, down after a `missed`. Difficulty changes the questions only — never the box.

## Verify-gate

Any case/section in a question or model answer must resolve to `vault/resources/<unit>/statutes-cases/` or be marked `^[unverified]` (spec §11).
````

- [ ] **Step 2: Write `commands/active-recall.md`**

```markdown
---
description: Daily mixed-deck active-recall session — drills due topics, grades objectively, updates ledger + writes summary
argument-hint: "<unit> (e.g. evidence)"
allowed-tools: Read, Glob, Grep, Bash(find *), Bash(node *), Write, Edit
---

Follow the `active-recall` skill.
```

- [ ] **Step 3: Verify**

With a seeded ledger containing a due row, run `/active-recall evidence`; grade one topic `mastered` and confirm its box rose and `next_review` moved out (cross-check with `node lib/ledger.js validate`), and that a `<date>-ar.md` summary was written.

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/active-recall/ commands/active-recall.md
git commit -m "feat(active-recall): Mode A mixed-deck session with deterministic ledger updates"
```

---

## Task 8: `deep-drill` skill — Mode B single topic (§6)

**Files:**
- Create: `.claude/skills/deep-drill/SKILL.md`
- Create: `commands/deep-drill.md`

- [ ] **Step 1: Write `.claude/skills/deep-drill/SKILL.md`**

````markdown
---
name: deep-drill
description: >
  Run a single-topic deep-drill session (Mode B) on one weak doctrine — applies all five
  AR modalities to one topic in sequence, grades objectively, updates that ledger row, and
  writes a session summary. Triggers on: "deep drill on <topic>", "drill <topic> hard",
  "I'm weak on <topic>", "focus session on <topic>", or when active-recall/status flags a
  topic for escalation (shaky-trap).
---

# Deep Drill — Mode B (Single Topic)

Whole session on one doctrine, applying all five modalities in sequence (cold blurt → cued recall → rule drilling → Feynman teach-back → mini-hypo). Method authority: `active-recall-with-claude.md`. This is the escalation target for topics the engine flags `deep-drill` (shaky-trap, spec §3).

## Step 1 — Locate the topic row

```bash
find vault/history/<unit> -name "ledger.md"
```

Read the row for `<topic>` (box, shaky_run, lapses, weak_point, page). If no ledger row exists, tell the user to run `/diagnostic <unit>` first or offer to add the single row.

## Step 2 — Drill all five modalities on the one topic

Escalate difficulty across the sequence (foundational → standard → hard). Pull or generate hypos via the **hypo** skill targeting this topic. Poke holes at every step.

## Step 3 — Grade + update the row

Grade each meaningful answer via **mark-my-answer**. Take the *final, hardest* unaided performance as the topic's session grade. Update the row deterministically:

```bash
node lib/scheduler.js grade '{"box":<box>,"score":"<grade>","confidence":<c>,"shaky_run":<sr>}'
node lib/scheduler.js next '{"box":<new-box>,"last_tested":"<today>","exam_date":"<exam_date>","today":"<today>"}'
```

Set `last_tested=today`, `last_score`, `confidence`, `box`/`shaky_run`, `lapses += lapses_delta`, `next_review`. Re-render and Write the ledger; update `updated:`.

## Step 4 — Session summary

Write `vault/history/<unit>/sessions/<today>-deep-drill.md` (spec §5): the topic, the modality sequence, outcome+confidence, what was missed, and whether it's now off the escalation list.

## Mid-session controls & verify-gate

Same as `active-recall` (spec §9, §11): `harder`/`easier`/`move on`/`rate my answer`/`switch to <modality>`; auto-nudge within-session only; difficulty never touches the box; all citations resolve to `resources/` or are marked `^[unverified]`.
````

- [ ] **Step 2: Write `commands/deep-drill.md`**

```markdown
---
description: Single-topic deep-drill (Mode B) — all five modalities on one doctrine; updates its ledger row + summary
argument-hint: "<topic> [in <unit>]"
allowed-tools: Read, Glob, Grep, Bash(find *), Bash(node *), Write, Edit
---

Follow the `deep-drill` skill.
```

- [ ] **Step 3: Verify**

Run `/deep-drill hearsay in evidence` against a seeded ledger; confirm only the `Hearsay` row changes, it validates, and a `<date>-deep-drill.md` summary is written.

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/deep-drill/ commands/deep-drill.md
git commit -m "feat(deep-drill): Mode B single-topic session"
```

---

## Task 9: `post-mortem` skill — Mode C past-paper walkthrough (§6)

**Files:**
- Create: `.claude/skills/post-mortem/SKILL.md`
- Create: `commands/post-mortem.md`

- [ ] **Step 1: Write `.claude/skills/post-mortem/SKILL.md`**

````markdown
---
name: post-mortem
description: >
  Run a past-paper post-mortem (Mode C) — walk a real past paper question by question,
  compare the student's answer to the model elements/cases, grade objectively, and update
  the ledger rows for the topics the paper tested. Triggers on: "post-mortem <unit> paper",
  "go through my <unit> exam", "review the past paper", "mark my practice exam".
---

# Post-Mortem — Mode C (Past-Paper Walkthrough)

Highest-leverage session right after a timed past paper. Method authority: `active-recall-with-claude.md`, `irac-method.md`.

## Step 1 — Load the paper

```bash
find vault/resources/<unit>/past-papers -type f
```

Read the chosen past paper from `vault/resources/<unit>/past-papers/` (authoritative, verbatim). This is the one session that reads a resource document directly, because it is reviewing a *completed* attempt, not testing cold recall.

## Step 2 — Walk question by question

For each question: ask what the student wrote, compare to the model IRAC elements/cases, surface what was missed. Grade each question's topic via **mark-my-answer**.

## Step 3 — Map questions → ledger topics → update

Each question maps to one or more ledger topics. For each affected topic, update its row deterministically (same two `scheduler.js` calls as `active-recall` Step 5): `grade` then `next`, set `last_tested=today`, `last_score`, `confidence`, `box`/`shaky_run`, `lapses += lapses_delta`, `next_review`. Re-render and Write the ledger; update `updated:`.

## Step 4 — Session summary

Write `vault/history/<unit>/sessions/<today>-postmortem.md` (spec §5): the paper reference, per-question outcome+confidence, misses, and carryover.

## Verify-gate

Citations in your model comparison must resolve to `vault/resources/<unit>/statutes-cases/` or be marked `^[unverified]` (spec §11) — even though you are reading the paper, do not assert case/section authority you cannot confirm.
````

- [ ] **Step 2: Write `commands/post-mortem.md`**

```markdown
---
description: Past-paper post-mortem (Mode C) — walk a real paper Q-by-Q, grade, update the tested topics' ledger rows
argument-hint: "<unit> [paper name]"
allowed-tools: Read, Glob, Grep, Bash(find *), Bash(node *), Write, Edit
---

Follow the `post-mortem` skill.
```

- [ ] **Step 3: Verify**

With a past paper in `resources/evidence/past-papers/` and a seeded ledger, run `/post-mortem evidence`; confirm the tested topics' rows update and validate, and a `<date>-postmortem.md` summary is written.

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/post-mortem/ commands/post-mortem.md
git commit -m "feat(post-mortem): Mode C past-paper walkthrough"
```

---

## Task 10: `hypo` skill — synthetic exam hypo generator (§8)

**Files:**
- Create: `.claude/skills/hypo/SKILL.md`
- Create: `commands/hypo.md`

- [ ] **Step 1: Write `.claude/skills/hypo/SKILL.md`**

````markdown
---
name: hypo
description: >
  Generate a fresh exam-style hypothetical (fact pattern + hidden model IRAC skeleton +
  metadata) for practice, drawn from past papers, resources, and library content, and saved
  as a synthetic practice page. Triggers on: "make me a hypo on <topic>", "generate a
  practice problem", "give me a fact pattern", "exam-style question on <topic>", "another
  hypo". Also invoked by the session skills when a topic has no past-paper hypo to hand.
---

# Hypo — Exam-Style Hypothetical Generator

Generates the "constructed mini-hypo" the session template assumes (spec §8). Output is **synthetic** — it must never be confused with a real past paper in `resources/`.

## Step 1 — Choose the target

- If the user names a topic, use it.
- Otherwise default to the **weakest due topics** in `vault/history/<unit>/ledger.md`:
  ```bash
  node lib/ledger.js due "<ledger-path>" "<today>"
  ```
  pick the lowest-`box` due row(s).
- Difficulty defaults to the target topic's box (low box → foundational, single-issue; high box → hard, multi-issue), overridable by `harder`/`easier`.

## Step 2 — Draw on context (provenance)

Source realistic facts and issues from: `vault/resources/<unit>/past-papers/` (style/structure of real questions), other `vault/resources/<unit>/`, and `vault/library/<unit>/` doctrine pages. Record exactly which files you drew on for the `sources` frontmatter.

## Step 3 — Generate

Produce:
- **Fact pattern** — a 3–6 sentence scenario raising the target issue(s). The fiction itself needs no citation.
- **Hidden model IRAC skeleton** — Issue / Rule / Application / Conclusion, kept under a collapsed/"reveal after attempt" heading so it can be scored by **mark-my-answer** without spoiling the attempt.

## Step 4 — Verify-gate the Rule section (spec §11)

Every statute section / case named in the model **Rule** must resolve to a file in `vault/resources/<unit>/statutes-cases/` (confirm by Glob/Grep) or be marked `^[unverified]`. Never assert a citation from memory.

## Step 5 — Save the practice page

Write `vault/library/<unit>/practice/<today>-<slug>.md` with frontmatter:

```yaml
---
title: <short title>
type: practice-hypo
provenance: generated
target_topics: ["[[<topic-page>]]"]
difficulty: foundational | standard | hard
sources: ["<paper/page paths drawn on>"]
created: <today>
---
```

(`library/<unit>/practice/` is inside the existing `library/` zone — no guard-hook change needed. `lint` treats `provenance: generated` pages as synthetic: not orphan-checked, not pointer-checked, never cited as authoritative.)

## Step 6 — Offer to drill

Offer to run the attempt now: present the fact pattern, let the student IRAC it, then grade via **mark-my-answer**. When invoked *by* a session skill, return the fact pattern + hidden model directly to that session instead of stopping.
````

- [ ] **Step 2: Write `commands/hypo.md`**

```markdown
---
description: Generate a synthetic exam-style hypo (fact pattern + hidden model IRAC + metadata) into library/<unit>/practice/
argument-hint: "<topic> [in <unit>] [harder|easier]"
allowed-tools: Read, Glob, Grep, Bash(find *), Bash(node *), Write
---

Follow the `hypo` skill.
```

- [ ] **Step 3: Verify**

Run `/hypo hearsay in evidence`; confirm a `vault/library/evidence/practice/<date>-*.md` page is written with `provenance: generated`, a hidden model IRAC, and every Rule citation either resolving to `resources/.../statutes-cases/` or marked `^[unverified]`.

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/hypo/ commands/hypo.md
git commit -m "feat(hypo): synthetic exam-style hypo generator with verify-gated model answer"
```

---

## Task 11: Evals — trigger + functional + e2e (§11, §14)

**Files:**
- Modify: `evals/evals.json`

- [ ] **Step 1: Add trigger evals**

Add these objects to the `trigger_evals` array:

```json
{"prompt":"rate my answer","should_trigger":"mark-my-answer"},
{"prompt":"baseline for evidence","should_trigger":"diagnostic"},
{"prompt":"ready for evidence AR","should_trigger":"active-recall"},
{"prompt":"deep drill on hearsay","should_trigger":"deep-drill"},
{"prompt":"post-mortem evidence paper","should_trigger":"post-mortem"},
{"prompt":"make me a hypo on hearsay","should_trigger":"hypo"}
```

- [ ] **Step 2: Add functional evals**

Add these objects to the `functional_evals` array:

```json
{"prompt":"/diagnostic evidence","setup":"library/evidence has ≥1 page; no ledger yet","expectations":["history/evidence/ledger.md created with the 12-column contract","every row passes node lib/ledger.js validate","initial box from cold grade (missed→0, shaky→1, mastered→2)","next_review is non-empty and computed via scheduler","a <date>-diagnostic.md session summary is written"]},
{"prompt":"/active-recall evidence","setup":"seeded ledger with ≥1 due row","expectations":["drills only due rows, capped at 8, ★-then-box order","a topic graded mastered raises its box and pushes next_review out","ledger still validates after the write","<date>-ar.md summary with carryover written"]},
{"prompt":"/deep-drill hearsay in evidence","setup":"seeded ledger","expectations":["only the Hearsay row changes","ledger validates","<date>-deep-drill.md summary written"]},
{"prompt":"/post-mortem evidence","setup":"a past paper in resources/evidence/past-papers/ + seeded ledger","expectations":["walks the paper Q-by-Q","updates the tested topics' rows","ledger validates","<date>-postmortem.md summary written"]},
{"prompt":"/hypo hearsay in evidence","expectations":["library/evidence/practice/<date>-*.md written with provenance: generated","hidden model IRAC present","every Rule citation resolves to resources/ or is marked ^[unverified]","lint does not flag it as orphan/missing-pointer"]},
{"prompt":"grading consistency","setup":"feed the same answer+model through active-recall, deep-drill, post-mortem","expectations":["all three produce the same {mastered,shaky,missed} grade mark-my-answer alone gives"]},
{"prompt":"/status after a session","setup":"a §4-format ledger with one due row","expectations":["status surfaces the due row (header-based parse, not positional)","reports nothing-due only when truly none","warns on a stale exam_date"]},
{"prompt":"verify-gate","setup":"a session tempted into a from-memory citation","expectations":["the citation is confirmed against resources/ or marked ^[unverified]","no fabricated citation asserted"]},
{"prompt":"e2e","setup":"fresh subject","expectations":["/diagnostic seeds → /active-recall moves boxes → /status surfaces next due → re-run is consistent","exam_date<=today falls back without scheduling tomorrow-forever","no exam_date uses flat gap not an expanding ladder"]}
```

- [ ] **Step 3: Validate the JSON**

```bash
node -e "JSON.parse(require('fs').readFileSync('evals/evals.json','utf8')); console.log('evals.json valid')"
```

Expected: `evals.json valid`. (Per the build-gotchas memory: independently validate JSON — do not trust that it parses by eye.)

- [ ] **Step 4: Commit**

```bash
git add evals/evals.json
git commit -m "test: add Phase 1 trigger + functional + e2e evals"
```

---

## Task 12: Update project `CLAUDE.md` (skill table + new paths)

**Files:**
- Modify: `CLAUDE.md` (project root)

- [ ] **Step 1: Add the six skills to the "Always Invoke the Relevant Skill" table**

Add rows:

```markdown
| `diagnostic` | Seeding a subject's ledger for the first time (session 0 cold-rate) |
| `active-recall` | Running the default daily mixed-deck AR session for a unit |
| `deep-drill` | Drilling a single weak topic with all five modalities |
| `post-mortem` | Walking a completed past paper question-by-question |
| `mark-my-answer` | Scoring one answer → {mastered, shaky, missed} (the grading authority) |
| `hypo` | Generating a synthetic exam-style practice hypothetical |
```

- [ ] **Step 2: Document the new paths and the deterministic core**

Add to the Vault Paths table:

```markdown
| Practice hypos | `vault/library/<subject>/practice/` (synthetic, `provenance: generated`) |
```

Add a short "Deterministic core" note near the Reference Materials section:

```markdown
## Deterministic Core (`lib/`)

The driftable scheduling math and ledger schema live in tested node modules — skills invoke them, never reimplement them:
- `lib/scheduler.js` — box scheduling (`next`, `grade`, `prioritise`). Tests: `node tests/test-scheduler.js`.
- `lib/ledger.js` — ledger contract parse/validate/render (`due`, `validate`). Tests: `node tests/test-ledger.js`.

Ledger integrity is enforced by `lint` (Check 6, via `lib/ledger.js`) + the `mark-my-answer` rubric + evals — NOT the guard hook (which stays at zone rules + JSON manifest).
```

- [ ] **Step 3: Run the full test suite**

```bash
node tests/test-hook.js && node tests/test-scheduler.js && node tests/test-ledger.js
```

Expected: three lines, each `N/N passed`, overall exit 0.

- [ ] **Step 4: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: document Phase 1 skills, practice/ path, and lib/ deterministic core"
```

---

## Done-When

- `node tests/test-hook.js`, `node tests/test-scheduler.js`, `node tests/test-ledger.js` all pass.
- All six new skills + commands exist and trigger (trigger evals).
- The full e2e functional eval passes: `/diagnostic` seeds a contract-valid ledger → `/active-recall` moves boxes and validates → `/status` surfaces the next due row by header parse → re-run is consistent.
- `/lint` Check 6 catches a malformed ledger row and a stale `exam_date`.
- `/hypo` writes a `provenance: generated` practice page with a verify-gated model answer that `lint` does not flag.
- The guard hook (`tests/test-hook.js`) is unchanged and still 11/11.
```
