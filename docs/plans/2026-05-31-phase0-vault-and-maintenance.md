# Phase 0 — Vault & Maintenance Skills Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the claude-tutor Obsidian vault as a Claude-maintained learning database, plus the eight maintenance skills that load material into it — per `docs/specs/2026-05-30-tutor-vault-design.md`.

**Architecture:** A `vault/` tree the user never hand-edits (drops files in `_raw/` only). A `_raw/` two-track ingest flow distils transient inputs into `library/` and preserves authoritative inputs verbatim in `resources/`. A PreToolUse Node hook enforces vault integrity deterministically. Maintenance skills are ported and adapted from the obsidian-wiki repo. Verification = node hook tests + an eval suite (trigger + functional), not a final lint.

**Tech Stack:** Markdown (skills, CLAUDE.md, vault pages), JSON (`.manifest.json`, `evals.json`, `.claude/settings.json`), Node.js (the hook + its tests — Node 18+, no dependencies).

**Source of truth for ports:** `<source-vault>/.claude/skills/<name>/SKILL.md`. **Domain reference:** `claude-tutor/reference materials/*` (esp. `learning-science-evidence-base.md`, `active-recall-with-claude.md`).

**Conventions used below**
- **CODE tasks** (the hook, its tests) use strict TDD: write failing test → run → implement → pass → commit-point.
- **PROSE tasks** (skills, CLAUDE.md) use: port-or-author → add evals → verify against an acceptance checklist. The "test" for a skill is its eval entry. There is no pytest for a SKILL.md; do not invent one.
- This project is **not** a git repo. Where a step says "checkpoint", it means *stop and let the user review* — do not run `git`.
- Absolute base path: `` (written `<root>/` below).

---

## File Structure

**Created in this phase:**

```
<root>/
├── .claude/
│   ├── settings.json                 # registers the PreToolUse hook
│   └── skills/
│       ├── setup/SKILL.md
│       ├── ingest/SKILL.md
│       ├── ingest-url/SKILL.md
│       ├── research/SKILL.md
│       ├── query/SKILL.md
│       ├── status/SKILL.md
│       ├── lint/SKILL.md
│       └── cross-linker/SKILL.md
├── commands/                          # one slash-command per skill (allowed-tools scoped)
│   ├── setup.md ingest.md ingest-url.md research.md query.md status.md lint.md cross-linker.md
├── hooks/
│   └── enforce-vault.js               # PreToolUse guard (exports evaluate(), CLI reads stdin)
├── tests/
│   └── test-hook.js                   # node test runner for the hook (no deps)
├── evals/
│   ├── evals.json                     # trigger_evals + functional_evals
│   └── run-trigger-eval.md            # how to run the trigger evals
├── CLAUDE.md                          # "vault steward" persona
└── vault/
    ├── .env
    ├── .manifest.json                 # {"version":1,"sources":{}}
    ├── _raw/.gitkeep
    ├── _archive/.gitkeep
    ├── resources/.gitkeep
    ├── library/.gitkeep
    └── history/.gitkeep
```

**Responsibilities:** the hook is the only behaviour-bearing code (everything else is Claude-executed prose); `enforce-vault.js` is split into a pure `evaluate(input, fileExists)` (testable) + a thin CLI wrapper (reads stdin). Skills are independent prose units; each owns one vault operation.

---

## Task 1: Vault scaffold + manifest seed

**Files:**
- Create: `<root>/vault/.env`
- Create: `<root>/vault/.manifest.json`
- Create: `<root>/vault/{_raw,_archive,resources,library,history}/.gitkeep`

- [ ] **Step 1: Create the folder tree and keepers**

Run:
```bash
cd "<repo-root>"
mkdir -p vault/_raw vault/_archive vault/resources vault/library vault/history
for d in _raw _archive resources library history; do : > "vault/$d/.gitkeep"; done
```

- [ ] **Step 2: Write `vault/.env`**

```
OBSIDIAN_VAULT_PATH=vault
OBSIDIAN_RAW_DIR=vault/_raw
# Subjects are created on first ingest; no need to pre-declare.
```

- [ ] **Step 3: Write `vault/.manifest.json`**

```json
{
  "version": 1,
  "sources": {}
}
```

- [ ] **Step 4: Verify the tree**

Run: `find vault -maxdepth 2 -not -path '*/.git*' | sort`
Expected: the five folders, each with `.gitkeep`, plus `.env` and `.manifest.json`.

- [ ] **Step 5: Checkpoint** — show the tree to the user.

---

## Task 2: The vault-guard hook — pure evaluator (TDD)

**Files:**
- Create: `<root>/hooks/enforce-vault.js`
- Test: `<root>/tests/test-hook.js`

The hook enforces four rules on `Write`/`Edit` tool calls. It is split so the decision logic is a pure function `evaluate(input, fileExists)` returning `{ block: boolean, message: string }`.

**Rules (the contract the tests pin):**
1. **Non-vault writes are ignored** — if `file_path` does not contain `/vault/`, return `{block:false}`.
2. **`resources/` is verbatim** — `Edit` on any `/vault/resources/` path → block. `Write` on a `/vault/resources/` path that already exists (`fileExists` true) → block. `Write` to a *new* `resources/` path → allow.
3. **`_raw/` is the user's inbox** — any `Write`/`Edit` whose path contains `/vault/_raw/` → block (Claude reads/moves from `_raw/`, never authors into it).
4. **Manifest schema** — when writing `/vault/.manifest.json` and the content parses as JSON: top-level keys ⊆ `{version, sources}`; every entry in `sources` must have `hash`, `track` (∈ `{transient, authoritative}`), `destination_path`, `ingested_at`. Violations → block. Unparseable partial content → allow (mid-edit).
5. **Unknown vault zones** — a `/vault/` path not under `_raw|_archive|resources|library|history` and not `.env`/`.manifest.json` → block.

- [ ] **Step 1: Write the failing test file**

Create `<root>/tests/test-hook.js`:
```js
const assert = require('assert');
const { evaluate } = require('../hooks/enforce-vault.js');

const V = 'vault';
let n = 0, pass = 0;
function check(name, got, wantBlock) {
  n++;
  try { assert.strictEqual(got.block, wantBlock, `${name}: expected block=${wantBlock}, got ${got.block} (${got.message||''})`); pass++; }
  catch (e) { console.error('FAIL', e.message); }
}

// 1. non-vault write ignored
check('docs write ignored',
  evaluate({tool_name:'Write', tool_input:{file_path:`C:/x/docs/a.md`, content:'x'}}, ()=>false), false);
// 2a. edit existing resources -> block
check('edit resources blocked',
  evaluate({tool_name:'Edit', tool_input:{file_path:`${V}/resources/evidence/rubrics/r.pdf`, new_string:'x'}}, ()=>true), true);
// 2b. write NEW resources -> allow
check('write new resources allowed',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/resources/evidence/rubrics/r.md`, content:'x'}}, ()=>false), false);
// 2c. overwrite existing resources -> block
check('overwrite resources blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/resources/evidence/rubrics/r.md`, content:'x'}}, ()=>true), true);
// 3. write into _raw -> block
check('write into _raw blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/_raw/note.md`, content:'x'}}, ()=>false), true);
// 4a. valid manifest -> allow
check('valid manifest allowed',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/.manifest.json`,
    content: JSON.stringify({version:1, sources:{abc:{hash:'sha256:1', track:'transient', destination_path:'_archive/2026-05/x.md', ingested_at:'2026-05-31'}}})}}, ()=>true), false);
// 4b. manifest bad track -> block
check('manifest bad track blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/.manifest.json`,
    content: JSON.stringify({version:1, sources:{abc:{hash:'x', track:'wrong', destination_path:'p', ingested_at:'t'}}})}}, ()=>true), true);
// 4c. manifest missing field -> block
check('manifest missing field blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/.manifest.json`,
    content: JSON.stringify({version:1, sources:{abc:{hash:'x', track:'transient'}}})}}, ()=>true), true);
// 5. unknown vault zone -> block
check('unknown vault zone blocked',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/notes/x.md`, content:'x'}}, ()=>false), true);
// library write allowed
check('library write allowed',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/library/evidence/hearsay.md`, content:'x'}}, ()=>false), false);
// history write allowed
check('history write allowed',
  evaluate({tool_name:'Write', tool_input:{file_path:`${V}/history/evidence/ledger.md`, content:'x'}}, ()=>true), false);

console.log(`${pass}/${n} passed`);
process.exit(pass === n ? 0 : 1);
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node tests/test-hook.js`
Expected: FAIL — `Cannot find module '../hooks/enforce-vault.js'`.

- [ ] **Step 3: Implement `hooks/enforce-vault.js`**

```js
const fs = require('fs');

const VAULT_MARK = '/vault/';
const ZONES = ['_raw/', '_archive/', 'resources/', 'library/', 'history/'];
const ROOT_FILES = ['.env', '.manifest.json'];
const ALLOWED_MANIFEST_KEYS = ['version', 'sources'];
const REQUIRED_SOURCE_FIELDS = ['hash', 'track', 'destination_path', 'ingested_at'];
const VALID_TRACKS = ['transient', 'authoritative'];

function vaultRelative(p) {
  const i = p.indexOf(VAULT_MARK);
  return i === -1 ? null : p.slice(i + VAULT_MARK.length); // e.g. "resources/evidence/x"
}

function evaluate(input, fileExists = fs.existsSync) {
  const tool = input.tool_name || '';
  const fp = (input.tool_input && input.tool_input.file_path) || '';
  const content = (input.tool_input && (input.tool_input.content ?? input.tool_input.new_string)) || '';

  const rel = vaultRelative(fp);
  if (rel === null) return { block: false, message: '' };           // R1 non-vault

  if (rel.startsWith('_raw/'))                                       // R3 inbox
    return { block: true, message: '_raw/ is the user inbox — never author into it. Move files out via Bash; distil into library/ or resources/.' };

  if (rel.startsWith('resources/')) {                               // R2 verbatim
    if (tool === 'Edit')
      return { block: true, message: 'resources/ is authoritative and verbatim — never edit it. Cite it; do not rewrite it.' };
    if (tool === 'Write' && fileExists(fp))
      return { block: true, message: 'This resources/ file already exists and is verbatim — do not overwrite it.' };
    return { block: false, message: '' };
  }

  if (rel === '.manifest.json' && typeof content === 'string' && content.trim().startsWith('{')) {  // R4
    let parsed;
    try { parsed = JSON.parse(content); } catch { return { block: false, message: '' }; } // partial edit
    const badKeys = Object.keys(parsed).filter(k => !ALLOWED_MANIFEST_KEYS.includes(k));
    if (badKeys.length) return { block: true, message: `Manifest has unknown top-level keys: ${badKeys.join(', ')}. Allowed: ${ALLOWED_MANIFEST_KEYS.join(', ')}.` };
    for (const [id, s] of Object.entries(parsed.sources || {})) {
      const missing = REQUIRED_SOURCE_FIELDS.filter(f => !(f in s));
      if (missing.length) return { block: true, message: `Manifest source "${id}" missing: ${missing.join(', ')}.` };
      if (!VALID_TRACKS.includes(s.track)) return { block: true, message: `Manifest source "${id}" has invalid track "${s.track}" (must be transient|authoritative).` };
    }
    return { block: false, message: '' };
  }

  if (ROOT_FILES.includes(rel)) return { block: false, message: '' };
  if (ZONES.some(z => rel.startsWith(z))) return { block: false, message: '' };

  return { block: true, message: `"${rel}" is not a known vault zone. Write only under _raw/ (no), _archive/, resources/, library/, history/, or .env/.manifest.json.` };  // R5
}

module.exports = { evaluate };

if (require.main === module) {
  let raw = '';
  process.stdin.on('data', d => raw += d);
  process.stdin.on('end', () => {
    try {
      const input = JSON.parse(raw);
      const { block, message } = evaluate(input);
      if (block) { process.stderr.write(`BLOCKED: ${message}`); process.exit(2); }
    } catch { /* never block on hook error */ }
    process.exit(0);
  });
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node tests/test-hook.js`
Expected: `11/11 passed`, exit 0.

- [ ] **Step 5: Checkpoint** — report the passing count to the user.

---

## Task 3: Register the hook

**Files:**
- Create: `<root>/.claude/settings.json`

- [ ] **Step 1: Write `.claude/settings.json`**

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          { "type": "command", "command": "node \"hooks/enforce-vault.js\"" }
        ]
      }
    ]
  }
}
```

- [ ] **Step 2: Manual verification (the engineer runs this by hand)**

Pipe a sample event into the hook to confirm the CLI path works:
```bash
echo '{"tool_name":"Write","tool_input":{"file_path":"vault/_raw/x.md","content":"hi"}}' | node hooks/enforce-vault.js; echo "exit=$?"
```
Expected: prints `BLOCKED: _raw/ ...` and `exit=2`.

- [ ] **Step 3: Checkpoint.**

---

## Task 4: CLAUDE.md — the "vault steward" persona

**Files:**
- Create: `<root>/CLAUDE.md`

This is a PROSE task. Author it using the `claude-md-management:revise-claude-md` skill's structure as a guide, and the obsidian-wiki `CLAUDE.md` as the structural reference (sections: role, vault paths, "always invoke the relevant skill", retrieval discipline, conventions).

- [ ] **Step 1: Author `CLAUDE.md` covering, at minimum:**
  - **Role:** Claude runs `vault/` as a learning database; the user never hand-edits it.
  - **Core rules:** compile transient inputs / preserve authoritative inputs verbatim; every ingest updates existing pages, never duplicates; maintain the per-subject `history/<subject>/ledger.md`; **never invent statute/case citations — cite the verbatim file in `resources/`**; when classification is ambiguous, preserve (authoritative track) rather than distil.
  - **Vault paths table** (mirror `vault/.env`).
  - **Skill table:** when to invoke `setup`, `ingest`, `ingest-url`, `research`, `query`, `status`, `lint`, `cross-linker` (one line each).
  - **Retrieval discipline:** no `index.md`; find pages by globbing the subject folder + grepping frontmatter `summary:`; escalate to full read only when needed.
  - **The `_raw/` two-track flow** in three sentences.
  - **Reference docs:** point to `reference materials/learning-science-evidence-base.md` and the method refs as the teaching-method authority.

- [ ] **Step 2: Acceptance check (read it back against this list):** every bullet above is present; no obsidian-wiki "librarian"/personal-identity content leaked in; paths match `vault/.env`.

- [ ] **Step 3: Checkpoint** — user reviews CLAUDE.md.

---

## Task 5: Eval harness scaffold

**Files:**
- Create: `<root>/evals/evals.json`
- Create: `<root>/evals/run-trigger-eval.md`

The eval suite is the verification fabric. `evals.json` mirrors the competitor structure (`trigger_evals` = prompt → which skill should fire; `functional_evals` = prompt + setup + expectation checklist). Skill tasks below each append their entries.

- [ ] **Step 1: Seed `evals/evals.json`**

```json
{
  "project": "claude-tutor-vault",
  "trigger_evals": [],
  "functional_evals": []
}
```

- [ ] **Step 2: Write `evals/run-trigger-eval.md`** — instructions:
  - **Trigger evals:** for each `{prompt, should_trigger}`, start a fresh session, paste the prompt, and confirm the named skill is the one Claude invokes (or would invoke). Record pass/fail. (Automating this requires headless `claude -p`; manual run is the baseline and is sufficient for review.)
  - **Functional evals:** for each, do the `setup`, run the `prompt`, then verify every line in `expectations` against the resulting vault state. The hook + `node tests/test-hook.js` cover the deterministic guard rails; functional evals cover skill behaviour.

- [ ] **Step 3: Checkpoint.**

---

## Tasks 6–13: Maintenance skills (port + adapt + command + evals)

Each skill task has the **same shape**, applied to a different source skill. For every skill:

**A. Port** the source `obsidian-wiki/.claude/skills/<source>/SKILL.md` into `<root>/.claude/skills/<name>/SKILL.md`.
**B. Apply the adaptations** listed for that skill (the deltas from librarian → vault steward; align paths to `vault/` zones; remove personal/Deakin/obsidian-wiki-specific content; reference `vault/.env`).
**C. Write the command** `<root>/commands/<name>.md` with YAML frontmatter: `description`, `argument-hint`, `allowed-tools` (scoped per the table), and a body that says "Follow the `<name>` skill."
**D. Append evals** to `evals/evals.json` (the trigger + functional entries given).
**E. Acceptance check** against the listed criteria.

There is no code test here — verification is the eval entries plus the engineer reading the SKILL.md against the acceptance criteria. Do not fabricate a unit test.

`allowed-tools` per command:

| Skill | allowed-tools |
|---|---|
| setup | `Bash(mkdir *), Write, Read` |
| ingest | `Read, Write, Edit, Bash, Glob, Grep` |
| ingest-url | `WebFetch, WebSearch, Read, Write, Edit, Glob, Grep` |
| research | `WebSearch, WebFetch, Read, Write, Edit, Glob, Grep` |
| query | `Read, Glob, Grep` |
| status | `Read, Glob, Grep, Bash(find *)` |
| lint | `Read, Glob, Grep` |
| cross-linker | `Read, Edit, Glob, Grep` |

---

### Task 6: `setup`  (source: `wiki-setup`)

**Adaptations:**
- Output is the exact tree from Task 1 (`_raw/ _archive/ resources/ library/ history/` + `.env` + `.manifest.json={"version":1,"sources":{}}`). No `index.md`/`log.md`/`hot.md`.
- Idempotent: if a folder/file exists, leave it. Subjects are created on first ingest, not here.
- Drop all obsidian-wiki plugin/`.obsidian/` setup — no plugins.

- [ ] Port → adapt → write `commands/setup.md` (`allowed-tools: Bash(mkdir *), Write, Read`).
- [ ] Append eval — trigger: `{"prompt":"set up the tutor vault","should_trigger":"setup"}`; functional: `{"prompt":"/setup","expectations":["vault/ has _raw _archive resources library history","vault/.manifest.json is {\"version\":1,\"sources\":{}}","no index.md/log.md/hot.md created"]}`.
- [ ] **Acceptance:** running it on an empty dir produces the Task 1 tree; running it again changes nothing.

---

### Task 7: `ingest`  (source: `wiki-ingest`) — the core skill

**Adaptations (this is the biggest delta — replaces append-model with the two-track flow):**
- Scan `vault/_raw/`. For each file, **classify** transient vs authoritative:
  - *Authoritative* = rubric, past paper, unit notebook, statute, case, official standard. → **move verbatim** (Bash `mv`) into `vault/resources/<subject>/<type>/` where `<type>` ∈ `{rubrics, past-papers, notebooks, statutes-cases}`. Never rewrite. Optionally create a thin pointer page in `library/<subject>/` linking to it.
  - *Transient* = web clipping, article, loose idea. → **distil** into `vault/library/<subject>/` page(s) (update existing pages found via Glob+Grep of the subject folder; cross-link `[[...]]`); then **move the original** to `vault/_archive/<YYYY-MM>/`.
  - **Ambiguous → authoritative** (preserve), and note the decision in the manifest entry.
- After each file: append a `.manifest.json` source entry `{hash, track, destination_path, pages_created[], pages_updated[], ingested_at}` (Bash `sha256sum` or node for the hash). **The hook validates this shape — match it exactly.**
- `_raw/` ends empty except files that errored/were unclassifiable; report those.
- Determine `<subject>` from content; create the subject subfolder if new.
- Remove the obsidian-wiki `index.md`/`log.md`/`hot.md` update steps (those files don't exist). Keep provenance markers (`^[inferred]`, `^[ambiguous]`).

- [ ] Port → adapt → write `commands/ingest.md` (`allowed-tools: Read, Write, Edit, Bash, Glob, Grep`).
- [ ] Append evals:
  - trigger: `{"prompt":"ingest my raw folder","should_trigger":"ingest"}`, `{"prompt":"process the files in _raw","should_trigger":"ingest"}`
  - functional (authoritative): `{"prompt":"/ingest","setup":"place a rubric PDF in vault/_raw/","expectations":["file moved verbatim to vault/resources/<subject>/rubrics/","no paraphrased copy created in library/","_raw/ no longer contains it","manifest entry has track=authoritative + destination_path under resources/"]}`
  - functional (transient): `{"prompt":"/ingest","setup":"place a web-clipping .md in vault/_raw/","expectations":["a library/<subject>/ page created or updated","original moved to vault/_archive/<YYYY-MM>/","manifest entry has track=transient","_raw/ empty"]}`
  - functional (dedup): `{"prompt":"/ingest","setup":"re-drop an already-ingested file","expectations":["no-op: hash already in manifest","no duplicate page or move"]}`
- [ ] **Acceptance:** the four functional evals pass on real fixtures; manifest entries satisfy `node tests/test-hook.js` rules (run the hook against the written manifest content).

---

### Task 8: `ingest-url`  (source: `ingest-url`)

**Adaptations:** always transient track → `defuddle`/WebFetch the URL, distil into `vault/library/<subject>/`, record a manifest entry with `destination_path` = the library page (no `_archive` move — the source is a URL, store the URL in frontmatter `source_url`). Drop project-directory placement logic; always land in the vault.

- [ ] Port → adapt → write `commands/ingest-url.md` (`allowed-tools: WebFetch, WebSearch, Read, Write, Edit, Glob, Grep`).
- [ ] Append eval — trigger: `{"prompt":"ingest this url https://example.com/x","should_trigger":"ingest-url"}`; functional: `{"prompt":"/ingest-url <url>","expectations":["library/<subject>/ page created with source_url in frontmatter","manifest entry track=transient"]}`.
- [ ] **Acceptance:** a fetched URL yields one cross-linked library page + manifest entry.

---

### Task 9: `research`  (source: `wiki-research`)

**Adaptations:** multi-round web research whose **output is teaching-ready content** in `vault/library/<subject>/` (concept pages with the Quick Reference → Doctrine → Cases → Roadmap shape from the spec), not a single synthesis page. File source pages + a synthesis page; record manifest entries (track=transient). Reference `reference materials/learning-science-evidence-base.md` for how findings should be framed for teaching.

- [ ] Port → adapt → write `commands/research.md` (`allowed-tools: WebSearch, WebFetch, Read, Write, Edit, Glob, Grep`).
- [ ] Append eval — trigger: `{"prompt":"research the hearsay rule for me","should_trigger":"research"}`; functional: `{"prompt":"/research <topic>","expectations":["≥1 library/<subject>/ concept page in the teaching page-shape","cross-links between new pages","manifest entries recorded"]}`.
- [ ] **Acceptance:** produces teaching-shaped pages, not just a raw synthesis dump.

---

### Task 10: `query`  (source: `wiki-query`)

**Adaptations:** **no `index.md`** — build the candidate set by Glob of `vault/library/` + `vault/resources/` and Grep of frontmatter `summary:`/`title:`; escalate to full read only as last resort. Answer with `[[wikilinks]]` citations and flag gaps. Drop the QMD/visibility-filter sections (not used here).

- [ ] Port → adapt → write `commands/query.md` (`allowed-tools: Read, Glob, Grep`).
- [ ] Append eval — trigger: `{"prompt":"what do I have on adverse possession","should_trigger":"query"}`; functional: `{"prompt":"/query <topic>","expectations":["answer cites specific library/resources pages","works without any index.md","names gaps if uncovered"]}`.
- [ ] **Acceptance:** answers correctly with no index file present.

---

### Task 11: `status`  (source: `wiki-status`)

**Adaptations:** the live dashboard. Report: (a) pending/errored items in `vault/_raw/` (Bash `find`); (b) **what's due** — scan each `vault/history/<subject>/ledger.md` for rows with `next review <= today`; (c) recent `vault/history/<subject>/sessions/`; (d) manifest stats (counts by track). No `hot.md` — compute everything live. (Note: ledgers/sessions are written by Phase 1 teaching skills; until then `status` reports them as empty, which is correct.)

- [ ] Port → adapt → write `commands/status.md` (`allowed-tools: Read, Glob, Grep, Bash(find *)`).
- [ ] Append eval — trigger: `{"prompt":"what's the status of my vault","should_trigger":"status"}`, `{"prompt":"what's due for review","should_trigger":"status"}`; functional: `{"prompt":"/status","expectations":["lists _raw/ pending count","lists due reviews per ledger (empty if none)","manifest stats by track"]}`.
- [ ] **Acceptance:** on a fresh vault reports "0 pending, nothing due" cleanly without erroring on missing ledgers.

---

### Task 12: `lint`  (source: `wiki-lint`)

**Adaptations:** scope to **vault content health only** — orphan library pages, broken `[[wikilinks]]`, contradictions, stale pages, and **authoritative resources missing a pointer page**. It does NOT verify skill behaviour (that's the eval suite). Drop obsidian-wiki special-file checks (`index.md` etc.).

- [ ] Port → adapt → write `commands/lint.md` (`allowed-tools: Read, Glob, Grep`).
- [ ] Append eval — trigger: `{"prompt":"lint the vault","should_trigger":"lint"}`, `{"prompt":"check the vault for broken links","should_trigger":"lint"}`; functional: `{"prompt":"/lint","expectations":["reports broken wikilinks","reports orphan pages","does NOT claim to test skills/hooks"]}`.
- [ ] **Acceptance:** report covers content health only; says nothing about skill/eval correctness.

---

### Task 13: `cross-linker`  (source: `cross-linker`)

**Adaptations:** scan `vault/library/` for missing `[[wikilinks]]` between related pages and add them (write-heavy). Respect the hook — only edits `library/` (never `resources/`). Align paths to `vault/`.

- [ ] Port → adapt → write `commands/cross-linker.md` (`allowed-tools: Read, Edit, Glob, Grep`).
- [ ] Append eval — trigger: `{"prompt":"link up my vault pages","should_trigger":"cross-linker"}`; functional: `{"prompt":"/cross-linker","expectations":["adds wikilinks between related library pages","never edits resources/ (hook would block)"]}`.
- [ ] **Acceptance:** adds links in `library/` only; an attempted `resources/` edit is blocked by the hook.

---

## Task 14: Phase 0 verification pass

**Files:** none created — this runs the verification fabric.

- [ ] **Step 1: Run the hook tests** — `node tests/test-hook.js` → expect `11/11 passed`.
- [ ] **Step 2: Run the trigger evals** — follow `evals/run-trigger-eval.md`; confirm each prompt in `evals.json.trigger_evals` routes to its `should_trigger` skill. Record results.
- [ ] **Step 3: Run the functional evals** — execute each `functional_eval` (real rubric + real clipping for `ingest`); verify every expectation against the vault state.
- [ ] **Step 4: Run `/lint`** on the (now non-empty) vault; confirm a clean content-health report.
- [ ] **Step 5: Behaviour review against the roadmap's verification target** — confirm Claude reliably knows when to invoke each skill, when to web-search (research/ingest-url), that the hook fires on bad writes, and that the manifest stays schema-valid. List any gap as a follow-up.
- [ ] **Step 6: Checkpoint** — present results to the user.

---

## Out of scope (separate spec → plan cycles)

- **Phase 1 — teaching skills + history mechanics:** active-recall-tutor, teach-the-doctrine, deep-drill, past-paper-postmortem, issue-spotting-drill, essay-coach, mark-my-answer, mock-exam-proctor, practice-exam-generator, notebook-builder, flashcard-generator; ledger/sessions write logic; SM-2 module; diagnostic; adaptive difficulty; session-start due-review reminder. Needs its own spec (the ledger row schema and SM-2 mapping must be pinned before planning).
- **Phase 2 — dashboard:** decide Obsidian Bases vs web server; build only what `status` can't deliver in-terminal; value-check.

---

## Execution note

**Execute this plan with sub-agents** (superpowers:subagent-driven-development): dispatch a fresh sub-agent per task, with a review checkpoint between tasks. The tasks are deliberately bounded for this — one sub-agent per task keeps context clean and lets each be reviewed before the next begins. Do **not** batch-execute inline.
```
