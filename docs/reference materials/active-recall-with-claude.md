---
title: Active Recall Sessions with Claude
category: reference
type: protocol
tags: [education, technology, study-skill]
sources:
  - https://athenify.io/blog/active-recall-study-technique
  - https://studycardsai.com/blog/active-recall-techniques
  - https://www.sciencedirect.com/science/article/abs/pii/S187712972500231X
  - https://www.osmosis.org/blog/active-recall-the-most-effective-high-yield-learning-technique
  - https://www.thinkacademy.ca/blog/blog/2025/10/25/active-recall-methods-for-law-school-learning/
  - https://www.americanbar.org/groups/law_students/resources/student-lawyer/student-essentials/memorization-techniques-for-law-students/
  - https://www.mindomax.com/feynman-technique-vs-active-recall
  - https://blog.alexanderfyoung.com/15-ways-to-use-active-recall/
summary: Protocol for running active-recall study sessions with Claude as the tutor — five modalities, three session modes, confidence-tagged spaced repetition across days. Reusable across any subject.
created: 2026-05-25T15:30:00+10:00
updated: 2026-05-30T20:00:00+10:00
---

# Active Recall Sessions with Claude

A reusable methodology for running active-recall (AR) study sessions where Claude
plays the tutor. Built on the two co-equal top-rated study techniques —
**practice testing and distributed practice** — plus **interleaving** for the
discrimination skill that exam problem-questions demand. All claims below trace
to [[learning-science-evidence-base|learning-science-evidence-base]].

## Evidence base

- **Practice testing and distributed practice are the two highest-utility techniques**
  in Dunlosky et al. (2013) — co-equal, not one above the other. This protocol is built
  on both: retrieval (the sessions) and spacing (the cross-session schedule).
- **Interleave topics, don't block them.** Mixing problem types within a session trains
  the student to *discriminate which rule a fact pattern triggers* — the core exam skill
  (Rohrer: d ≈ 1.05–1.34). This is the rigorous version of "mixed deck"; it is more
  important than mixing *techniques*.
- **Testing should dominate the session** (a working heuristic is ≥50% of time on
  retrieval, not reading). Final-test performance rises with the proportion of tests to
  restudy (Roediger & Karpicke). If it feels comfortable, the difficulty is wrong.
- The tutor's job is to **poke holes**, not just ask questions — a desirable difficulty
  (Bjork) that strengthens recall pathways more than flat Q&A.
- **Spaced re-testing of weak items** across days consolidates knowledge; size the gap
  to the time-to-exam (~10–20% of it for weeks-out goals — Cepeda et al. 2008).
- **Avoid as primary methods:** rereading, highlighting, summarising — low-utility
  (Dunlosky); they create fluency without durable learning.
- **Scope note:** this protocol is for material the student has *already encoded*. For
  *first contact* with new material, retrieval-first is inefficient — use worked examples
  first (see the per-circumstance table in [[learning-science-evidence-base|the evidence base]]).

See also [[irac-method|IRAC method]] for the answer-structure framework drilled in
issue-spotting, and [[active-recall-in-practice|active-recall-in-practice]] for how
this protocol plays out in live sessions (trigger phrasing, model-answer-on-demand,
mastery loops, cross-day resume).

## The five AR modalities

| Modality | What Claude does | Best for |
|---|---|---|
| **Cold blurting** | Names a topic; the student speaks/types everything they recall for 60–90 sec, no notes | Diagnosing coverage gaps |
| **Cued recall** | Rapid paired Qs: case → holding; rule → elements; section → application | Memorising cases, statutes |
| **Feynman teach-back** | Asks the student to explain a doctrine to a 1L; then challenges fuzzy parts | Conceptual depth, fixing shaky understanding |
| **Elaborative interrogation** | Asks "why is the rule that way? what does it prevent?" | Higher-order reasoning, distinguishing cases |
| **Mini hypo issue-spotting** | 3-sentence fact pattern → student IRACs it | Exam-condition application |

Mode B and Mode C below apply all five inside a tighter scope.

## Session modes

### Mode A — Mixed deck (default, 75 min)

Default for daily AR sessions. Trigger: `ready for [unit] AR`.

| Block | Time | Content |
|---|---|---|
| 1. Warm-up + carryover | 15m | Cold blurt on prior session's weak items + one fresh topic |
| 2. Cued recall | 15m | 12–15 rapid case ↔ holding / rule ↔ elements pairs |
| 3. Rule drilling + cross-questioning | 15m | Section-level drills; Claude pokes holes |
| *break* | 10m | |
| 4. Feynman teach-back | 15m | Student explains 1–2 doctrines; Claude challenges |
| 5. Mini hypo issue-spotting | 10m | Two short fact patterns, full IRAC |
| 6. Confidence wrap | 5m | Claude lists weak items for tomorrow's session |

### Mode B — Single-topic deep drill (60 min)

For one weak area surfaced by a prior session. Trigger: `deep drill on [topic]`.
Whole session on one doctrine, applying all five modalities to it in sequence.

### Mode C — Past-paper post-mortem (45–60 min)

Highest-leverage session of the day when used right after a timed past paper.
Trigger: `post-mortem [unit] paper`. Claude walks the answer guide question by
question: asks what the student wrote, compares to the model elements/cases,
scores, surfaces what was missed. Outputs go straight to the weak-items tracker.

## Confidence tracking and spacing

**Drive spacing off objective retrieval success, not self-rated confidence.**
Self-rated confidence is an unreliable signal — the *fluency illusion* makes
learners systematically overconfident, rating fluent-feeling material as known
when it is not (Koriat & Bjork). So the primary signal is: **did the student
produce the rule/IRAC correctly, unaided, under exam-like conditions?** Confidence
is recorded as a *secondary cross-check* — a gap between high confidence and a
wrong answer is itself a flag to re-test sooner.

After each meaningful Q, Claude scores the answer objectively and the student
also tags confidence (1–3 in practice):

- **Wrong, or correct only with prompting** → next session's warm-up (next-day re-test)
- **Correct but slow / incomplete** → re-tested in ~2 days
- **Fast, complete, unaided** → re-tested once before the exam
- **Confidence ≫ accuracy** (felt sure, got it wrong) → treat as weakest; re-test next day

The running list is the **load-bearing object for cross-session spacing** — without
it the spacing component of AR breaks. (In the live vault this is the confidence log
at the bottom of this page / the weak-items tracker.)

## Mid-session controls

The student can steer at any point with:

- `this one's solid, move on` / `drill me more on this`
- `switch to teach-back` / `switch to issue-spotting` — modality pivot
- `rate my answer` — Claude scores against model rule / IRAC structure
- `harder` / `easier` — adjust difficulty band

## Content sourcing

Claude draws on:

1. Its training corpus for the relevant jurisdiction (e.g. for an Australian law unit,
   the applicable State/Commonwealth legislation and case law).
2. The student's own notes, roadmaps, and concept pages for the unit.
3. If Claude is uncertain about a unit's specific framing, it states so and asks
   the student to anchor the rule statement before drilling continues.

Claude does **not** read the student's exam notebooks during AR sessions — the
student should already know the content; the session tests recall, not Claude's
knowledge of the source documents.

## Why this works (Feynman summary)

The session combines three independently powerful effects:

1. **Retrieval practice** — every modality forces recall under effort, building
   the neural pathways the exam will demand.
2. **Desirable difficulty** — cross-questioning and modality switching prevent
   the "fluency illusion" of blocked practice.
3. **Spacing** — the weak-items tracker turns one session into a multi-day
   schedule, exploiting the forgetting curve rather than fighting it.

Without (3) the protocol degrades to a single cramming session; without (1)/(2)
it degrades to re-reading. All three must run together.
