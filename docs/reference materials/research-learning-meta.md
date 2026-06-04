---
title: >-
  Learning Methods & Frameworks — Reference for the Tutor Repo
category: reference
type: synthesis
tags: [education, study-skill, reference]
sources:
  - "[[active-recall-with-claude]]"
  - "[[active-recall-in-practice]]"
  - "[[session-template]]"
  - "[[irac-method]]"
  - "[[legal-advocacy-writing]]"
  - "[[arts-essay-guide]]"
  - "[[learning-science-evidence-base]]"
created: 2026-05-30T20:30:00+10:00
updated: 2026-05-30T20:30:00+10:00
summary: >-
  The meta-layer for a Claude teacher/tutor repo — the methods, frameworks, formats, and per-circumstance standard, mapped to the skills the repo should build.
provenance:
  extracted: 0.7
  inferred: 0.3
  ambiguous: 0.0
---

# Learning Methods & Frameworks — Reference for the Tutor Repo

The **meta-layer** for a Claude teacher/tutor — not subject doctrine, but the methods, frameworks, formats, and protocols used to *learn, revise, and test*. This is the design reference for turning passive study material into active, invokable teaching skills, with a law/IRAC primary use case.

## Overview

A mature study system rests on **active recall + spaced repetition**, a family of **answer-structure frameworks** (IRAC, CRAC, the investigation method for essays), a proven **exam-notebook format**, and an agent/distribution pattern for packaging it. Building the tutor is largely an act of *promotion* — turning reference pages into skills.

## 1. Cognitive-science principles

*Validated against the literature — full citations in [[learning-science-evidence-base]].*

- **Practice testing and distributed practice are the TWO co-equal highest-utility techniques** (Dunlosky et al. 2013) — spacing is retrieval's equal, not its subordinate.
- **Interleaving** — mixing problem types so the learner must *discriminate which rule a fact pattern triggers* — is the rigorous version of "mixed deck" and is *especially* powerful for law issue-spotting (Rohrer, d ≈ 1.05–1.34). A named, first-class principle.
- **Worked examples → expertise reversal** — for *first contact* with new material, studying worked examples beats unguided retrieval; this advantage reverses as expertise grows, which is the trigger to flip into AR drilling (Nievelstein 2013 — shown for legal reasoning).
- **Pre-testing / errorful generation** — attempting answers before instruction (with feedback) improves later encoding even when the attempt fails (Richland 2009).
- **Testing should dominate the session** (~≥50% on retrieval — a heuristic, not a measured threshold). The tutor's job is to **poke holes** (a desirable difficulty), not ask flat Q&A.
- **Spacing driven by objective recall, not self-rated confidence** — the fluency illusion makes confidence unreliable (Koriat & Bjork). Size gaps to the time-to-exam (~10–20% of it; Cepeda 2008).
- Three effects run *together*: **retrieval practice** + **desirable difficulty** + **spacing**. Drop spacing → cramming; drop difficulty/retrieval → re-reading.
- **Feynman teach-back** (protégé effect — even *expecting* to teach helps) and **elaborative interrogation** ("why is the rule this way?", *moderate* utility) are named modalities.
- **Past-paper post-mortem** is the highest-leverage single session when run right after a timed paper.

## 1b. Best practice by circumstance

The single biggest correction from the literature review: an exam-recall-only protocol is incomplete. Real best practice differs by circumstance; the tutor must select the mode to match where the learner is. (Citations in [[learning-science-evidence-base]].)

| Circumstance | Dominant technique | Spacing rule |
|---|---|---|
| **Learning new things (first contact)** | Pre-test → **worked examples / direct instruction** → faded examples → first retrieval; dual coding + concrete examples; manage cognitive load | Cluster encoding + light same-day retrieval; flip to AR drilling once a schema forms (expertise-reversal trigger) |
| **Long-term study (year-round)** | Spaced retrieval + **interleaving** across topics | **SM-2 expanding intervals** (1d→6d→×EF); gap ≈ 5–20% of horizon |
| **Exam study (weeks out)** | The AR protocol — retrieval + **interleaved** topics + past papers | Spacing tied to **objective recall**; gaps ≈ 10–20% of weeks-to-exam |
| **Cram (days out)** | Massed practice **testing** (not re-reading) of high-yield topics + interleaved past-paper problems + sleep | Compressed/near-massed; **do not** use expanding SM-2 intervals; accept the long-term-retention trade-off |

**Design consequence:** the AR protocol covers only the *exam-study* and (partly) *cram* columns. The repo needs a distinct **first-contact / new-learning skill** (worked-examples-led, not retrieval-led) and an explicit **expertise-reversal switch** that moves a learner from teaching mode into drilling mode once they can recall unaided.

## 2. Reusable protocols (the direct skill precursors)

### The Active Recall protocol — [[active-recall-with-claude]]
The flagship asset. Becomes the core tutoring skill.
- **Five modalities:** cold blurting · cued recall · Feynman teach-back · elaborative interrogation · mini-hypo issue-spotting.
- **Three session modes:** Mode A mixed deck (75 min default) · Mode B single-topic deep drill (60 min) · Mode C past-paper post-mortem (45–60 min).
- **Confidence tagging** (commonly overridden to a 1–3 scale) cross-checked against **objective recall** for spacing.
- **Mid-session controls:** `harder` / `easier` / `drill me more` / `move on` / `rate my answer` / `switch to issue-spotting`.
- **Content-sourcing rule:** the tutor draws on its training corpus + the student's own notes; it does **not** read the student's exam notebook mid-session (it tests recall, not its own reading).
- **How it runs live:** see [[active-recall-in-practice]] — looser triggers, model-answer-on-demand, paper-first answering, mastery loops, cross-day resume.

### The session template — [[session-template]]
Copyable scaffold: per-topic loop (3m cold blurt · 5m cued recall · 12m mini-hypo IRAC · 2m confidence), ★/★★/★★★ priority by past-paper frequency, time allocated proportional to priority.

### The confidence log / weak-items tracker
The **load-bearing spacing object** — without it the spacing component breaks. Rows rated weak are the carryover that warms up the next session. A schema-enforcing hook should protect its format (see [[competitor-analysis]]).

### The full exam-block process (reproducible)
1. Build/update a unit exam notebook (topic chronology, rule statements, roadmaps, cases).
2. Gather past papers; tag topics ★/★★/★★★ by frequency.
3. Group topics into ~4 sessions per unit in chronological order, 4–5 topics each.
4. Copy the template per unit and fill in.
5. Run a baseline "session 0" cold-rating (or automated diagnostic) to seed the confidence log.
6. Trigger sessions in priority order (★★★ topics rated weakest go first).

## 3. Answer-structure frameworks (domain "how to perform")

| Framework | Domain | Source | Core shape |
|---|---|---|---|
| **IRAC** | Law problem questions | [[irac-method]] | Issue · Rule · Application · Conclusion; separate IRAC per issue; R+A carry the marks |
| **CRAC** | Legal oral/written submissions | [[legal-advocacy-writing]] | Conclusion · Rule · Analysis · Cases; lead with *your* argument; explain every case quote |
| **Memorandum of Advice** | Practice legal writing | [[irac-method]] | Short Advice (conclusion first) → Long Advice (full IRAC per issue) |
| **The Investigation method** | Politics/IR/Arts essays | [[arts-essay-guide]] | Cases × lens; impartial findings (not "an argument"); Intro→Context→Analysis→Findings→Conclusion; one idea per paragraph; informative subheadings; no linking sentences |
| **Five advocacy techniques** | Persuasive advocacy | [[legal-advocacy-writing]] | Frame issue with key facts · power of facts · architecture · order of arguments · write for the reader |

## 4. Exam-prep artifacts & formats

### Exam-notebook format
The proven single-document structure for printed in-exam use:
> Front matter → **Exam Strategy** (Format · Reading the question · Universal IRAC skeleton · Common pitfalls) → **Universal Answer Templates** (e.g. single-piece / witness-examination / privilege-claim) → **Revision framework** → **Issue-Cluster Lookup** (fact-pattern triggers → sections) → **Practice Paper Synthesis** (model answer per question) → **Parts** (each topic: Quick Reference → Doctrine → Cases → Roadmap → Cross-references).

### Exam-strategy approach
- **Topic-spotting from fact-pattern cues** (trigger-word → topic → roadmap table; compound-cue combos).
- **2-minutes-per-mark** time discipline (a 5-marker is a 10-min mini-IRAC, not a quick spot).
- **Master roadmaps** — numbered step lists per doctrine, pre-loaded in the margin in minute one.
- **5-minute plan per question**; cite once / apply repeatedly.

## 5. Learning-material types the tutor vault would hold

Reusable as templates: **concept/doctrine pages**, **unit hub pages**, **case pages** (legal), embedded **statute references**, **exam notebooks**, **past papers / practice questions** (lifted into AR sessions), **website clippings**, and **essay guides** — i.e. notes, practice exams, clippings, statutes/cases, and textbooks.

## 6. Tooling & agent patterns relevant to teaching

- **Sub-agent simulation pattern** (e.g. a moot-court / mock-trial trainer with Prosecution/Defence/Judge roles): fresh sub-agent contexts pass state via files; a **read-and-verify gate** guards against hallucinated citations; sibling skills mirror each other structurally; non-determinism between runs is a feature for training.
- **Distribution pattern** for shipping the repo to others: sanitised template, bundled skills vs referenced plugins, pre-seeded scaffold, single README, generic (de-personalised) naming.
- **Engineering discipline from the competitor review** — see [[competitor-analysis]]: a PreToolUse schema-enforcing hook, an SM-2 module, session-start due-review reminders, an automated diagnostic, and a trigger/functional eval suite.

## Mapping → the teacher/tutor repo

### Skills to build (each a "way to learn")
- **first-contact / teach-the-doctrine** — worked-examples-led explanation → comprehension check → re-explain on miss (the new-learning mode).
- **active-recall-tutor** — port the AR protocol; trigger on natural "start active recall for [unit]" phrasing.
- **deep-drill** — Mode B single-topic mastery loop ("until it's a 3").
- **past-paper-postmortem** — Mode C; outputs straight to the weak-items tracker.
- **feynman-teachback** / **socratic-tutor** — explanation + hole-poking modalities.
- **issue-spotting-drill** — mini-hypo generator + IRAC scorer, with interleaved topics.
- **essay-coach** — the investigation method + advocacy techniques for written work.
- **mark-my-answer** — grade against model elements/roadmap (rubric-aware).
- **practice-exam-generator** — build a timed paper from notebook + past-paper bank.
- **notebook-builder** — assemble the exam-notebook format from concept pages.
- **spacing-scheduler** — maintain the weak-items log across days (SM-2 long-horizon; compressed near deadlines).
- **mock-exam-proctor** — timed, 2-min-per-mark, no-notes simulation.
- **flashcard-generator** — cued-recall pairs from doctrine pages.

### Content architecture
Mirror `study/<subject>/` with concept/case/notebook pages, a `past-papers/` bank, `practice-exams/`, and `clippings/`. Carry over the Quick Reference → Doctrine → Cases → Roadmap → Cross-references page shape.

### Persona (CLAUDE.md)
**Teacher**, not librarian: "test, don't tell; poke holes; majority retrieval; spacing across sessions; never hand the answer before the student attempts it." Bake in a read-and-verify gate for any statute/case the tutor states.

## Open questions

- **Generalise beyond IRAC?** The materials are law-exam-shaped (intentionally — law/IRAC is the primary use case). Non-law modalities (quantitative practice, language drills, periodisation) are out of scope for v1 but worth noting.
- **Grading rubrics as first-class objects.** `mark-my-answer` needs explicit rubric pages; currently scoring is implicit in model IRAC skeletons.
- **First-contact mode is unbuilt.** §1b establishes the need; no skill exists yet.

## Related

[[learning-science-evidence-base]] · [[active-recall-with-claude]] · [[active-recall-in-practice]] · [[session-template]] · [[irac-method]] · [[legal-advocacy-writing]] · [[arts-essay-guide]] · [[competitor-analysis]]
