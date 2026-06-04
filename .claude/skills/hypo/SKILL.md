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
