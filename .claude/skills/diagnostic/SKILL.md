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
