---
title: >-
  Active Recall in Practice — Observed Session Patterns
category: reference
type: reference
tags: [education, study-skill, reference]
created: 2026-05-30T22:10:00+10:00
updated: 2026-05-30T22:10:00+10:00
summary: >-
  How the active-recall protocol actually runs in live sessions — trigger phrasing, the live loop, confidence shorthand, and the moves the tutor skill must support. Distilled from real AR sessions.
provenance:
  extracted: 0.4
  inferred: 0.6
  ambiguous: 0.0
---

# Active Recall in Practice — Observed Session Patterns

Companion to the canonical protocol at [[active-recall-with-claude|active-recall-with-claude]]. That page is the *design*; this page is the *observed behaviour* — distilled from real AR sessions across two law subjects. It exists to ground the tutor-repo skill design in how a student actually drives a session, not how the protocol says they should. See [[research-learning-meta|research-learning-meta]] for the wider mapping.

## The live loop (what actually happens per topic)

1. **Claude fires cued recall** — numbered one-liners: "fire these, one line each: 1. s 114 — …; 2. s 115 — …".
2. **The student cold-blurts** — a long free-recall paragraph in their own words, sections + cases woven in.
3. **Claude grades with surgical hole-poking** — "labels ✓, mechanics ✗"; "you named one section and zero of the machinery — that's the gap"; "one load-bearing case error that would cost real marks. Let me mark it hole by hole."
4. **The student patches**, often across 2–3 iterations, Claude re-anchoring when they flip a rule ("You've flipped it. Re-anchor: who is the accused?").
5. **Mini-hypo** → the student writes IRAC (in chat, or on paper — see below).
6. **The student requests the model answer** → Claude produces a tight model IRAC.
7. **The student rates + advances** in one terse line → next topic.

## Trigger phrasing (real, not the documented form)

The protocol documents `ready for [unit] AR`. Students **never use that**. Actual openers, all of which must trigger the skill:
- "lets start active recall session 1 for property"
- "lets start evidence active recall session 1"
- "lets start active recall session 3 for evidence"

→ **Skill-design implication:** match loose natural phrasing of "(start) active recall session [N] for [unit]" in any word order; resolve `[N]` against the confidence log to load the right carryover. ^[inferred]

## Confidence + advance is one bundled message

Students don't rate, then separately advance. They bundle a bare number with the next action:
- "2, move on to T1" · "3, move to t2" · "2, wrap and append the log"
- "lets log it as 3 across the board and wrap up the session"
- "lets give opinion a 3, then go over s114/115 distinction until identification is a 3"

→ The tutor must parse `<digit> + <control>` in a single terse turn and act on both. Confidence scale is **1–3** in practice (a common override), not 1–5. ^[inferred]

> **Fluency-illusion guard (research correction).** The self-rated number is a *secondary* signal, not the spacing driver — learners are systematically overconfident about fluent-feeling material (Koriat & Bjork; see [[learning-science-evidence-base|evidence base]]). The tutor should set the next-review interval from **whether the mini-hypo was actually answered correctly and unaided**, and treat a "felt like a 3 but got it wrong" mismatch as a *weaker* item than an honest "2". In practice: don't accept "2, move on" as the spacing input if the immediately preceding IRAC was scored wrong — log it by the objective miss.

## The moves the skill must support (ranked by observed frequency)

| Move | Real phrasing | What the tutor does |
|---|---|---|
| **Model answer on demand** *(most frequent)* | "can you give me the model answer" / "show me the model answer" | Produce a tight, exam-format model IRAC immediately — every mini-hypo must have one ready |
| **Paper-then-correct** | "i wrote an answer with pen and paper, can you show me the model answer so i can correct myself?" | The student often drafts the IRAC by hand, then wants the model to self-mark against — support "I answered offline, give me the model" |
| **Mastery loop (ad-hoc Mode B)** | "can we go back over tendency and coincidence until its a 3?" / "go over s114/115 until identification is a 3" | Drop into single-topic deep drill mid-session; stage it (lock citations → reframe → fresh hypo → calibrate) and don't exit until the student self-rates 3 |
| **Terse advance** | "go" · "lets go" · "next stage" · "confirmed, next stage" | Move to the next topic/stage with no ceremony |
| **Session interrupt + resume** | "i need to stop this session now. update the log for the ones we have completed, and continue with the incomplete topics next session" | Append only completed topics to the log; carry incomplete topics forward as next session's scope |

## Claude's grading style that works

- **Name the specific gap, not vague praise** — "s 38 — labels ✓, mechanics ✗. You named the triggers but not the sub-limb machinery."
- **Flag load-bearing / mark-costing errors explicitly**, and tie them to the student's known recurring mistakes (e.g. a precise statutory-threshold wording the student has confused before).
- **Calibrate with contrast pairs** — for a discrimination topic, drill an *inadmissible* example against an *admissible* one so the threshold is felt in both directions. (This is interleaving applied within a topic.)
- **Cued recall in compressed numbered form** — the student answers "1: s114; 2: s115; 3: s114; 4: s115" and Claude marks each, calling out the hardest one.
- **Wrap with a Δ-from-baseline table** — shows movement against the baseline session, then appends rows to the confidence log.

## Friction points to design out

- **Pasted Obsidian image links don't render** — a pasted `obsidian://open/?vault=…Pasted image….png` can't be read, costing a turn. The tutor should recognise an Obsidian image link and immediately ask for a direct paste or the file path, rather than trying to read the link. ^[inferred]
- A pasted **file path** to an image (`[Image source: …\Pasted image ….png]`) *can* be read directly with `Read`.

## Net delta vs the documented protocol

The protocol's five modalities and three modes are all real and used. What practice adds:
1. **Looser triggers** than documented.
2. **"Model answer" is the dominant interaction** — more than the protocol's "rate my answer".
3. **Paper-first answering** is common; the tutor's job is comparison, not just elicitation.
4. **Student-initiated mastery loops** ("until it's a 3") happen mid-session.
5. **Cross-day session resume** is a first-class need, not an edge case.

## Related

- [[active-recall-with-claude]] — canonical protocol
- [[session-template]] — session scaffold
- [[learning-science-evidence-base]] — the research behind the fluency-illusion guard
- [[research-learning-meta]] — tutor-repo mapping
