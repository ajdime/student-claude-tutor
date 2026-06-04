---
title: AR Session Template
category: study
type: ar-session-template
unit: TBD
session: TBD
duration_min: 120
created: YYYY-MM-DD
tags: [education, law]
---

# [Unit code] AR Session [N] — [Theme]

> Active recall. Methodology: [[active-recall-with-claude|active-recall-with-claude]]. IRAC application only — no history, no ratios, no policy. Confidence 1–3 per topic. Append to confidence log at end. Statute references default to the relevant Act for the unit. Do not read the exam notebook during the session; the student should already know it.

## How to use this template

1. Copy this file into a new `study/<unit>/ar-sessions/<sessionId>-<theme>.md` (a proven pattern is 4 sessions per subject, each ~2hr, each covering 4–5 topics in chronological learning order).
2. Fill in 4–5 topic blocks below. Source mini-hypos from past papers wherever possible — cite the paper and question.
3. Star (★ / ★★ / ★★★) each topic by past-paper frequency.
4. Update the session-shape table to allocate time proportional to priority.
5. Replace placeholders in the end-of-session append block with the session ID and topic names.

## Session shape (~120 min)

| Block | Time | Action |
|---|---|---|
| Warm-up | 5m | Cold blurt on any 1s/2s carried over from prior session of this unit (read confidence log) |
| T1 loop | __m | Cold blurt → cued recall → mini-hypo IRAC → confidence |
| T2 loop | __m | Same shape |
| T3 loop | __m | Same shape |
| T4 loop | __m | Same shape |
| (T5 loop) | __m | If 5 topics |
| Wrap + append log | 5m | Read back 1s/2s; append rows to confidence log |
| Buffer | __m | Re-test weakest from this session |

**Default per-topic loop (~22 min):** 3m cold blurt · 5m cued recall · 12m mini-hypo IRAC · 2m confidence. Extend ★★★ topics to ~30m; compress low-priority topics to ~15m.

## Mid-session controls

`harder` · `easier` · `drill me more on this` · `move on` · `rate my answer` · `switch to issue-spotting`

## What Claude does NOT do during a session

History of doctrine. Case ratios. Policy rationale. Re-teaching. If the student asks about those, Claude redirects: "exam-relevant only — drill it." The session tests recall, not Claude's knowledge.

---

## T1 — [Topic name] *(★ priority)*

**Issue triggers (what to spot in the facts):**
- ...

**Rules to drill (cued recall):**
- s X(Y) [Act] — [element list]
- *Case name* — name only (no ratio)
- ...

**Mini-hypo (lifted from [Paper / question] OR constructed from roadmap):**
> [3-sentence fact pattern]

**Model IRAC skeleton (for Claude to score against):**
- **I:** ...
- **R:** ...
- **A:** ...
- **C:** ...

**Confidence:** ___ /3 · Weak point: ___

---

## T2 — [Topic name] *(★ priority)*

[Same structure]

---

## T3 — [Topic name] *(★ priority)*

[Same structure]

---

## T4 — [Topic name] *(★ priority)*

[Same structure]

---

## End-of-session action

1. List topics rated **1 or 2** — these become the next session's warm-up carryover.
2. Append rows to the confidence log at the bottom of [[active-recall-with-claude|active-recall-with-claude]]:

```
| YYYY-MM-DD | [SessionID] | [Topic 1 name] | _ | _ |
| YYYY-MM-DD | [SessionID] | [Topic 2 name] | _ | _ |
| YYYY-MM-DD | [SessionID] | [Topic 3 name] | _ | _ |
| YYYY-MM-DD | [SessionID] | [Topic 4 name] | _ | _ |
```

## Reference — full study process for future exam blocks

The reusable assets that make this process work:

- **Methodology:** [[active-recall-with-claude]] — five modalities, three session modes, and the confidence-tracking + spacing rules.
- **Answer framework:** [[irac-method]] — Issue / Rule / Application / Conclusion structure that every problem-question session drills.
- **Session template:** this file.

**Reproducing the process for a future exam block:**
1. Build (or update) a unit exam notebook with topic chronology, rule statements, roadmaps, and cases.
2. Gather past papers; tag topics by frequency (★ / ★★ / ★★★).
3. Group topics into 4 sessions per unit in chronological learning order, 4–5 topics each.
4. Copy this template 4× per unit and fill in.
5. Run a baseline "session 0" cold-rating pass to populate the confidence log before drilling.
6. Trigger sessions in priority order (★★★ topics rated 1 go first).
