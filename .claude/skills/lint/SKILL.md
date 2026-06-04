---
name: lint
description: >
  Vault content health check. Use this skill when the user wants to check the vault for issues,
  find broken wikilinks, find orphaned library pages, detect contradictions, identify stale content,
  or check that every resource in resources/ has a pointer page in library/. Triggers on:
  "lint the vault", "check the vault for broken links", "vault health check", "find orphan pages",
  "audit the vault", "check my vault for issues", "what needs fixing in the vault".
---

# Lint — Vault Content Health Audit

> **Scope:** lint covers CONTENT health only — broken wikilinks, orphan pages, contradictions, stale pages, resources missing a library pointer page, and the ledger contract & schedule health (Check 6). It does NOT test skills, hooks, evals, or any code behaviour. For skill/hook verification use the eval suite.

You are performing a read-only health check on the vault. Use only Read, Glob, and Grep. Do not write, move, or edit any file.

---

## Before You Start

Orient yourself with cheap primitives:

1. Glob `vault/library/**/*.md` — collect all library pages.
2. Glob `vault/resources/**/*` — collect all resource files (non-.md files are the authoritative originals).
3. Grep frontmatter `summary:` fields across `vault/library/` to understand coverage without reading every page body.

There is no `index.md`. Navigate by globbing and grepping, not by reading everything in full. Escalate to a full Read only when a cheaper primitive cannot answer.

---

## Check 1: Broken Wikilinks

Find `[[wikilinks]]` that point to a page that does not exist in the vault.

**How to check:**
- Grep `\[\[.*?\]\]` across all `.md` files in `vault/library/` to collect every link target.
- For each extracted target, check whether a corresponding `.md` file exists in `vault/library/` (or `vault/resources/` for resource wikilinks).
- A link is broken if no matching file exists.

**Scope note:** wikilinks in library pages normally point to other library pages or to resource files. A link to a non-existent path is a broken link regardless of which zone it targets.

**Report format:**
```
- vault/library/<subject>/<page>.md — [[target]] does not exist
```

---

## Check 2: Orphan Library Pages

Find library pages that no other library page links to. These are knowledge islands disconnected from the vault graph.

**How to check:**
- For each page in `vault/library/`, grep the rest of `vault/library/` for `[[<page-stem>]]` references.
- A page is an orphan if it has zero incoming wikilinks from other library pages.

**Note:** resource files in `vault/resources/` are not expected to have incoming wikilinks to each other — this check applies to `vault/library/` pages only. A library page with zero incoming links is an orphan even if a resource file exists on the same topic.

**Report format:**
```
- vault/library/<subject>/<page>.md — no incoming wikilinks
```

---

## Check 3: Contradictions

Flag claims that conflict across library pages. This is best-effort — not every contradiction can be detected mechanically.

**How to check:**
- Focus on pages that share tags or are heavily cross-referenced (many incoming wikilinks).
- Grep for signal phrases: "however", "in contrast", "contrary to", "despite", "but see", "overruled".
- Read the surrounding context to determine whether the contrast is acknowledged (a deliberate "but see" comparison) or unacknowledged (two pages making mutually exclusive claims without cross-referencing each other).
- Flag unacknowledged contradictions only.

**Report format:**
```
- vault/library/<subject>/<page-a>.md claims "<X>" — conflicts with vault/library/<subject>/<page-b>.md which claims "<not-X>" (unacknowledged)
```

---

## Check 4: Stale Pages

Flag library pages whose `updated:` frontmatter date is old relative to when they were likely last relevant.

**Heuristic:**
- A library page is stale if its `updated:` date is more than 180 days before today (2026-05-31).
- If a library page's `sources:` list includes a resource file that has been modified more recently than the page's `updated:` date, flag it as stale due to source drift.

**How to check:**
- Grep `^updated:` across `vault/library/` to collect dates.
- Compare each date to 2026-05-31. Flag pages with `updated:` before 2025-11-30.
- For pages with resource sources, note if the resource file's last-modified date (if determinable via Bash stat) is more recent than `updated:`.

**Report format:**
```
- vault/library/<subject>/<page>.md — updated: 2024-06-01 (180+ days ago)
- vault/library/<subject>/<page>.md — source vault/resources/<subject>/<type>/<file> modified after last page update
```

---

## Check 5: Resources Missing a Pointer Page

Every file in `vault/resources/` may optionally have a thin pointer page in `vault/library/<subject>/`. When a resource has no pointer page at all, teaching content cannot easily cross-link to it and it becomes invisible to the vault graph.

**How to check:**
- Glob `vault/resources/<subject>/<type>/` for all resource files.
- For each resource file, check whether any library page under `vault/library/<subject>/` contains a `[[wikilink]]` referencing that file by name (or a matching stem).
- A resource with no such pointer anywhere in `vault/library/` is flagged as missing a pointer page.

**Note:** a pointer page need not be a dedicated page — a wikilink to the resource file from any library page in the same subject counts. Flag only resources with zero incoming wikilinks from any library page.

**Report format:**
```
- vault/resources/<subject>/<type>/<file> — no pointer page or wikilink in vault/library/<subject>/
```

---

## Check 6: Ledger Contract & Schedule Health

Every `vault/history/<subject>/ledger.md` must satisfy the Phase 1 contract (spec §4). Use the deterministic validator — do not eyeball the table.

**How to check:**
- `find vault/history -name "ledger.md" -type f`
- For each ledger, run:
  ```bash
  node lib/ledger.js validate "<ledger-path>" "<today>"
  ```
  where `<today>` is the `currentDate` from context. The command prints a JSON array of issue strings (empty array = clean).
- Report every issue string verbatim, attributed to its ledger.

**What it catches:** missing/renamed columns, `box` outside 0–4, `confidence` not 1–3, invalid `last_score`, non-ISO dates, negative `shaky_run`/`lapses`, malformed rows (wrong column count), and a stale `exam_date` (on/before today).

**Generated practice pages:** pages under `vault/library/<subject>/practice/` carry `provenance: generated`. Exclude them from Check 2 (orphans) and Check 5 (resource pointer pages) — they are synthetic and are never cited as authoritative.

**Report format:**
```
- vault/history/evidence/ledger.md — Hearsay: box "9" out of 0–4
- vault/history/evidence/ledger.md — exam_date 2026-05-01 is stale (on/before 2026-05-31)
```

---

## Output Format

Produce a single structured report after completing all six checks:

```markdown
## Vault Health Report — <YYYY-MM-DD>

> Scope: content health only. This report does NOT cover skill behaviour, hooks, or evals.

### Broken Wikilinks (N found)
- vault/library/evidence/hearsay.md — [[admissions-doctrine]] does not exist

### Orphan Library Pages (N found)
- vault/library/property/adverse-possession-overview.md — no incoming wikilinks

### Contradictions (N found — best effort)
- vault/library/evidence/hearsay.md claims "X" — conflicts with vault/library/evidence/implied-admissions.md which claims "not X" (unacknowledged)

### Stale Pages (N found)
- vault/library/property/torrens-title.md — updated: 2024-03-10 (450+ days ago)

### Resources Missing a Pointer Page (N found)
- vault/resources/evidence/past-papers/2024-exam.pdf — no pointer page or wikilink in vault/library/evidence/

### Ledger Contract & Schedule Health (N found)
- vault/history/evidence/ledger.md — Hearsay: box "9" out of 0–4

### Clean (checks with zero findings)
- (list any checks that passed)
```

If all checks pass, report "Vault is healthy — no issues found."

---

## Retrieval Discipline

Use this escalation order:
1. Glob to enumerate files.
2. Grep frontmatter fields (`^updated:`, `^sources:`, `^tags:`) to collect metadata without reading page bodies.
3. Grep page bodies for wikilink patterns or signal phrases.
4. Read a full page only when a specific contradiction or anomaly requires it.

Do not Read every page in full to perform these checks — use targeted Grep patterns.
