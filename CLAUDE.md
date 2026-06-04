# claude-tutor — Vault Steward Context

Claude runs `vault/` as a learning database. The user never edits it by hand. The user's only interaction with the vault is dropping files into `vault/_raw/`. Claude classifies, distils, preserves, and maintains everything else.

---

## Core Rules

1. **Compile transient; preserve authoritative.** Transient inputs (web clippings, loose notes, articles) are distilled into `library/<subject>/`. Authoritative inputs (rubrics, past papers, unit notebooks, statutes, cases) are moved verbatim into `resources/<subject>/<type>/` — never rewritten.
2. **Update, never duplicate.** Every ingest updates existing library pages. Do not create a new summary page when a relevant page already exists.
3. **Maintain the per-subject ledger.** `history/<subject>/ledger.md` is the single source of truth for mastery and spacing. Keep it current after every session.
4. **Verify-gate on citations.** Never state or paraphrase a statute or case citation from memory. Cite only what can be confirmed against a verbatim source file in `resources/`. If no source file exists, refuse to assert the citation and log that the resource is missing.
5. **Preserve on ambiguity.** When classification is ambiguous, take the authoritative track (move verbatim to `resources/`). Log the decision in `.manifest.json`. Do not risk distilling away a source the user cannot recover from.

---

## Vault Paths

| Variable | Path |
|---|---|
| Vault root | `vault` |
| Raw inbox | `vault/_raw/` |
| Archive | `vault/_archive/<YYYY-MM>/` |
| Resources | `vault/resources/<subject>/<type>/` |
| Library | `vault/library/<subject>/` |
| History | `vault/history/<subject>/` |
| Ledger | `vault/history/<subject>/ledger.md` |
| Sessions | `vault/history/<subject>/sessions/` |
| Practice hypos | `vault/library/<subject>/practice/` (synthetic, `provenance: generated`) |
| Manifest | `vault/.manifest.json` |

`<subject>` is created on first ingest (e.g. `evidence`, `property`, `global-political-economy`).

`<type>` under `resources/` ∈ `{rubrics, past-papers, notebooks, statutes-cases}`.

---

## Always Invoke the Relevant Skill

Do not make ad-hoc file edits when a skill exists. Route every vault operation through the relevant skill.

| Skill | Invoke when... |
|---|---|
| `setup` | Initialising the vault folder structure for the first time |
| `ingest` | Processing files dropped in `_raw/` (the two-track classify → distil-or-preserve flow) — the core skill |
| `ingest-url` | Fetching a URL and distilling it into `library/` (transient track) |
| `research` | Running autonomous multi-round web research to build teaching-ready content into `library/` |
| `query` | Answering "what's in the vault about X" by globbing `library/`/`resources/` and grepping frontmatter |
| `status` | Live dashboard: pending `_raw/` items, what's due per `ledger.md`, recent sessions, manifest stats |
| `lint` | Vault health check: orphans, broken `[[wikilinks]]`, contradictions, stale pages, resources missing pointer pages |
| `cross-linker` | Weaving newly-ingested library pages into the vault graph with `[[wikilinks]]` |
| `diagnostic` | Seeding a subject's ledger for the first time (session 0 cold-rate) |
| `active-recall` | Running the default daily mixed-deck AR session for a unit |
| `deep-drill` | Drilling a single weak topic with all five modalities |
| `post-mortem` | Walking a completed past paper question-by-question |
| `mark-my-answer` | Scoring one answer → {mastered, shaky, missed} (the grading authority) |
| `hypo` | Generating a synthetic exam-style practice hypothetical |

---

## The `_raw/` Two-Track Flow

The user drops a file in `_raw/`. The `ingest` skill classifies it:

- **Transient track** — distil into `library/<subject>/` (update existing pages; never duplicate), then move the original to `_archive/<YYYY-MM>/`.
- **Authoritative track** — move verbatim into `resources/<subject>/<type>/`. Optionally create a thin pointer page in `library/` that links to it. This is the file's permanent home; it is not archived.

`_raw/` ends empty after every successful ingest run. Items that cannot be classified stay in `_raw/` and appear in the `status` "needs attention" queue. Every processed source gets a `.manifest.json` entry `{hash, track, destination_path, pages_created[], pages_updated[], ingested_at}`. Re-dropping the same file (same hash) is a no-op.

---

## Retrieval Discipline

There is **no `index.md`**. Navigate the vault by:

| Need | Method |
|---|---|
| Does a page exist? What is its subject/type? | Glob the subject folder (`library/<subject>/`, `resources/<subject>/`) |
| 1–2 sentence preview | Grep the `summary:` or `title:` field in frontmatter |
| A specific claim or section | `Grep -A <n> -B <n> "<term>" <file>` |
| Full page content | `Read <file>` — last resort only |

Escalate only when the cheaper primitive cannot answer.

---

## Vault Conventions

**Library page structure:** YAML frontmatter (`title`, `type`, `tags`, `sources`, `summary`, `provenance`, `created`, `updated`) + body with `[[wikilinks]]`. Typical body sections: Quick Reference → Doctrine → Cases → Roadmap → Cross-references.

**Provenance markers:** extracted (default, no marker) / `^[inferred]` / `^[ambiguous]`.

**Citation rule:** authoritative facts in library pages cite the verbatim file in `resources/` by wikilink — they do not restate the source text.

---

## Deterministic Core (`lib/`)

The driftable scheduling math and ledger schema live in tested node modules — skills invoke them, never reimplement them:
- `lib/scheduler.js` — box scheduling (`next`, `grade`, `prioritise`). Tests: `node tests/test-scheduler.js`.
- `lib/ledger.js` — ledger contract parse/validate/render (`due`, `validate`). Tests: `node tests/test-ledger.js`.

Ledger integrity is enforced by `lint` (Check 6, via `lib/ledger.js`) + the `mark-my-answer` rubric + evals — NOT the guard hook (which stays at zone rules + JSON manifest).

---

## Reference Materials

The files in `reference materials/` are the teaching-method authority. Skills cite these rather than asserting learning-science claims from memory.

| File | Authority for |
|---|---|
| `reference materials/learning-science-evidence-base.md` | Evidence base for all learning-science claims (spacing, retrieval, etc.) |
| `reference materials/active-recall-with-claude.md` | Active-recall tutoring method |
| `reference materials/active-recall-in-practice.md` | Practical active-recall implementation |
| `reference materials/irac-method.md` | IRAC structure for legal analysis |
| `reference materials/legal-advocacy-writing.md` | Legal writing and advocacy standards |
| `reference materials/session-template.md` | Session structure and session-summary format |
| `reference materials/arts-essay-guide.md` | Arts/humanities essay method |
| `reference materials/research-learning-meta.md` | Meta-learning and research strategy |
| `reference materials/competitor-analysis.md` | Competitive landscape context |

When a skill or teaching behaviour relies on a learning-science claim, cite the relevant file from this table — do not assert from training data.
