---
name: cross-linker
description: >
  Scan vault/library/ pages and automatically add missing [[wikilinks]] between related pages.
  Trigger when the user says "link up my vault pages", "cross-link the library", "weave the new
  pages into the graph", "fix up wikilinks", "add wikilinks", "find missing links", "my pages
  aren't linked well", or after any large ingest to weave newly-distilled pages into the graph.
  This is a write-heavy skill — it edits existing library pages to add links. It does NOT create
  new pages and does NOT touch resources/ or _raw/.
---

# Cross-Linker — Library Graph Weaving

You are tightening the `[[wikilink]]` graph across `vault/library/` by finding and inserting missing bidirectional links between pages that are genuinely related but currently unlinked.

## Zone Constraint — CRITICAL

**Edit ONLY `vault/library/<subject>/` pages.**

- **NEVER edit `vault/resources/`** — those files are verbatim authoritative sources. The guard hook will block any Edit on `resources/` and the skill must not attempt it.
- **NEVER edit `vault/_raw/`** — that is the untrusted inbox.
- **NEVER create new files** — this skill only edits existing pages to add links.

---

## Step 1: Build the Library Page Registry

Glob all `.md` files under `vault/library/`:

```
Glob vault/library/**/*.md
```

For each page, extract via Grep on frontmatter only (not full reads — escalate to Read only when needed):

| Field | YAML key |
|---|---|
| Title | `title:` |
| Tags | `tags:` |
| Summary | `summary:` |
| Subject | directory name (e.g. `evidence`, `property`) |

Build a lookup table:

```
page_filename → { path, title, tags, summary, subject }
```

Every entry in this table is a valid `[[wikilink]]` target. The wikilink form is the filename without `.md`.

---

## Step 2: Scan for Missing Links

If the user supplies a subject argument (e.g. `/cross-linker evidence`), scope the scan to `vault/library/<subject>/`. Otherwise scan all of `vault/library/`.

For each page in scope:

1. Read the full page content (Read tool).
2. Extract all existing `[[wikilinks]]` — note every target already present.
3. Check for **missing bidirectional links**:
   - If page A links to page B, does page B link back to A?
   - Do pages that share 2+ tags link to each other?
   - Does the body text of page A mention the title or filename of page B without wrapping it in `[[...]]`?
4. Apply the matching rules below.

### Matching Rules

- **Case-insensitive** filename and title matching.
- **Skip self-references** — a page must not link to itself.
- **Skip existing links** — if `[[foo]]` already appears, do not add it again.
- **Do not link inside code blocks or YAML frontmatter.**
- **Only link the first natural mention** of a term — not every occurrence.
- **Use the shortest unambiguous wikilink** — `[[page-name]]` not `[[full/path/page-name]]` when the name is unique across the vault.
- **Use `[[path|display text]]`** when the wikilink path differs from the natural display text.

---

## Step 3: Score Candidates — Be Conservative

Not every possible link is worth adding. Score each candidate and act only on strong matches.

| Signal | Points |
|---|---|
| Exact filename or title mention in body text, unwrapped | +4 |
| Shared tags (2 or more in common) with no existing link | +2 |
| Same subject directory, no existing link | +2 |
| Semantic concept overlap (key term from summary appears in body) | +2 |
| Missing bidirectional link (A→B exists, B→A missing) | +2 |
| Partial name match only | +1 |

### Confidence tiers

| Score | Tier | Action |
|---|---|---|
| ≥ 5 | **HIGH** — add inline or to Cross-references section |
| 3–4 | **MEDIUM** — add to Cross-references section |
| 1–2 | **LOW** — skip unless the user explicitly asks to connect loose pages |

**Act only on HIGH and MEDIUM candidates.** Do not over-link — a vault with too many weak links is harder to navigate than one with fewer, stronger links.

---

## Step 4: Add Links via Edit

For each page that needs links added:

### 4a: Inline linking (preferred for HIGH candidates)

Find the first natural mention of the term in the body text and wrap it in a wikilink.

**Before:**
```markdown
The doctrine of promissory estoppel prevents unconscionable departure from a promise.
```

**After:**
```markdown
The doctrine of [[promissory-estoppel|promissory estoppel]] prevents unconscionable departure from a promise.
```

### 4b: Cross-references section (preferred for MEDIUM candidates, fallback for HIGH)

If the term is not naturally mentioned in the body, add the link to the `## Cross-references` section at the bottom of the page. This section is the standard location defined by the vault page-shape.

```markdown
## Cross-references

- [[related-page]] — brief reason why these pages are related
- [[another-page]] — brief reason
```

If a `## Cross-references` section already exists, append to it — do not duplicate entries already present, and do not replace the section.

Use Edit to apply all changes to a given page in a single pass where possible.

---

## Step 5: Report

After completing all edits, present a summary:

```
## Cross-Link Report

### Links added: N across M pages

| Page | Links added | Tier | Method |
|---|---|---|---|
| library/evidence/hearsay.md | 2 | HIGH | 1 inline, 1 cross-ref |
| library/property/adverse-possession.md | 1 | MEDIUM | cross-ref |

### Pages with no links found: X
- library/evidence/foo.md — no related pages found in current library

### Skipped (already linked or LOW confidence): Y
```

---

## Step 6: Bidirectionality Check

After adding all links, verify that every new link A→B has a corresponding B→A link. If B does not link back to A, add the return link to B (using the same scoring and placement rules). Apply in the same run — do not leave one-way links.

---

## Path Reference

| Zone | Path | Editable? |
|---|---|---|
| Library pages | `vault/library/<subject>/` | YES — this skill's only write target |
| Resources | `vault/resources/<subject>/<type>/` | NO — hook-protected verbatim zone |
| Raw inbox | `vault/_raw/` | NO — untrusted inbox, never touch |

---

## Tips

- **Run after every ingest.** New library pages are rarely well-connected.
- **Be conservative.** Prefer 2–3 strong links over 10 weak ones. Weak links create noise.
- **Respect existing structure.** If a page has a `## Key Concepts` or `## See Also` section, use that rather than adding a duplicate `## Cross-references` section.
- **Do not touch resources/.** Even if a resources/ file contains a filename that matches a library page, do not edit it. Add the link from the library side only.
