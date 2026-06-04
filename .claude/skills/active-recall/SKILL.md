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
