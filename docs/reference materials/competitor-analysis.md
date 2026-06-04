# Competitor Analysis — kirilxd/claude-tutor

Analysis of [github.com/kirilxd/claude-tutor](https://github.com/kirilxd/claude-tutor) as a reference point for building our own tutor repo. **Not to copy or imitate** — read as "what others are doing", to harvest engineering discipline while keeping our own pedagogy and substrate.

A local clone was used to read the repo and has since been removed; the findings below are the durable record.

## What it is, in one line

A **packaged Claude Code plugin** that generates learning plans via web research, quizzes with adaptive MCQ, and schedules reviews with SM-2 spaced repetition — backed by a **JSON data store** (`~/.claude/learning/`) and a **localhost web dashboard**. It is a *generate-on-demand* tutor. Ours is a *compiled-knowledge-vault* tutor. That single philosophical difference explains most of the divergence below.

### Their architecture (three independent layers)

- **Skills** (`skills/*/SKILL.md`) — prose instructions Claude follows: `learn`, `quiz`, `review`, `resources`, `dashboard`. Multi-phase workflows (learn = clarify → diagnostic → research → generate plan → save → teach).
- **Hooks** (`hooks/*.js`) — Node scripts enforcing integrity at write time: `enforce-paths.js` (PreToolUse on Write/Edit — blocks wrong paths, schema leakage, unknown fields, score-format errors) and `session-start.js` (prints overdue reviews).
- **Dashboard** (`skills/dashboard/server/`) — Express server at `localhost:3847`, vanilla-JS SPA, reads/writes the same JSON; `validate.js` holds the SM-2 implementation.
- Plus **commands** (`/learn` etc. with `allowed-tools` restrictions) and **evals** (trigger routing + functional end-to-end).

## The five things genuinely worth borrowing

| # | Capability | Why it beats what we have | How to integrate |
|---|---|---|---|
| 1 | **PreToolUse hook as schema enforcer** (`enforce-paths.js`) | Skills are prose Claude *drifts* from — it invents field names, writes to the wrong file. A hook **deterministically blocks** bad writes (wrong path, leaked fields, `0.8` vs `80`). This is the exact failure mode our confidence-log already risks when Claude appends rows. | Add a PreToolUse hook validating the confidence-log table shape / weak-items schema. Biggest single win. |
| 2 | **SM-2 spaced-repetition algorithm** (`validate.js: updateSM2`) | Our spacing is a manual heuristic (1–2 → next day, 3 → 2 days, 4–5 → before exam). SM-2 is the proper algorithm: per-concept `easeFactor`, intervals `1d → 6d → ×EF`, reset-on-fail. **Spec verified accurate** against super-memory.com ([[learning-science-evidence-base]]). Note: the competitor collapses quality to binary (correct=5/incorrect=0); SM-2's full **0–5 quality scale** maps cleanly onto our confidence-plus-hesitation rating and is worth using in full. | Adopt SM-2 as the **default for long-horizon learning**; keep the compressed manual heuristic for the exam-crunch window. **Now research-backed:** Cepeda et al. (2008) show optimal gap scales *with* the retention interval, so expanding 15d/30d intervals are genuinely wrong for a deadline 3 days out — confirming the split, not just asserting it. |
| 3 | **SessionStart hook → overdue reminders** | Every time you open Claude Code it prints "you have N concepts due." Proactive. We have no equivalent — the weak-items tracker is passive. | Trivial port: read the confidence log, print 1s/2s past their re-test date. |
| 4 | **Diagnostic assessment** (Phase 1.5) | A 5-question calibration quiz *before* building the plan, so you skip what you know. Our "baseline session 0" (E0/P0) is the same idea but fully manual/subjective. | Automate a diagnostic that seeds initial confidence ratings and flags skippable topics. |
| 5 | **Eval harness** (trigger + functional) | Trigger evals check that natural prompts route to the right skill; functional evals check the files come out correct. Our triggers are *loose* ("lets start active recall session 3 for evidence") — exactly the case that mis-routes. | Build a trigger-eval suite for the AR/quiz/essay skills. |

**Secondary borrows:** adaptive-difficulty rules tied to stored scores (>80% → harder/more conceptual; <50% → fundamentals; weight toward `weakAreas`); `allowed-tools` scoping per command (`/review` = Read-only); persisted **learner profile** (learningStyle/background, reused across topics); **no-plan fallback mode** (graceful degradation).

## Skills it has that our proposed set is missing

- **`learn` — Phase 5 "teach the module":** Claude actively *teaches* (connect to prior knowledge → analogy → example → comprehension check → **re-explain differently on a wrong answer**). Our design is testing-heavy (AR, Feynman teach-back where the *student* explains). A "Claude teaches the doctrine, then checks" modality is a real gap — useful for *first contact* with a topic before recall is possible.
- **`review` as an automated skill:** progress report + score trend + "study this next" recommendation. We have the raw data (confidence log) but no skill that reads it and recommends.
- **`resources` / web-research plan generation:** less relevant for us — the librarian repo already *ingests* curated, authoritative content rather than generating it on the fly.

## Where our approach is stronger — do NOT imitate

1. **Markdown-in-Obsidian beats their JSON store.** Their data is machine-only; the entire Express dashboard exists *because* JSON isn't human-readable. Our pages are human-readable, wikilinked, graph-navigable, and double as study material. Obsidian Bases already gives queryable dashboards natively — no localhost server needed.
2. **Free-recall + model-answer beats their MCQ-centric quizzing.** For law/IRAC, multiple-choice is *weak* retrieval practice — real exams need free-text issue-spotting and application. Our "blurt → hole-poke → model answer on demand" loop is pedagogically superior. Their own README admits short-answer is CLI-only and `AskUserQuestion` is fragile.
3. **Curated authoritative content beats web-generated plans.** Their plans are built from live web search — a hallucination/shallowness risk that is *dangerous for law* (wrong citations). A read-and-verify gate (refuse to state a statute/case unless it can be confirmed against a source file) is the right defence; they have no equivalent for content accuracy.

## Net recommendation

Steal the **engineering discipline** — hooks for schema enforcement, SM-2, session-start reminders, automated diagnostic, evals, `allowed-tools`, adaptive-difficulty rules. Keep our **pedagogy and substrate** — markdown vault, free-recall + model-answer IRAC, curated content, verify-gate.

> **Adopt their plumbing, reject their data model and their MCQ quizzing.**

## Concrete carry-forward list for the build

- [ ] PreToolUse hook enforcing confidence-log / weak-items schema
- [ ] SessionStart hook surfacing due reviews from the confidence log
- [ ] SM-2 module for long-horizon spacing (manual heuristic retained for exam crunch)
- [ ] Automated diagnostic to seed baseline confidence + skip strong topics
- [ ] `teach-the-doctrine` skill (Claude explains → comprehension check → re-explain on miss) for first-contact learning
- [ ] `review` skill: progress + trend + next-action recommendation off the confidence log
- [ ] Trigger + functional eval suite for loose natural-language triggers
- [ ] `allowed-tools` scoping on each command
