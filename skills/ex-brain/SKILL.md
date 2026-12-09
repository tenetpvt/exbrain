---
name: ex-brain
description: >
  Persistent multi-repo developer memory based on the Karpathy LLM-Wiki pattern.
  Use when orienting in a tracked codebase, ingesting repo changes into wiki/,
  answering cross-project architecture questions, or checking invariants before refactoring.
---

# EX Brain — Developer Memory Workflow

Follow the schema in `AGENTS.md` and offload all deterministic checks to the `exbrain` CLI.

## 1. Fast Orientation (Always Before Editing Code)

1. Run `exbrain query <project-or-topic>` (or read `wiki/index.md` and `wiki/hot.md`).
2. Read `wiki/<project>/project.md` and `wiki/<project>/invariants.md` before proposing refactors.
3. Never treat notes inside `wiki/retired/` as active architecture standards.

## 2. `ingest <project>`

1. If `<project>` does not exist in `wiki/`, run:
   `exbrain new <project> --path <repo-path>`
2. Inspect the target repo's live `git rev-parse --short HEAD`, manifests, routes, DB models, and `.env.example` (never store actual secret values).
3. Update the 7 core pages under `wiki/<project>/`:
   - `project.md`, `interfaces.md`, `invariants.md`, `stack.md`, `patterns.md`, `decisions.md` (7-field ADRs), `bugs.md`.
4. Extract cross-project patterns into `wiki/shared/` and quarantine obsolete shortcuts into `wiki/retired/`.
5. Append a compact diff summary to `wiki/log.md` and update `wiki/index.md` + `wiki/hot.md`.
6. **Mandatory Auto-Lint**: Run `exbrain lint` before finishing to verify zero broken links, zero exposed secrets, and synced `source_revision` tags.

## 3. `query <question>`

1. Search fast via `exbrain query <term>` or check `wiki/index.md` + `wiki/hot.md`.
2. Read `project.md` + `invariants.md` first, then only the specific pages required.
3. Cite exact wiki paths in your answer.
4. **Knowledge Retention Rule**: If the answer synthesizes reusable cross-project insight, file it into `wiki/shared/` (or `<project>/`), register it in `wiki/index.md`, log it in `wiki/log.md`, and run `exbrain lint`.
