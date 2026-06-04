# Student Claude Tutor

A self-maintaining study system that turns your course materials into a spaced, active-recall tutor — built entirely on **Claude Code**.

Drop your readings, lecture notes, rubrics, past papers, and articles into one folder. Claude classifies each file, distils the transient ones into an interconnected library of revision pages, and preserves the authoritative ones (statutes, cases, rubrics, past papers) verbatim. Then it drills you on what's due, grades you objectively, and tracks your mastery over time with a spaced-repetition ledger.

The vault **compounds over time** — every ingest makes it richer, and every study session updates what you'll be tested on next.

This repo is a clean starter template. It contains the vault structure, the skills Claude needs to run it, a deterministic scheduling core, and sane defaults — but **no personal content**. Fork it, drop in your own material, and make it yours.

> The examples throughout use a law/international-relations degree (Evidence, Property, Global Political Economy) because that's what it was built for — but nothing is subject-specific. Subjects are created on first ingest, so it works just as well for medicine, engineering, history, or anything else you study from documents.

---

## How it works

```
        ┌─────────────┐   drop files    ┌──────────────────────────────┐
 you ──▶│  vault/_raw │ ───────────────▶│  ingest skill (two-track)    │
        └─────────────┘                 └──────────────┬───────────────┘
                                                        │
                        ┌───────────────────────────────┴───────────────┐
                        ▼                                                ▼
              transient track                                  authoritative track
        (notes, articles, clippings)                  (rubrics, past papers, statutes, cases)
                        │                                                │
                        ▼                                                ▼
            distilled into library/                       preserved verbatim in resources/
         (revision pages + [[wikilinks]])                   (never rewritten, only cited)
                        │
                        ▼
        ┌───────────────────────────────────────────────────────────────┐
        │  study sessions: active-recall · deep-drill · post-mortem      │
        │  grade each answer → {mastered, shaky, missed}                 │
        │  update history/<subject>/ledger.md (spaced-repetition boxes)  │
        └───────────────────────────────────────────────────────────────┘
```

Two rules keep it trustworthy:

- **Compile transient; preserve authoritative.** Sources you can't recover from (rubrics, statutes, past papers) are moved in untouched. Only loose, reproducible material is summarised.
- **Verify-gate on citations.** Claude never quotes a statute or case from memory — it only cites what it can confirm against a verbatim source file in `resources/`. No source file, no citation.

The scheduling maths and ledger format live in tested Node modules (`lib/`), so spacing decisions are deterministic and reproducible — not vibes.

---

## What's in this repo

```
student-claude-tutor/
├── .claude/
│   ├── skills/              14 tutor skills (ingest, active-recall, lint, …)
│   └── settings.json        the guard hook that protects vault zones
├── vault/                   your learning database
│   ├── _raw/                drop sources here for ingestion
│   ├── _archive/            distilled originals, by month
│   ├── library/             distilled revision pages (per subject)
│   ├── resources/           verbatim authoritative sources (per subject)
│   ├── history/             per-subject mastery ledgers + session logs
│   └── .env                 local vault paths (edit for your machine)
├── lib/                     deterministic core (scheduler + ledger), tested
├── hooks/enforce-vault.js   PreToolUse guard that enforces the vault rules
├── tests/                   Node test suites for lib/ and the hook
├── commands/                optional slash-command wrappers for each skill
├── docs/                    design specs, build plans, reference materials
├── CLAUDE.md                project context — auto-loaded by Claude Code
└── README.md               you are here
```

---

## Quickstart

> The short version. Full walkthrough is in [§3](#3-install-the-tools) and [§4](#4-first-run) below.
>
> 1. Clone this repo somewhere sensible (`~/projects/student-claude-tutor` on macOS, `C:\Users\<you>\projects\student-claude-tutor` on Windows).
> 2. Install **Node.js** and **Claude Code** (see §3).
> 3. From a terminal in the repo root, run `claude` and say *"set up the tutor vault"*.
> 4. Drop a file into `vault/_raw/` and say *"ingest my raw folder"*.

---

## 1. Claude Code plugins (recommended)

The tutor ships with all of its own skills under `.claude/skills/`, so it works out of the box with no plugins. These optional plugins unlock richer ingestion and easier maintenance — install them all for the full experience.

Open Claude Code in this repo, then run:

```
/plugin marketplace add anthropics/claude-code
/plugin install document-skills
/plugin install obsidian-skills
/plugin install superpowers
/plugin install claude-md-management
```

| Plugin | What it adds | Used by |
|---|---|---|
| **`document-skills`** | PDF, DOCX, PPTX, XLSX extraction — for ingesting non-markdown source documents | `ingest` |
| **`obsidian-skills`** | `defuddle` (clean web-page extractor) — strips ads/nav from articles before distilling | `ingest-url` (falls back to built-in WebFetch if absent) |
| **`superpowers`** | General engineering skills (brainstorming, TDD, plan writing) for extending the vault or building new skills | maintenance |
| **`claude-md-management`** | Keeps `CLAUDE.md` current as the project evolves | maintenance |

Web research (`research` skill) uses Claude Code's built-in `WebSearch`/`WebFetch` — no plugin required.

---

## 2. Viewing the vault (optional)

The vault is plain markdown with `[[wikilinks]]`, so any editor opens it. For the best reading experience — backlinks, graph view, clickable links — open the `vault/` folder in **[Obsidian](https://obsidian.md)**: *Open folder as vault → select `vault/`*. This is purely a viewer; the tutor never depends on it.

---

## 3. Install the tools

### What each tool is for

| Tool | Why it's needed |
|---|---|
| **Claude Code** | The engine that runs every skill, the hook, and the scheduler. **Required.** |
| **Node.js** | Runs the deterministic `lib/` core, the guard hook, and the test suites. **Required.** |
| **poppler** (`pdftotext`) | High-quality text extraction when ingesting PDFs. Optional but strongly recommended. |
| **Git** | Version-control your vault and pull updates. Recommended. |
| **Obsidian** | A polished viewer for the markdown vault. Optional. |

---

### 🪟 Windows

Windows 11 ships with [`winget`](https://learn.microsoft.com/en-us/windows/package-manager/winget/). Open **PowerShell** and confirm:

```powershell
winget --version
```

If it errors, install [App Installer](https://apps.microsoft.com/detail/9NBLGGH4NNS1) from the Microsoft Store first.

**Required tools:**

```powershell
winget install --id OpenJS.NodeJS.LTS
winget install --id Git.Git
```

For **Claude Code**, follow the official installer at <https://claude.com/code> — it auto-detects Windows.

**Optional tools:**

```powershell
# Better PDF extraction (via Scoop — https://scoop.sh)
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
scoop install poppler

winget install --id Obsidian.Obsidian   # Vault viewer
```

**Verify** — close and re-open PowerShell so the new `PATH` loads, then:

```powershell
claude --version
node --version
git --version
```

Each should print a version number. If something errors with "command not found", restart your terminal once more, or sign out and back in to Windows.

---

### 🍎 macOS

Install [Homebrew](https://brew.sh) if you don't have it:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

Follow the post-install instructions it prints. On Apple Silicon that's usually:

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"
```

**Required tools:**

```bash
brew install node git
```

For **Claude Code**, follow the official installer at <https://claude.com/code> — the macOS option is a one-line `curl`.

**Optional tools:**

```bash
brew install poppler           # Better PDF extraction
brew install --cask obsidian   # Vault viewer
```

**Verify:**

```bash
claude --version
node --version
git --version
```

Each should print a version number. If `claude` isn't found, open a new terminal or run `source ~/.zprofile`.

---

### Both platforms — confirm the core works

From the repo root, run the test suites — they need only Node:

```bash
node tests/test-scheduler.js
node tests/test-ledger.js
node tests/test-hook.js
```

You should see `14/14 passed`, `13/13 passed`, and `11/11 passed`.

---

## 4. First run

You've installed everything. Time to wire it together and ingest your first document. Allow ~10 minutes.

### a. (Optional) set your vault path

The vault works with the default relative path out of the box. If a skill ever needs an absolute path, edit `vault/.env`:

```env
# macOS/Linux: /Users/you/projects/student-claude-tutor/vault
# Windows:     C:/Users/you/projects/student-claude-tutor/vault
OBSIDIAN_VAULT_PATH=./vault
OBSIDIAN_RAW_DIR=./vault/_raw
```

### b. Launch Claude Code

In a terminal at the repo root:

```
claude
```

Claude reads `CLAUDE.md` automatically and loads the tutor skills. You're now talking to your study librarian and tutor.

### c. Set up the vault

```
> set up the tutor vault
```

This runs the `setup` skill, which creates any missing folder structure. It's idempotent — safe to run on an existing vault.

### d. Ingest your first source

Drop a file you want to study from into `vault/_raw/` — a lecture note, a class reading, a rubric, a past paper, a PDF. Then:

```
> ingest my raw folder
```

Claude will classify the file, then either:
- **distil** it into `library/<subject>/` as revision pages (transient material), or
- **preserve** it verbatim in `resources/<subject>/<type>/` (authoritative material),

archive the original where appropriate, and record it in `.manifest.json`. Re-dropping the same file is a no-op.

### e. Build a baseline, then study

Seed a subject's mastery ledger with a cold-rating session:

```
> baseline for evidence
```

Then run your first spaced active-recall session:

```
> ready for evidence active recall
```

Claude pulls what's due, interleaves the topics, drills you across five recall modalities, grades each answer as `mastered` / `shaky` / `missed`, updates the ledger, and writes a session summary.

---

## The skills

Every vault operation routes through a skill — invoke them with natural language (the trigger phrases below) or with the matching `/slash-command` (see `commands/`).

| Skill | What it does | Say something like… |
|---|---|---|
| `setup` | Initialise / repair the vault folders | *"set up the tutor vault"* |
| `ingest` | Classify & process files in `_raw/` (the core flow) | *"ingest my raw folder"* |
| `ingest-url` | Clip a web page into the library | *"ingest this url \<link\>"* |
| `research` | Autonomous multi-round web research into teaching-ready notes | *"research the hearsay rule for me"* |
| `query` | Answer "what's in the vault about X" | *"what do I have on adverse possession?"* |
| `status` | Live dashboard: pending inbox, what's due, recent sessions | *"vault status"* |
| `lint` | Health check: orphans, broken links, contradictions, stale pages | *"lint the vault"* |
| `cross-linker` | Weave new pages into the graph with `[[wikilinks]]` | *"cross-link the library"* |
| `diagnostic` | Seed a subject's ledger with a session-0 cold rating | *"baseline for evidence"* |
| `active-recall` | Daily mixed-deck spaced session | *"drill me on property"* |
| `deep-drill` | Hammer one weak topic across all five modalities | *"deep drill on hearsay"* |
| `post-mortem` | Walk a completed past paper question-by-question | *"go through my evidence exam"* |
| `mark-my-answer` | Score one answer objectively (the grading authority) | *"mark my answer"* |
| `hypo` | Generate a synthetic exam-style practice hypothetical | *"make me a hypo on causation"* |

---

## How your data is protected

A `PreToolUse` hook (`hooks/enforce-vault.js`, wired in `.claude/settings.json`) guards the vault on every write:

- `_raw/` is never authored into — it's your inbox.
- `resources/` is verbatim — existing files can't be edited or overwritten.
- The `.manifest.json` schema is validated on every change.
- Writes are only allowed into known vault zones.

This means Claude can't accidentally distil away a source you can't recover, or corrupt the ledger of record.

---

## Credits

Built by [Archie Dimer](https://github.com/ajdime). Spacing, retrieval-practice, and interleaving methods are grounded in the learning-science references under `docs/reference materials/`.
