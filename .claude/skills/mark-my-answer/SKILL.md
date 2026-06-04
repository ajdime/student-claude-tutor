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
