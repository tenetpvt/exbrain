# EX Brain — Operating Schema & Agent Instructions

This document defines the schema, automated CLI workflows, and maintenance rules for **EX Brain**, a persistent, Git-backed, Obsidian-ready developer knowledge base built on the **Karpathy LLM-wiki pattern**:
- **Raw sources are immutable**: Agents never modify files inside `raw/` or mutate external source repositories during wiki curation.
- **Agent owns synthesis; CLI owns enforcement**: Agents write architectural prose and cross-links; the zero-dependency `exbrain` CLI handles deterministic validation (`git` drift, date expiry, wikilinks, 7-page integrity, ADRs, and secret scanning).
- **Obsidian-native without third-party plugins**: User-facing folders (`wiki/`, `raw/`) never start with a dot, so stock Obsidian opens the vault and Graph View immediately with zero plugins.

---

## 1. Directory Structure

```text
EX Brain/
├── AGENTS.md                 <- This schema and agent instructions
├── exbrain.config.json       <- Maps wiki project names to local repo paths
├── package.json              <- Zero-dependency Node.js (>=20) CLI definition
├── bin/exbrain.mjs           <- CLI entry point (`status`, `lint`, `init`, `new`, `query`, `fold`, `hooks`)
├── src/                      <- Modular CLI implementation (vault, lint, commands)
├── skills/                   <- Cross-agent SKILL.md pack + plugin.json
├── templates/                <- Clean starter templates for `init` and `new`
├── tests/                    <- Automated node:test suite
├── raw/                      <- Immutable source snapshots, PDFs, reference docs
└── wiki/                     <- Agent-maintained knowledge base
    ├── hot.md                <- Short-lived operational dashboard (status, owner, ADR, expiry)
    ├── index.md              <- Machine-checkable catalog (last verified, revision, cadence)
    ├── log.md                <- Append-only event history with compact diff summaries
    ├── archive/              <- Folded historical log entries (`exbrain fold`)
    ├── shared/               <- Cross-project concept pages (single source of truth)
    ├── retired/              <- Completed hackathon shortcuts & superseded ADRs
    └── <project-name>/       <- Project-specific knowledge bases (7 core documents)
        ├── project.md        <- FAST ORIENTATION: purpose, phase, repo, run commands, owner, deploy
        ├── interfaces.md     <- BOUNDARIES: API routes, event payloads, DB entities, env keys, contracts
        ├── invariants.md     <- NON-NEGOTIABLES: guardrail rules, what NOT to do, verification commands
        ├── stack.md          <- Languages, frameworks, runtimes, package configs
        ├── patterns.md       <- Architectural styles, data flows, UI conventions
        ├── decisions.md      <- Standardized ADRs (ID, Date, Status, Alternatives, Consequences)
        └── bugs.md           <- Known quirks, edge cases, fixes, and troubleshooting
```

---

## 2. Core Behaviors & Automated CLI Workflows

Deterministic checks are executed by the `exbrain` CLI (`node bin/exbrain.mjs <cmd>` or `exbrain <cmd>`):
- `exbrain status` — Shows live git commit drift across all mapped projects plus `hot.md` health.
- `exbrain lint [--fix]` — Runs deterministic YAML, git drift, cadence expiry, 7-page integrity, 7-field ADR, wikilink, orphan page, `hot.md` expiry, and secret-leak checks.
- `exbrain new <project> [--path <repo-dir>]` — Scaffolds a compliant 7-file project skeleton and registers it in `wiki/index.md`.
- `exbrain query <term> [--project <name>] [--json]` — Fast offline search prioritizing `invariants.md`, `project.md`, `hot.md`, and `shared/`.
- `exbrain fold [--keep 25]` — Archives older `wiki/log.md` entries into `wiki/archive/log-archive.md`.
- `exbrain hooks install` — Installs the `.git/hooks/pre-commit` auto-lint hook.

### 2.1 `ingest <project>`
* **Trigger**: Ingesting a new project folder or re-scanning an existing one after `exbrain status` detects drift.
* **Actions**:
  1. If new, run `exbrain new <project> --path <repo-path>`.
  2. Inspect the source project's current git revision (`git rev-parse --short HEAD`), manifests, READMEs, routes, schemas, and `.env.example`.
  3. Update the project's **7 core wiki pages** (`project.md`, `interfaces.md`, `invariants.md`, `stack.md`, `patterns.md`, `decisions.md`, `bugs.md`).
  4. Keep standardized YAML frontmatter (`last_verified`, `source_revision`, `review_cadence`, `freshness_status`) up to date on every touched page.
  5. Ensure all ADRs in `decisions.md` strictly follow the 7-field template below.
  6. Extract cross-project patterns into `wiki/shared/` and link rather than duplicate.
  7. Quarantine obsolete demo/hackathon shortcuts in `wiki/retired/` and mark superseded ADRs.
  8. Document any contradictions discovered between live code and existing wiki pages.
  9. Never modify files inside `raw/`.
  10. Append a **Compact Diff Summary** to `wiki/log.md`, update `wiki/index.md`, and refresh `wiki/hot.md`.
  11. **Auto-Verify**: Always run `node bin/exbrain.mjs lint` after finishing ingestion.
* **Execution Rule**: Default to **one project at a time** and summarize changes before moving to the next, unless explicitly instructed to batch.

### 2.2 `query <question>`
1. Run `exbrain query <term>` (or read `wiki/index.md` + `wiki/hot.md`) to locate relevant pages and check freshness.
2. Read the relevant `<project>/project.md` and `<project>/invariants.md` before diving into detailed files.
3. Open only the specific wiki pages needed and cite exact paths (e.g., `[[wiki/<project>/decisions.md]]`).
4. **Knowledge Retention Rule**: If the query produces a durable cross-cutting synthesis (trade-off matrix, architecture comparison, gap analysis), write it back into `wiki/shared/` or `<project>/`, register it in `wiki/index.md`, log it in `wiki/log.md`, and run `exbrain lint`.

### 2.3 `lint`
1. Run `node bin/exbrain.mjs lint` (or `--fix` to sync frontmatter `freshness_status` and elevate overdue `hot.md` items to `[EXPIRED]`) — **never perform date math or git hash lookups by hand when the CLI exists**.
2. Address semantic checks the CLI cannot judge: contradictions across docs, interface drift against live code declarations, and unextracted concepts appearing in 2+ projects.

### 2.4 `fold`
* Run `node bin/exbrain.mjs fold --keep 25` whenever `wiki/log.md` grows past ~25–50 entries. Older entries move cleanly to `wiki/archive/log-archive.md`.

---

## 3. Standardized ADR Specification (Mandatory Template)

Every Architecture Decision Record in `<project-name>/decisions.md` must include all 7 fields:

```markdown
## [ADR-XXX] <Title>
- **ID**: ADR-XXX
- **Date**: YYYY-MM-DD
- **Status**: Proposed | Accepted | Deprecated | Superseded by [ADR-YYY] | Superseded by [[wiki/retired/<project>-assumptions.md]]
- **Context**: Problem statement, operational constraints, and engineering drivers.
- **Decision**: The chosen technical approach, library, or architecture pattern.
- **Alternatives Considered**:
  - *<Alternative 1>*: Specific reasons and trade-offs why it was rejected.
  - *<Alternative 2>*: Specific reasons and trade-offs why it was rejected.
- **Consequences**:
  - *Positive*: Advantages gained.
  - *Negative / Trade-offs*: Liabilities, constraints, or added complexity.
```

### 3.1 Handling Superseded Decisions & Demo Assumptions
- **Never delete historical ADRs**: Change `Status` to `Superseded by [ADR-YYY]` or `Superseded by [[wiki/retired/<note>.md]]` and add a **Supersession Note** explaining what replaced it and why.

---

## 4. `hot.md` Operational Dashboard Standard

`wiki/hot.md` is an **ephemeral operational dashboard**, NOT a persistent backlog. Every item must specify:
1. **Status**: `[ACTIVE]` | `[IN-FLIGHT]` | `[BLOCKED]` | `[RESOLVED]` | `[EXPIRED]`
2. **Project / Owner**: Project or domain name
3. **Source Issue / ADR**: Explicit reference (`ADR-002`, `bugs.md#...`)
4. **Expiry / Review Date**: `YYYY-MM-DD` (checked automatically by `exbrain lint`)

---

## 5. Machine-Checkable Freshness & Metadata Standard

Every markdown page in `wiki/` must begin with YAML frontmatter:

```yaml
---
last_verified: YYYY-MM-DD
source_revision: "5836bb4"     # Git short hash, "system", "cross-project", or "doc-..."
review_cadence: 30d            # 7d, 14d, 30d, 60d, 90d, or continuous
freshness_status: fresh        # fresh | review_due | stale_code_drift
---
```

---

## 6. Security & Secret Sanitization Policy

* **ABSOLUTE RULE**: **NEVER** write real secrets, API keys, passwords, bearer tokens, private keys, or credentials into any wiki document, config, or log.
* Note only the storage mechanism and env key name (e.g., `GEMINI_API_KEY` loaded from `.env` or `local.properties`).
* `exbrain lint` and the Git `pre-commit` hook scan `wiki/` and `AGENTS.md` and fail immediately with exit code `1` if a live secret pattern is detected.

---

## 7. Log Formatting Standard & Compact Diff Summary

### Ingestion Format
```markdown
## [YYYY-MM-DD] ingest | <project> — <title>
### Ingestion Diff Summary
- **Changed Dependencies**: Added, removed, or bumped dependencies (or "None")
- **New Routes / Entities**: Added API routes, database models, or UI views
- **Deleted Paths**: Deprecated or removed endpoints, scripts, or files
- **Decisions Affected**: ADRs accepted, superseded, or updated
- **Contradictions Found**: Discrepancies between code, docs, and environment variables
- **Affected Wiki Files**: Links to added or modified wiki documents
```

### General Event Format (`query`, `lint`, `fold`)
```markdown
## [YYYY-MM-DD] <action> | <title>
- **Details**: Brief description of what was processed, changed, or synthesized.
- **Affected Files**: Links to added or modified wiki documents.
```

---

## 8. Retired Area & Superseded Assumptions Protocol

The `wiki/retired/` directory preserves historical hackathon/MVP compromises so active agents understand why legacy code exists without treating retired shortcuts as active architecture standards.
