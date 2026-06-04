---
name: status
description: >
  Live vault dashboard. Use this skill when the user asks "what's the status of my vault",
  "what's due for review", "vault status", "what do I need to study", "what's pending",
  "show me the dashboard", "what's in my inbox", "how many items are waiting", or wants
  a health overview of the tutor vault. Reports all four parts live: pending _raw/ items,
  due review rows from each ledger, recent session files, and manifest track counts.
---

# Vault Status — Live Dashboard

Compute all four parts live. Do not read any `hot.md`, `index.md`, or `log.md` — none exist.

## Before You Start

1. Read `vault/.manifest.json` (vault root). If it doesn't exist, treat it as `{"version":1,"sources":{}}` and report manifest stats as zeros.
2. Note today's date (provided in context as `currentDate`; use that value for due comparisons).

---

## Part A — Pending Items in `vault/_raw/`

Run:

```bash
find vault/_raw -maxdepth 1 -type f
```

Report:
- **Count** of files found.
- **List** each filename (basename only). If none, report "Inbox clear — nothing pending."
- Items that remain in `_raw/` after a previous ingest run are stuck (could not be classified); label them "needs attention".

---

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

---

## Part C — Recent Sessions

Run:

```bash
find vault/history -name "*.md" -path "*/sessions/*" -type f
```

If nothing is found: report **"No sessions recorded yet."** and move on. Do not error.

If sessions exist:
- List up to the **10 most recent** (sort by filename descending — filenames are `YYYY-MM-DD-<type>.md` so lexicographic sort is chronological).
- For each, show: date, subject (parent directory name), session type (parsed from filename suffix).
- Example: `2026-05-29 — evidence — ar` (active recall)

---

## Part D — Manifest Stats by Track

Read `vault/.manifest.json`. Count entries in `sources` by `track` value:

| Track | Count |
|---|---|
| transient | N |
| authoritative | M |
| (unknown/missing track) | K |

Also report:
- **Total sources ingested:** N+M+K
- **Last updated:** the `last_updated` field if present, else "not recorded".

If the manifest doesn't exist or `sources` is empty: report "Manifest empty — nothing ingested yet."

---

## Output Format

Produce a single clean report:

```markdown
# Vault Status — <TODAY>

## A — Inbox (_raw/)
<Part A output>

## B — Due Reviews
<Part B output — one sub-section per subject, or "No history yet">

## C — Recent Sessions
<Part C output>

## D — Manifest Stats
<Part D output>
```

Keep the report concise. Do not add recommendations or unsolicited next steps unless the user asks.

---

## Robustness Rules

- **Missing `history/`:** Bash `find` on a non-existent path returns nothing (exit 0 on most systems). If `find` exits with an error, catch it and report "No history yet." Never propagate a file-not-found error to the user.
- **Missing `vault/_raw/`:** report "Inbox not found — vault may not be initialised. Run /setup."
- **Unparseable ledger rows:** skip silently, do not error.
- **Missing `.manifest.json`:** report manifest as empty; do not error.
- Everything in this skill is **read-only**. Do not write or modify any file.
