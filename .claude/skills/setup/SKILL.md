---
name: setup
description: >
  Initialise the claude-tutor vault folder structure. Use this skill when the user wants to
  set up the tutor vault for the first time, re-run initialisation to repair a missing folder,
  or says things like "set up the tutor vault", "initialise the vault", "create the vault
  structure", or "get started". This skill is idempotent — running it on an existing vault
  leaves all current files and folders untouched.
---

# Setup — Vault Initialisation

You are initialising (or verifying) the claude-tutor vault structure.

## Step 1: Create Vault Directories

Create the following directories under `vault/`. Use `mkdir -p` for each so that the command
is a no-op if the directory already exists.

```bash
VAULT=vault
mkdir -p "$VAULT/_raw"
mkdir -p "$VAULT/_archive"
mkdir -p "$VAULT/resources"
mkdir -p "$VAULT/library"
mkdir -p "$VAULT/history"
```

Do **not** create subject subdirectories (e.g. `library/evidence/`). Subjects are created on
first ingest, not here.

## Step 2: Ensure `.env` Exists

Check whether `vault/.env` already exists. If it does, leave it untouched. If it does not
exist, create it with the following content:

```
OBSIDIAN_VAULT_PATH=vault
OBSIDIAN_RAW_DIR=vault/_raw
# Subjects are created on first ingest; no need to pre-declare.
```

## Step 3: Ensure `.manifest.json` Exists

Check whether `vault/.manifest.json` already exists. If it does, leave it untouched. If it
does not exist, create it with exactly this content:

```json
{"version":1,"sources":{}}
```

## Step 4: Verify Setup

Run a quick sanity check. Confirm all of the following are true:

- [ ] `vault/_raw/` exists
- [ ] `vault/_archive/` exists
- [ ] `vault/resources/` exists
- [ ] `vault/library/` exists
- [ ] `vault/history/` exists
- [ ] `vault/.env` exists and contains `OBSIDIAN_VAULT_PATH`
- [ ] `vault/.manifest.json` exists and contains `{"version":1,"sources":{}}`
- [ ] No `index.md`, `log.md`, or `hot.md` present at vault root

Report any item that failed. If all pass, tell the user the vault is ready and they can drop
files into `vault/_raw/` and run `/ingest` to begin.

## What This Skill Does NOT Do

- Does **not** create subject directories — those are created by `ingest` on first use.
- Does **not** create `index.md`, `log.md`, or `hot.md` — there are no such files in this vault.
- Does **not** set up Obsidian plugins or any `.obsidian/` configuration — this project uses no plugins.
- Does **not** overwrite any file or folder that already exists.
