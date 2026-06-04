# Running Evaluation Harness

This document describes how to run the trigger and functional evaluations for the claude-tutor project. Each evaluation entry in `evals.json` will be tested manually by following the steps below.

## Overview

The evaluation harness consists of two types of tests:

- **Trigger evals:** Verify that Claude invokes the correct skill when given a specific prompt.
- **Functional evals:** Verify that skill behaviour produces the expected state changes in the Obsidian vault.

## Trigger Evaluations

Trigger evals confirm that a given prompt correctly triggers the named skill. Manual execution is the baseline; automated testing via headless `claude -p` is possible but not required for review.

### Steps

1. **For each trigger eval entry** in `evals.json`:
   - Note the `prompt` and expected `should_trigger` skill name.

2. **Start a fresh Claude Code session** in the project directory.

3. **Paste the prompt** into the session.

4. **Observe the skill invoked:** Check which skill Claude invokes (via the skill tool call). Do NOT proceed with running the skill; we are only confirming the choice.

5. **Record result:**
   - **Pass:** The invoked skill name matches `should_trigger`.
   - **Fail:** The invoked skill differs or no skill is invoked.

6. **Repeat** for each entry.

## Functional Evaluations

Functional evals verify that running a skill with a given prompt produces the expected changes to vault state. The hook (`tests/test-hook.js`) enforces deterministic guard rails; these evals validate skill-specific behaviour.

### Steps

1. **For each functional eval entry** in `evals.json`:
   - Note the `setup` commands, `prompt`, and `expectations` list.

2. **Run setup:** Execute all commands in the `setup` array to initialise the test vault state.

3. **Run the prompt:** In a fresh Claude Code session, paste the prompt and allow it to complete.

4. **Verify expectations:** For each line in the `expectations` array, check the vault state:
   - Confirm files exist, are located in the correct directories, and contain the correct content.
   - Verify that metadata, frontmatter, links, and other structural elements match expectations.
   - Note any deviations.

5. **Record result:**
   - **Pass:** All expectations are met.
   - **Fail:** One or more expectations are not met; record which.

6. **Repeat** for each entry.

## Notes

- The hook and `node tests/test-hook.js` cover deterministic logic (e.g., file creation, link validation). Functional evals focus on skill behaviour and user-facing outcomes.
- When evals are added to `evals.json`, append new entries without modifying existing ones. This allows tracking of test history.
