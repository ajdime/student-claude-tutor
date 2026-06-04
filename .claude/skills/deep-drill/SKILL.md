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
