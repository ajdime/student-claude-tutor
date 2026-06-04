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
