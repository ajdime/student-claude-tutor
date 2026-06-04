# Spec: claude-tutor Vault & Maintenance Skills

**Date:** 2026-05-30
**Status:** Approved design — ready for implementation planning
**Scope:** The Obsidian vault for the `claude-tutor` repo and its maintenance/ingest skills. **Out of scope:** the teaching skills (active-recall-tutor, teach-the-doctrine, mark-my-answer, etc.) — a separate next sub-project that *consumes* this vault.

## Context

`claude-tutor` is a new repo that turns Claude into a teacher/tutor (the inverse of the `obsidian-wiki` "librarian" repo). This spec defines its data substrate: an Obsidian vault that Claude **runs as a database** — the user never edits it by hand. The user's only interaction is dropping files into one inbox folder; Claude maintains, updates, and references everything else. The vault stores both the **content** the tutor teaches from and the **learning history** that drives spaced review.

## Key decisions (resolved during brainstorming)

1. **Two layers:** a CONTENT LIBRARY (what the tutor teaches from) and a LEARNING-HISTORY layer (mastery/spacing ledger + per-session summaries). History depth = *ledger + session logs* (no full transcripts).
2. **`_raw/` is two-track:** transient inputs are distilled; authoritative inputs are preserved verbatim. (Detail below.)
3. **Vault = learning data only.** The 9 files in `reference materials/` stay as repo-level docs; skills reference them rather than the vault holding them.
4. **Minimal plumbing:** only `.env` + `.manifest.json`. No `index.md` / `log.md` / `hot.md` — their roles are covered by folder structure + frontmatter (navigation), the manifest (ingest provenance), and the ledger (what's due, computed live by `status`).
5. **Law/IRAC is the primary use case;** the design is intentionally skewed toward it.

## Repo & vault layout

```
claude-tutor/
├── docs/specs/               # this spec + future specs
├── reference materials/      # the 9 method + design docs (repo-level reference)
├── .claude/skills/           # ported maintenance skills (this spec); teaching skills (later)
├── CLAUDE.md                 # "vault steward" persona (see below)
└── vault/
    ├── .env                  # OBSIDIAN_VAULT_PATH, OBSIDIAN_RAW_DIR, subject list
    ├── .manifest.json        # per-source: hash, track, destination, pages created/updated
    ├── _raw/                 # ← the ONLY folder the user touches; emptied as items are ingested
    ├── _archive/<YYYY-MM>/   # consumed transient originals (provenance / re-distillation)
    ├── resources/<subject>/  # authoritative material kept VERBATIM
    │   └── {rubrics,past-papers,notebooks,statutes-cases}/
    ├── library/<subject>/    # distilled, cross-linked learning content (concept/doctrine/case pages)
    └── history/<subject>/
        ├── ledger.md         # mastery + spacing table — single source of "what's due"
        └── sessions/<YYYY-MM-DD>-<type>.md   # per-session summary
```

`<subject>` examples: `evidence`, `property`, `global-political-economy`. Subjects are created on first ingest.

## Component: the `_raw/` two-track ingest flow

The `ingest` skill scans `_raw/` and classifies each file:

- **Transient** (web clipping, loose learning idea, article) → **distil** into `library/<subject>/` pages (update existing pages + cross-link; never just append duplicates), then **move the original to `_archive/<YYYY-MM>/`**.
- **Authoritative** (rubric, past paper, unit notebook, statute/case) → **move verbatim into `resources/<subject>/<type>/`**. Never rewritten. Optionally create a thin pointer page in `library/` that links to it. This *is* its permanent home (not archived).
- **Safety rule (load-bearing):** because the user never edits the vault, when classification is ambiguous Claude **preserves verbatim** (authoritative track) rather than risk distilling away a source, and logs the decision in the manifest.
- **`_raw/` ends empty** except un-classifiable/failed items, which become the `status` "needs attention" queue. Empty `_raw/` = all caught up.

Every processed source gets a `.manifest.json` entry: `{hash, track, destination_path, pages_created[], pages_updated[], ingested_at}`. The hash enables dedup (re-dropping the same file is a no-op).

## Component: the content library

`library/<subject>/` holds the compiled, cross-linked knowledge (the obsidian-wiki page model: YAML frontmatter — title, type, tags, sources, summary, provenance — + body with `[[wikilinks]]`). Page shape carries over the proven structure: Quick Reference → Doctrine → Cases → Roadmap → Cross-references. Provenance markers: extracted (default) / `^[inferred]` / `^[ambiguous]`. Citations to authoritative facts point at the verbatim file in `resources/`.

## Component: the learning-history layer

- **`history/<subject>/ledger.md`** — the load-bearing object. A table: `topic | confidence | last tested | next review | weak point`. "What's due" = rows where `next review <= today`. Per-subject (not one global file). Updated after each session (by teaching skills, later); read by `status` now.
- **`history/<subject>/sessions/<date>-<type>.md`** — a short summary per session: topics drilled, scores, misses, carryover. Not a transcript. `<type>` ∈ {ar, deep-drill, postmortem, teach, mock}.

"What's due / recent activity" is **computed live** from these files (by `status`, or a future SessionStart hook) — no cached `hot.md`.

## Component: ported maintenance skills

Port from `obsidian-wiki/.claude/skills/`, adapted from "librarian" to "vault steward":

| Skill | Adaptation |
|---|---|
| `setup` | Initialise the vault structure (`_raw/`, `_archive/`, `resources/`, `library/`, `history/`), `.env`, empty `.manifest.json`. |
| `ingest` | The two-track flow above. The core skill. Replaces wiki-ingest's append model with classify → distil-or-preserve. |
| `ingest-url` | Fetch a URL → distil into `library/` (transient track) — for pasting web clippings of learning ideas by link. |
| `research` | Autonomous multi-round web research that builds **teaching-ready** content into `library/<subject>/` (not just a synthesis page). |
| `query` | Answer "what's in the vault about X" by globbing `library/`/`resources/` + grepping frontmatter `summary:` (no index.md). |
| `status` | Live dashboard: pending items in `_raw/`, what's due per `ledger.md`, recent `sessions/`, manifest stats. |
| `lint` | Vault health: orphans, broken `[[wikilinks]]`, contradictions, stale pages, resources missing pointer pages. |
| `cross-linker` | Weave newly-ingested library pages into the graph. |

`tag-taxonomy` optional (consistent tagging). `claude-history-ingest` deferred (teaching skills will log sessions natively).

## Component: the "vault steward" persona (`CLAUDE.md`)

Core rules: maintain a learning database the user never edits; **compile transient inputs, preserve authoritative inputs**; every ingest updates existing pages rather than duplicating; maintain the per-subject history ledger; **never invent statute/case citations — cite the verbatim file in `resources/`** (verify-gate); when classification is ambiguous, preserve rather than distil.

## Data flow

```
user drops file in _raw/
   → `ingest` classifies
       ├─ transient    → distil into library/<subject>/  → original to _archive/
       └─ authoritative → move verbatim to resources/<subject>/<type>/
   → update .manifest.json (+ cross-linker, lint as needed)

(later, teaching sub-project)
teaching skill reads library/ + resources/ + history/ledger
   → runs a session
   → writes history/<subject>/sessions/<date>-<type>.md + updates ledger.md
   → `status` surfaces next due from the ledger
```

## Defaults chosen (flagged, easily changed)

- Consumed transient originals are **archived** (`_archive/<YYYY-MM>/`), not deleted.
- `ledger.md` is **per-subject**, not one global file.
- `_raw/` and `_archive/` carry the `_` system-folder prefix.

## Acceptance / verification

- `setup` produces the folder tree above with valid `.env` + empty `.manifest.json`.
- Dropping a **rubric** PDF in `_raw/` lands it verbatim in `resources/<subject>/rubrics/`, leaves `_raw/` empty, and records a manifest entry — with no paraphrased copy in `library/`.
- Dropping a **web clipping** in `_raw/` produces/updates a `library/<subject>/` page, moves the original to `_archive/`, and records a manifest entry.
- Re-dropping the same file (same hash) is a no-op.
- `status` reports: pending `_raw/` items, due reviews from each `ledger.md`, recent sessions.
- `query "X"` answers from library/resources without an `index.md`.
- An ambiguous file is preserved verbatim, not distilled, with the decision logged.

## Open questions

- None blocking. Subject list seeding (pre-create law subjects vs create-on-first-ingest) to be decided at `setup` implementation — default: create-on-first-ingest.