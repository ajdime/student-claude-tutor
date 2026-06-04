# Spec: claude-tutor Phase 1 — Teaching Layer

**Date:** 2026-05-31
**Status:** Approved design — ready for implementation planning
**Builds on:** `docs/specs/2026-05-30-tutor-vault-design.md` (Phase 0 — vault + maintenance skills, built & verified 2026-05-31)
**Scope:** The teaching/learning-history layer that *consumes* the Phase 0 vault — the spacing engine, the ledger/session schemas, the diagnostic, six teaching skills, adaptive difficulty, and the `status`/`lint` integration. **Out of scope:** Phase 2 dashboard; any new MCP/plugin work; changes to the Phase 0 ingest/library model beyond what the teaching skills read.

---

## 1. Context & overview

Phase 0 gave the vault a content layer (`library/`, `resources/`) and a learning-history *shell* (`history/<subject>/ledger.md`, `history/<subject>/sessions/`) that nothing yet writes. Phase 1 fills that shell: it makes Claude run active-recall study sessions, score them objectively, and drive spaced review off the result.

The teaching layer **reads** `library/<subject>/`, `resources/<subject>/`, and `history/<subject>/ledger.md`; it **writes** the ledger, `history/<subject>/sessions/`, and `library/<subject>/practice/` (generated hypos). It teaches from its training corpus + library content and does **not** read the student's exam notebooks during a session (the session tests recall, not Claude's knowledge — `active-recall-with-claude.md`). All citations are verify-gated against `resources/` (CLAUDE.md rule 4; §11).

**Components:** a scheduling engine (§3) defined by a normative ledger contract (§4) and a session-summary contract (§5); six skills (§6) — `diagnostic`, `active-recall`, `deep-drill`, `post-mortem`, `mark-my-answer`, `hypo`; adaptive difficulty (§9); and integration that **rewrites `status`** and **extends `lint`** (§10). The guard hook is left at its Phase 0 responsibilities (zone rules + JSON manifest) — see §10 for why ledger integrity lives in `lint`, not the hook.

**Build order (engine-first, and one breaking migration up front):**
1. **Rewrite `status` Part B** to parse the new ledger by header name (breaking migration — must land *before* any new-format ledger is written; see C1 in §12).
2. Ledger contract + scheduling engine reference (§3, §4).
3. `lint` ledger-audit extension (§10).
4. `mark-my-answer` + the shared grading rubric snippet it owns (§6, §7).
5. `diagnostic` (§6).
6. `active-recall`, `deep-drill`, `post-mortem` (§6).
7. `hypo` (§6, §8).
8. Evals — one trigger + one functional per skill, plus the e2e (§11).

---

## 2. Learning-science constraints (load-bearing)

All trace to `reference materials/`:

- **Spacing is driven off objective retrieval success, not self-rated confidence** (the fluency illusion makes confidence unreliable). Confidence is a *secondary cross-check*; high confidence + a wrong answer is the strongest re-test signal. (`active-recall-with-claude.md`)
- **Practice testing + distributed practice are co-equal top techniques; interleave topics, don't block them** — mixing problem types within a session trains the discrimination skill exams demand. (`learning-science-evidence-base.md`)
- **Do not use expanding SM-2 intervals for a short (cram) horizon** — they are right for long-horizon learning and wrong near an exam; size the gap to the time-to-exam (Cepeda 2008). This directly shapes §3 and the no-exam-date fallback. (`learning-science-evidence-base.md`)
- **The tutor does not read exam notebooks during a session.** (`active-recall-with-claude.md`)
- **Verify-gate citations** — never assert a statute/case citation from memory; confirm against a verbatim file in `resources/` or mark it unverified. (CLAUDE.md rule 4)

---

## 3. Scheduling engine — adaptive exam-anchored Leitner (box-only)

**State per topic:** a single integer `box ∈ 0–4` (plus the bookkeeping columns in §4). The box is both the interval selector and the priority key; there is no per-item ease factor.

**Interval:**
```
next_review = last_tested + max(1 day, round(days_until_exam × fraction[box]))
```
Default `fraction = {0: 0.03, 1: 0.07, 2: 0.15, 3: 0.30, 4: 0.50}` (tunable, §13). Because the interval is a fraction of *remaining* time, spacing auto-compresses as the exam approaches — the Cepeda behaviour, without manual rescaling.

**Box moves (from the §7 3-outcome grade):**

| Grade | Box move |
|---|---|
| `mastered` | +1 (cap 4) |
| `shaky` | stay |
| `missed` | −2 (floor 0) |
| `confidence = 3 ∧ missed` ("felt sure, wrong") | force box 0 **and** flag as weakest |

**Shaky-trap guard (review C3/S2):** the row carries a `shaky_run` counter (consecutive `shaky` grades). On the **3rd** consecutive `shaky` (tunable), treat as a lapse: drop one box, increment `lapses`, reset `shaky_run`, and flag the topic for `deep-drill`. This stops a chronically-shaky high-★ topic from hiding inside the due deck at a fixed box forever. Any `mastered` or `missed` resets `shaky_run` to 0.

**Daily session cap (review C3 pile-up):** when the due set on a given day exceeds the session budget (default **8 items**, tunable), the session draws the highest-priority items first — order by **★ frequency desc, then box asc** (lowest box = most at-risk) — and the overflow rolls to the next day. This prevents the final fortnight collapsing into "the whole syllabus, every day" once all fractions approach the 1-day floor.

**Exam-date edge cases:**
- **Computed date ≥ exam_date:** collapse to a single **"final pre-exam pass"** (scheduled exam-eve), never past the exam.
- **`exam_date ≤ today` (stale/resit):** do **not** silently schedule "tomorrow forever" — fall back to the flat interleave default below **and** surface the stale anchor in `status`/`lint`.
- **No `exam_date` set:** use a **flat interleave gap** (default **4 days**, tunable) — **not** an expanding ladder (review C4: expanding intervals violate the cram constraint, and "no exam date yet" usually means *early*, not far-out). `exam_date` lives in ledger frontmatter (§4); the user sets it per subject.

---

## 4. Ledger schema — the normative contract

`history/<subject>/ledger.md`, one per subject. This is the single contract every skill writes to and `lint` audits.

```markdown
---
subject: evidence
exam_date: 2026-06-15
updated: 2026-05-31
---

| topic | box | last_tested | next_review | last_score | confidence | shaky_run | lapses | first_seen | star | weak_point | page |
|-------|-----|-------------|-------------|------------|------------|-----------|--------|------------|------|------------|------|
| Hearsay | 2 | 2026-05-29 | 2026-06-02 | shaky | 2 | 1 | 0 | 2026-05-20 | ★★★ | s59 exceptions | [[hearsay]] |
```

**Column rules:**
- `box ∈ 0–4`
- `last_tested`, `next_review`, `first_seen` — ISO `YYYY-MM-DD`
- `last_score ∈ {mastered, shaky, missed}`
- `confidence ∈ {1, 2, 3}`
- `shaky_run`, `lapses` — non-negative integers
- `star ∈ {★, ★★, ★★★}` — past-paper frequency, set at diagnostic
- `weak_point` — free-text note (may be empty)
- `page` — optional `[[wikilink]]` to the library page (may be empty; aliased form `[[page|alias]]` permitted)
- Frontmatter: `subject`, `exam_date` (ISO date or empty), `updated` (ISO date)

`first_seen` distinguishes "new, expected-low" from "old, regressing" (review S2). `last_tested` is a single timestamp; full retrieval *history* lives in session summaries (§5) — trend logic that needs more than the latest outcome reads those, by design.

---

## 5. Session-summary schema

`history/<subject>/sessions/<YYYY-MM-DD>-<type>.md`, `type ∈ {ar, deep-drill, postmortem, diagnostic}` (no `mock` — review S3, YAGNI).

Frontmatter: `subject`, `type`, `date`, `duration_min`. Body:
- **Topics drilled** — per topic: outcome (`mastered/shaky/missed`), confidence (1–3), and the highest difficulty band reached (§9).
- **Misses / weak points** — what was missed and the corrected point.
- **Carryover** — the topics that become next session's warm-up (anything graded `missed`/`shaky`, plus any `confidence=3 ∧ missed`).

A summary, not a transcript. The per-topic outcome+confidence captured here is the granularity downstream logic relies on (review Y4).

---

## 6. The six skills

| Skill | Trigger (examples) | Reads | Writes | Notes |
|---|---|---|---|---|
| `diagnostic` | "baseline / session 0 for `<unit>`" | past papers, library, unit roadmap | new ledger rows + a `diagnostic` session summary | Cold-rates topics to **seed** the ledger. Sets `star`, `first_seen=today`, `last_tested=today`, computes `next_review`. Initial box from the cold grade: `missed→0`, `shaky→1`, `mastered→2` (never higher — even a known topic needs ≥1 pre-exam pass). |
| `active-recall` | "ready for `<unit>` AR" | ledger (due rows), library | ledger + `ar` summary | **Default daily** session. Pulls the due deck (§3 cap + priority), **interleaves** topics. Mode A. |
| `deep-drill` | "deep drill on `<topic>`" | ledger row, library | ledger + `deep-drill` summary | One topic, all five modalities. Mode B. Target of the shaky-trap escalation. |
| `post-mortem` | "post-mortem `<unit>` paper" | `resources/<subject>/past-papers/`, ledger | ledger + `postmortem` summary | Walks a real past paper question-by-question. Mode C. |
| `mark-my-answer` | "rate my answer" | the topic's model rule/IRAC | (returns a grade; no session file) | **Owns the grading rubric** (§7). Atomic; the session skills inline-reference its rubric so judgement is consistent. |
| `hypo` | "make me a hypo on `<topic>`", "generate a practice problem" | past papers, `resources/`, library, ledger | `library/<subject>/practice/<date>-<slug>.md` | Generates exam-style fact patterns (§8). Standalone **and** invoked by the session skills when a topic has no past-paper hypo. |

---

## 7. `mark-my-answer` — the shared grading rubric

`mark-my-answer` is the **single home** of the `{mastered, shaky, missed}` vocabulary and the rubric that produces it. It takes the student's answer + the topic's model rule/IRAC and returns exactly one grade, plus records the student's 1–3 confidence.

**Rubric (objective-first, per §2):**
- `mastered` — rule/IRAC produced **unaided, fast, complete**.
- `shaky` — correct but **slow / incomplete / needed a prompt**.
- `missed` — wrong, or only correct after being told.
- Confidence is recorded separately as the cross-check; `confidence=3 ∧ missed` triggers the §3 "force box 0" rule.

**Anti-drift mechanism (review C2/S4/Y2, as decided):** ledger integrity does **not** rest on the guard hook. It rests on three legs that actually bite:
1. **`lint` audits the whole ledger table out-of-band** (full-file context; can report/repair) — §10.
2. **One shared rubric snippet** owned by `mark-my-answer`; the session skills reference it by inlining the same snippet (single source of the grade vocabulary), so grading *judgement* is consistent, not just row format.
3. **One functional eval per skill** asserts the skill emits a contract-valid ledger row and (for session skills) a conformant summary, and that a known answer fed through each session skill yields the same grade `mark-my-answer` alone would give.

---

## 8. `hypo` — exam-style hypothetical generator

**Purpose:** generate fresh, gradable exam-style fact patterns — the "constructed mini-hypo" the session template already assumes.

**Output per hypo** (saved to `library/<subject>/practice/<date>-<slug>.md`):
- **Fact pattern** — the problem statement (the fiction itself needs no citation).
- **Hidden model IRAC skeleton** — for `mark-my-answer` to score against; revealed only after the attempt.
- **Metadata (frontmatter):** `type: practice-hypo`, `provenance: generated` (clearly **synthetic** — never confusable with a real past paper in `resources/.../past-papers/`), `target_topics` (`[[wikilinks]]`), `difficulty` band, and `sources` (the past papers / resources / library pages it drew on).

**Verify-gate:** the **Rule** portion of the model IRAC names statutes/cases — every such citation must resolve to a `resources/.../statutes-cases` file or be marked unverified (§11). The fact pattern is exempt (it's fiction).

**Targeting:** takes an explicit topic; with none given, defaults to the **weakest *due* topics** from the ledger (lowest box among due). Difficulty defaults to the target topic's box (low box → foundational; high box → harder, multi-issue), overridable by `harder`/`easier`.

**Storage note:** `library/<subject>/practice/` is under the existing `library/` zone, so no guard-hook zone change is needed. `lint` treats `provenance: generated` pages as a distinct class (not subject to the "every resource needs a pointer page" rule, and never cited as authoritative).

---

## 9. Adaptive difficulty

Three difficulty bands: **foundational** (single-issue, cued), **standard** (the default exam-level question), **hard** (multi-issue, fewer cues, curveball facts). The session starts a topic at the band implied by its box (low box → foundational; high box → hard).

Manual controls (from `active-recall-with-claude.md`): `harder` · `easier` · `drill me more on this` · `move on` · `rate my answer` · `switch to <modality>`.

Plus **within-session auto-nudge**: difficulty band steps **up** after ~2 consecutive `mastered` on an item (Bjork desirable difficulty), **down** after a `missed`. The consecutive counter is **session-scoped only** (review Y3) — it is not persisted and resets each session. Difficulty shapes the **questions only; it never touches the box** (the box moves solely on the §7 grade), keeping grade→box clean.

---

## 10. Integration: `status` rewrite + `lint` extension

**`status` (breaking migration — review C1):** the shipped `status` Part B hardcodes the old 5-column ledger and finds "due" by column *position*; against the §4 schema it would silently report "nothing due." Phase 1 **rewrites `status` Part B** to:
- parse the ledger by **header name**, not position;
- compute "due" from `next_review <= today`;
- apply the §3 daily cap + priority ordering when listing what to study;
- surface **stale `exam_date`** (≤ today) and topics flagged for `deep-drill` (shaky-trap).
This rewrite lands **first** in the build order, before any new-format ledger exists.

**`lint` extension:** add a ledger-audit pass that validates the §4 contract across the whole table (column set, value domains, ISO dates, `box`/`confidence`/`star` ranges, derivable `next_review`), reports orphan/contradictory rows, and flags stale exam anchors. This is where ledger integrity is enforced (full-file context; can repair) — **not** the guard hook.

**Guard hook:** unchanged. It keeps enforcing vault-zone rules and the JSON `.manifest.json` schema (what it does robustly). It is **not** extended to parse markdown ledger rows (review C2: a PreToolUse hook receives only the changed fragment on `Edit` — no header, no table context — so row validation there is brittle theatre).

---

## 11. Verify-gated citations during sessions (review S5)

Because the tutor cannot read the exam notebook mid-session (§2), it must not assert citations from memory. Session rule, enforced in every session skill and `hypo`:

> Any case name or statute section named in a question, a model answer, or a hypo's Rule section must resolve to a file in `resources/<subject>/statutes-cases/` (by wikilink/grep). If it cannot be confirmed, mark it `^[unverified]` and do not present it as authoritative.

A functional eval feeds a scenario that tempts a from-memory citation and asserts the skill either confirms against `resources/` or marks it unverified.

---

## 12. Review findings folded in

From the 2026-05-31 critical review (severity in brackets):

- **[C1]** `status` schema mismatch → §10 rewrite, first in build order.
- **[C2/S4/Y2]** Hook is the wrong layer for ledger rows → §7/§10 (lint + shared rubric + evals; hook unchanged).
- **[C3]** Box-math edge cases → §3 (negative-horizon branch, daily cap + priority, shaky-trap guard).
- **[C4]** No-exam-date fallback contradicted cram evidence → §3 flat interleave (not expanding).
- **[S1]** Diagnostic must compute `next_review` and map cold grade → initial box → §6.
- **[S2]** Ledger gaps → §4 adds `shaky_run`, `lapses`, `first_seen`.
- **[S3]** Orphan `mock` type dropped → §5.
- **[S5]** No session-time verify-gate → §11.
- **[Y1]** 5 boxes retained — the box is the `fraction[box]` selector and priority key, not redundant; noted that the `−2` step is inert from boxes 0–1 (the fraction does that work).
- **[Y3/Y4]** Auto-nudge scoped session-only (§9); session-summary granularity confirmed sufficient (§5).

---

## 13. Tunable defaults (flagged, easily changed)

`fraction[]` ladder · box count (5) · shaky-trap threshold (3) · daily session cap (8) · `missed` step (−2) · no-exam-date flat gap (4 days) · auto-nudge threshold (2 consecutive).

---

## 14. Acceptance / verification

- **`status` migration:** after the Part B rewrite, `status` correctly surfaces a due §4-format row and reports "nothing due" only when truly nothing is due. (eval pins the column contract)
- **Diagnostic seeds:** running `diagnostic` for a subject creates ledger rows with `box`, `star`, `first_seen=today`, `last_tested=today`, and a non-null `next_review`; produces a `diagnostic` session summary.
- **Engine:** an `active-recall` session that grades a topic `mastered` raises its box and pushes `next_review` out; `missed` lowers it; `confidence=3 ∧ missed` forces box 0 and flags weakest; a 3rd consecutive `shaky` drops a box and flags for `deep-drill`.
- **Exam edges:** `exam_date ≤ today` falls back without scheduling "tomorrow forever" and is surfaced; no `exam_date` uses the flat gap, not an expanding ladder; a computed date past the exam collapses to one final pre-exam pass.
- **Pile-up cap:** when due items exceed the session budget, the session draws by ★-then-box priority and rolls the overflow forward.
- **Grading consistency:** the same answer fed through `active-recall`, `deep-drill`, and `post-mortem` yields the grade `mark-my-answer` alone gives.
- **Hypo:** `hypo` produces a `library/<subject>/practice/` page marked `provenance: generated`, with a hidden model IRAC whose Rule citations resolve to `resources/` or are marked `^[unverified]`; `lint` does not demand a pointer page for it.
- **Verify-gate:** a session skill tempted into a from-memory citation either confirms it against `resources/` or marks it `^[unverified]`.
- **lint:** detects a malformed ledger row, a stale `exam_date`, and a contradictory schedule.

---

## 15. Open questions

- None blocking. `exam_date` seeding is manual per subject (the user sets it); `diagnostic` can prompt for it on first run for a subject. The diagnostic's initial-box mapping (§6) and the §13 defaults are the most likely tuning targets after first real use.

---

*Note: this repo is not a git repository (Phase 0 was built without git), so this spec is saved as a file but not committed. If git is initialised later, commit this design doc and the Phase 0 docs together.*
