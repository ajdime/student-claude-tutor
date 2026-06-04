---
name: query
description: >
  Answer questions about vault content by searching library/ and resources/. Use this skill when
  the user asks "what do I have on <topic>", "what's in the vault about X", "do I have notes on
  adverse possession", "find everything on hearsay", "what coverage do I have for <unit>", or any
  question about what knowledge the vault contains. Cites specific pages via [[wikilinks]] and
  names gaps explicitly. Works without any index.md — discovery is purely Glob + Grep.
---

# Query — Vault Retrieval

Answer questions about vault content using a tiered retrieval strategy: cheap primitives first, full Read only as a last resort. There is no `index.md` — build all candidate sets via Glob and frontmatter Grep.

---

## Step 1: Understand the Question

Classify the query type before retrieving anything:

- **Factual lookup** — "What is X?" → find the page(s) covering X
- **Coverage query** — "What do I have on X?" → inventory pages touching X across library/ and resources/
- **Relationship query** — "How does X relate to Y?" → find pages for both and trace cross-references
- **Gap query** — "What don't I have on X?" → identify missing coverage and suggest next steps

---

## Step 2: Glob Pass (free — always first)

Build a candidate set without opening any file bodies.

**Glob `vault/library/` and `vault/resources/` for subject folders and pages:**

```
Glob: vault/library/**/*.md
Glob: vault/resources/**/*
```

Inspect the paths returned:
- Subject folders reveal what units/topics the vault covers
- File names often encode the page topic (e.g. `hearsay-rule.md`, `adverse-possession.md`)
- Resources paths encode the type (`rubrics/`, `past-papers/`, `notebooks/`, `statutes-cases/`)

From paths alone, filter to candidates whose name or folder matches the query topic.

If the path-level filter yields zero candidates for the query topic → note this as a potential gap and proceed to Step 3 to confirm.

---

## Step 3: Frontmatter Grep Pass (cheap — run before any full Read)

For each candidate identified in Step 2, grep frontmatter fields to get a 1–2 sentence preview without reading the full page body:

```
Grep pattern: ^(title|summary|tags|type): 
Scope: candidate .md files from Step 2
```

Rank candidates by relevance:
1. `title:` contains the query term (exact or close match)
2. `tags:` contains the query term
3. `summary:` contains the query term or a synonym

If the Grep pass gives sufficient information to answer the query (i.e., you can identify which pages cover the topic and what they say at a summary level) → go directly to Step 5.

**Broad sweep when subject is unclear:** If the query topic does not map cleanly to a subject folder, run a broader Grep across all library pages:

```
Grep pattern: <query-term>
Scope: vault/library/**/*.md
Flags: -i (case-insensitive), frontmatter section only if possible
```

---

## Step 4: Section Grep or Full Read (escalate only when Steps 2–3 are inconclusive)

### Section Grep (medium cost)

When you need more than a summary but not the whole page:

```
Grep: -A 10 -B 2 "<query-term>" <candidate-file>
```

Returns 15–30 lines around the match. Use when the question requires a specific claim, rule, or section from within a page.

### Full Read (last resort)

Read a full page only when:
- The frontmatter summary is too thin to answer the question
- A section grep did not locate the relevant content
- The question requires understanding the page's full structure (e.g., a Roadmap or Cross-references section)

Limit full reads to the top **3** candidates. Follow at most one hop of `[[wikilinks]]` if the answer requires it. Tell the user when you escalated to a full read.

---

## Step 5: Synthesise the Answer

Compose your answer from what you retrieved:

- **Cite every page** that contributed to the answer using `[[wikilink]]` notation (use the filename without extension, matching Obsidian convention)
- **Distinguish library pages from resources:** library pages are synthesised knowledge; resources are verbatim authoritative sources (rubrics, past papers, statutes, cases)
- **Note retrieval depth:** state whether the answer came from path/filename inspection, frontmatter summary, section grep, or full read — this tells the user how confident to be
- **If the query is fully covered:** summarise what the vault contains and link the relevant pages
- **If the query is partially covered:** describe what exists and name what is missing
- **If the query is not covered at all:** state explicitly "The vault has no coverage of [topic]"

---

## Step 6: Name Gaps and Suggest Next Steps

Every answer must include a **Gaps** block if any part of the topic is uncovered:

```
**Gaps:** [Topic X] has no coverage in the vault. 
Suggest: `/research <topic>` to build a teaching-ready library page, or `/ingest` if you have a source file.
```

If there are no gaps, write: **Gaps:** None identified for this query.

Do not omit this block — explicit gap-flagging is a core function of this skill.

---

## Answer Format

```
**Based on the vault:**

[Synthesised answer with [[wikilinks]] to source pages]

**Pages consulted:** [[page-a]], [[page-b]], [[page-c]]

**Resources available:** [[rubric-filename]], [[past-paper-filename]] (if any)

**Gaps:** [What the vault does not cover, or "None identified"]
[If gaps exist: Suggest `/research <topic>` or `/ingest` to fill them]
```

---

## Retrieval Cost Table

| Primitive | Cost | When to use |
|---|---|---|
| Glob path inspection | Free | Always — first pass to build candidate set |
| Frontmatter Grep (`title:`, `summary:`, `tags:`) | Cheap | Second pass — preview without reading body |
| Section Grep (`-A N -B N`) | Medium | When you need a specific claim or section |
| Full Read | Expensive | Last resort — top 3 candidates only |

Escalate only when the cheaper primitive cannot answer. Never jump straight to full-page reads.

---

## Path Reference

| Location | Path |
|---|---|
| Library pages | `vault/library/<subject>/` |
| Authoritative resources | `vault/resources/<subject>/<type>/` |
| Subject examples | `evidence`, `property`, `global-political-economy`, `australian-politics` |
| Resource types | `rubrics`, `past-papers`, `notebooks`, `statutes-cases` |

There is **no `index.md`**. All navigation is via Glob and Grep.
