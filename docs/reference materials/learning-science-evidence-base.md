# Learning Science Evidence Base

The single source of truth for every learning-science claim used in the tutor. Each principle is stated, given a verdict against the research, and traced to a source. Tutor skills and reference pages should cite this file rather than asserting effects from memory.

Compiled 2026-05-30 from a 10-query review of the primary literature. Verdicts: ✅ confirmed · ⚠️ needs qualification · ➕ added (was missing).

---

## Core retrieval & spacing principles

### ✅ Practice testing (retrieval practice / the testing effect)
Retrieving information from memory produces better long-term retention than restudying the same material — and the gap *widens* at longer delays. Final-test performance rises with the number of retrieval opportunities and with the proportion of tests to restudy.
**Sources:** Roediger & Karpicke (2006), *Test-Enhanced Learning* & *The Power of Testing Memory*, Psychological Science / Perspectives on Psych Science; Dunlosky et al. (2013) rate practice testing **high utility**.

### ✅ Distributed practice (the spacing effect)
Spreading study over time beats massing it, even when total time is equal. Dunlosky rates this **high utility — co-equal with practice testing.** *(Correction: distributed practice is not subordinate to retrieval; it is the second of the two top-rated techniques.)*
**Sources:** Dunlosky et al. (2013); Cepeda et al. (2006) meta-analysis.

### ✅ Optimal spacing gap scales with the retention interval
The gap between study sessions has an inverted-U relationship with retention, and the optimum **scales with how far away the test is**: ~10–20% of the retention interval for weeks-out goals, falling to ~5% for year-long retention. *Practical consequence: a 4-week-out exam → review gaps of ~3–6 days; a 3-day-out exam → gaps of hours to ~1 day (near-massed). This is why expanding SM-2 intervals are wrong for a cram and right for long-horizon learning.*
**Source:** Cepeda, Vul, Rohrer, Wixted & Pashler (2008), *Spacing Effects in Learning: A Temporal Ridgeline of Optimal Retention*, Psychological Science.

### ➕ Interleaving (mixing problem types / topics)
Interleaving different problem categories within a session beats blocked practice — **specifically because it trains discrimination**: deciding *which* rule/strategy a problem calls for. This is precisely the skill a law issue-spotting exam tests. Reduces practice-phase scores but sharply raises test scores.
**Effect sizes:** Rohrer et al. — interleaved vs blocked, d ≈ 1.05–1.34; grade-7 maths 72% vs 38%. Dunlosky (2013) rated it *moderate* in 2013; subsequent work (Rohrer 2014–2015) strengthened it for category discrimination.
**Sources:** Rohrer (2012); Rohrer, Dedrick & Stershic (2015), *Interleaved Practice Improves Mathematics Learning*, J. Educational Psychology.

### ✅ Desirable difficulties
Conditions that *feel* harder during study (retrieval, spacing, interleaving, varying conditions) impair short-term performance but improve long-term retention and transfer.
**Source:** Bjork & Bjork (2011, 2020), *Creating Desirable Difficulties to Enhance Learning*.

---

## Encoding & first-contact principles (the gap the old materials missed)

### ➕ Worked-example effect (novices)
For learners with little prior knowledge, **studying worked examples beats unguided problem-solving** — it lowers extraneous cognitive load so attention goes to the underlying principle. Demonstrated for *legal* reasoning specifically.
**Sources:** Sweller, cognitive load theory; Nievelstein et al. (2013), *The worked example and expertise reversal effect in less structured tasks: Learning to reason about legal cases*, Contemporary Educational Psychology.

### ➕ Expertise reversal effect (when to switch)
Worked examples lose their advantage — and eventually *hinder* — as expertise grows; advanced learners benefit more from solving problems themselves. **This is the trigger for flipping a learner from worked-examples mode into retrieval/AR drilling.**
**Source:** Kalyuga et al.; *Expertise Reversal Effect* (Cambridge Handbook of Expertise).

### ➕ Pre-testing / errorful generation
Attempting to answer **before** instruction — even when the attempt fails — improves later encoding, *provided corrective feedback follows*. Unlike post-testing, the benefit does **not** depend on retrieval success, so a low hit-rate is expected and fine. A pre-test at first contact is a feature.
**Sources:** Richland, Kornell & Kao (2009); pretesting/errorful-generation literature (Memory & Cognition, 2018–2025).

---

## Explanation & elaboration principles

### ✅ Learning by teaching (protégé effect) / Feynman technique
Preparing to teach — *even when you never actually teach* — produces better recall and organisation than preparing for a test. The Feynman "explain it simply" move works via this mechanism, surfacing gaps where the explanation breaks down.
**Sources:** Nestojko et al. (2014); Koh, Lee & Lim (2018); Fiorella & Mayer (learning-by-teaching).

### ✅ Elaborative interrogation & self-explanation
Asking "why is this true / why does this rule exist?" improves retention. Dunlosky rates both **moderate utility** (not high) — useful supplements, not the backbone.
**Source:** Dunlosky et al. (2013).

---

## Metacognition — the confidence problem

### ⚠️ Self-rated confidence is an unreliable spacing signal (fluency illusion)
Judgments of learning track *ease of processing*, not durable memory. Material that feels fluent is often poorly retained; learners are systematically **overconfident** and don't account for forgetting. **Implication for the protocol:** spacing decisions should key off **objective retrieval success under exam-like conditions** (did the student actually produce the rule/IRAC correctly, unaided), with self-rated confidence as a *secondary* cross-check — not the primary driver.
**Sources:** Koriat & Bjork (2005, 2006), *Illusions of Competence*; Bjork, Dunlosky & Kornell (2013), *Self-Regulated Learning: Beliefs, Techniques, and Illusions*.

### ✅ Low-utility techniques to avoid as primary methods
Rereading, highlighting/underlining, and summarisation are rated **low utility** by Dunlosky — they create fluency without durable learning. Acceptable only as adjuncts to testing/spacing.
**Source:** Dunlosky et al. (2013).

---

## Spaced-repetition algorithm

### ✅ SM-2 specification (verified accurate)
Per-item ease factor starts at **2.5**, floor **1.3**. Intervals: I(1)=1 day, I(2)=6 days, I(n)=round(I(n−1)×EF). Quality graded **0–5** after each review (5 perfect → 0 blackout). EF update: `EF += 0.1 − (5−q)×(0.08 + (5−q)×0.02)`. If quality < 3: reset repetitions to 0 and interval to 1.
**Note:** the competitor repo collapses quality to binary (correct=5/incorrect=0). The full **0–5 scale maps cleanly onto a confidence-plus-hesitation rating** (5 = instant correct; 4 = correct after hesitation; 3 = correct with difficulty; ≤2 = wrong) and is worth using.
**Source:** super-memory.com — *Algorithm SM-2*.

---

## Best practice by circumstance

| Circumstance | Dominant technique | Spacing rule | Key sources |
|---|---|---|---|
| **Learning new things (first contact)** | Pre-test (errorful generation) → **worked examples / direct instruction** → faded examples → first retrieval. Dual coding + concrete examples; manage cognitive load. | Cluster encoding; light same-day retrieval to consolidate. Flip to retrieval-heavy AR once a schema forms (**expertise reversal trigger**). | Nievelstein 2013; Sweller; Richland 2009 |
| **Long-term study (year-round)** | Spaced retrieval + **interleaving** across topics | **SM-2 expanding intervals** (1d→6d→×EF); gap ≈ 5–20% of horizon | Cepeda 2008; Rohrer 2015; SM-2 |
| **Exam study (weeks out)** | The AR protocol — retrieval + **interleaved** topics + past papers | Spacing tied to **objective recall**; gaps ≈ 10–20% of weeks-to-exam | Roediger 2006; Cepeda 2008; Koriat & Bjork |
| **Cram (days out)** | Massed practice **testing** (not re-reading) of high-yield topics + interleaved past-paper problems + sleep | Compressed/near-massed; **do not** use expanding SM-2 intervals; accept the long-term-retention trade-off | Cepeda 2008; spacing/massed literature |

---

## Source list

- Dunlosky, Rawson, Marsh, Nathan & Willingham (2013), *Improving Students' Learning With Effective Learning Techniques*, Psychological Science in the Public Interest.
- Roediger & Karpicke (2006), *Test-Enhanced Learning* / *The Power of Testing Memory*.
- Cepeda, Vul, Rohrer, Wixted & Pashler (2008), *Spacing Effects in Learning*, Psychological Science; Cepeda et al. (2006) meta-analysis.
- Rohrer (2012); Rohrer, Dedrick & Stershic (2015), *Interleaved Practice Improves Mathematics Learning*.
- Sweller (cognitive load theory); Nievelstein et al. (2013), legal-reasoning worked examples; Kalyuga et al. (expertise reversal).
- Richland, Kornell & Kao (2009), pretesting; errorful-generation literature (2018–2025).
- Nestojko et al. (2014); Koh, Lee & Lim (2018) — learning by teaching.
- Koriat & Bjork (2005/2006); Bjork, Dunlosky & Kornell (2013); Bjork & Bjork (2011/2020) — metacognition & desirable difficulties.
- super-memory.com — *Algorithm SM-2*.
