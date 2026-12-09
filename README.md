# EX Brain

[![CI](https://github.com/tenetpvt/exbrain/actions/workflows/ci.yml/badge.svg)](https://github.com/tenetpvt/exbrain/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](package.json)
[![Dependencies: Zero](https://img.shields.io/badge/dependencies-0-success.svg)](package.json)

**A zero-dependency, Git-backed, Obsidian-native developer memory engine built on the [Karpathy LLM-Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) pattern.**

EX Brain gives AI coding agents (Antigravity, Claude Code, Codex, Cursor) persistent, compounding architectural memory across one or many repositories—pairing **non-negotiable project invariants**, **retired-hack quarantine**, and **cross-project synthesis** with an **instant CLI linter** that catches Git code drift, expired reviews, broken wikilinks, and leaked secrets without spending a single LLM token.

![EX Brain Obsidian Graph View — zero plugins required](assets/obsidian-graph.jpg)
*Zero-plugin Obsidian Graph View showing interconnected `wiki/`, `shared/`, `retired/`, and project nodes out of the box.*

---

## Why EX Brain?

| Problem with Typical AI Memory | How EX Brain Solves It |
| :--- | :--- |
| **Vector RAG dumps** lose global structure and re-discover context from scratch every prompt. | **Compounding Markdown Wiki**: Agents read code once, cross-link architectures in `wiki/`, and maintain `index.md`. |
| **Prompt-only Memory Banks** (`CLAUDE.md` / `memory-bank/`) silently go stale when code moves ahead. | **Deterministic `exbrain lint`**: Compares YAML `source_revision` against live `git rev-parse --short HEAD` in `<100ms`. |
| **Agents break hard-won fixes** during refactors or copy old hackathon shortcuts. | **`invariants.md` + `retired/` Quarantine**: Guardrails block regressions; `retired/` marks superseded hacks non-actionable. |
| **Dot-folders break Obsidian** (forcing third-party plugins to view `.memory/`). | **Zero-Plugin Obsidian Ready**: User knowledge lives in `wiki/` and `raw/` (no leading dot), opening cleanly with Restricted Mode on. |

---

## Quick Start (30 Seconds)

Requires **Node.js `>=20.0.0`** and **Git**. Zero external `npm` dependencies.

### 1. Initialize a Vault

* **Option A — Central multi-repo brain** (one vault tracking all your projects):
  ```bash
  npx github:tenetpvt/exbrain init ./my-brain --obsidian
  cd my-brain
  ```
* **Option B — Repo-local mode** (embed `.exbrain/` inside an existing project):
  ```bash
  cd /path/to/your-repo
  npx github:tenetpvt/exbrain init --local
  ```
* **Option C — Clone and link globally**:
  ```bash
  git clone https://github.com/tenetpvt/exbrain.git
  cd exbrain
  npm test
  npm link
  ```

### 2. Track Your Projects

```bash
exbrain new edge-sensor-api --path ../edge-sensor-api
exbrain status
```

Example terminal output:
```text
EX Brain Status (2026-12-09)
Vault: /workspace/my-brain
Wiki pages: 18 | Errors: 0 | Warnings: 1
hot.md -> Active: 2, Blocked: 0, Expired: 0, Overdue now: 0, Resolved: 1

Tracked Projects (Wiki Rev vs Live Git HEAD):
  [OK]    ops-web-console   wiki=4a72c0d   live=4a72c0d
  [DRIFT] edge-sensor-api   wiki=9db191e   live=c7389c7
```

### 3. Install the Auto-Lint Pre-Commit Hook

```bash
exbrain hooks install
```
Every `git commit` now runs `exbrain lint --quiet` automatically—**blocking commits (`exit 1`)** if a live secret/API key leaks into docs and flagging drifted repos or expired `hot.md` items.

---

## Architecture & Directory Layout

```text
my-brain/
├── AGENTS.md                 # Operating schema, 7-page standard, ADR & log rules
├── exbrain.config.json       # Maps project names to local git repo paths
├── raw/                      # Immutable source drops (specs, PDFs, reference docs)
└── wiki/                     # Agent-maintained, Obsidian-ready Markdown knowledge base
    ├── index.md              # Machine-checkable catalog with revision & cadence metadata
    ├── hot.md                # Ephemeral operational dashboard with hard expiry dates
    ├── log.md                # Append-only event history with compact diff summaries
    ├── archive/              # Older log entries rotated by `exbrain fold`
    ├── shared/               # Cross-project architectural patterns & trade-off matrices
    ├── retired/              # Quarantined MVP shortcuts & superseded ADRs
    └── <project-name>/       # Standardized 7-page project knowledge base:
        ├── project.md        # Fast orientation: purpose, repo path, run commands, deploy
        ├── interfaces.md     # Boundaries: API routes, DB schemas, env var names
        ├── invariants.md     # Non-negotiables: rules & guardrails agents MUST NOT break
        ├── stack.md          # Languages, frameworks, runtime configs
        ├── patterns.md       # Data flows, state seams, UI/system conventions
        ├── decisions.md      # 7-field Architecture Decision Records (ADRs)
        └── bugs.md           # Known runtime quirks, edge cases & verified fixes
```

### Try the Bundled Example Vault
Clone the repo and explore [`examples/demo-vault/`](examples/demo-vault):
```bash
cd examples/demo-vault
node ../../bin/exbrain.mjs status
node ../../bin/exbrain.mjs lint --strict
node ../../bin/exbrain.mjs query "WAL"
```
You can also open `examples/demo-vault/` directly in **Obsidian** to inspect the Graph View and `[[wikilinks]]` with zero plugins.

---

## Using with AI Coding Agents

EX Brain ships a portable `skills/` pack ([`skills/plugin.json`](skills/plugin.json)) alongside [`AGENTS.md`](AGENTS.md):

* **Antigravity / Claude Code / Codex**: Copy `skills/ex-brain`, `skills/ex-brain-lint`, and `skills/ex-brain-retire` into your global skills directory (`~/.gemini/config/skills/` or `~/.claude/skills/`) or project `.agents/skills/`.
* **Cursor / Windsurf / Cline**: Point your workspace rules at `AGENTS.md` (and run `exbrain query <topic>` before refactoring).

**Recommended Agent Prompts:**
* *Before coding*: `"Orient on edge-sensor-api using exbrain query and check its invariants.md before editing."`
* *After coding*: `"Ingest recent commits from edge-sensor-api into EX Brain and run exbrain lint."`
* *When replacing a shortcut*: `"Retire the prototype SQLite shortcut using ex-brain-retire."`

---

## CLI Reference

| Command | Purpose |
| :--- | :--- |
| `exbrain init [dir] [--local] [--obsidian] [--force]` | Scaffold a clean vault (`--local` creates `.exbrain/` inside an existing repo). |
| `exbrain new <project> [--path <repo-dir>]` | Generate a 7-page project skeleton, grab live `git HEAD`, and update `wiki/index.md`. |
| `exbrain status [--json]` | Show live Git commit drift across all tracked repos plus `hot.md` health. |
| `exbrain lint [--fix] [--strict] [--quiet] [--json]` | Audit YAML frontmatter, Git drift, cadence expiry, 7-page integrity, 7-field ADRs, broken links, orphan pages, `hot.md` expiry, and secret leaks. |
| `exbrain query <term> [--project <name>] [--json]` | Instant offline search prioritized by `invariants.md` $\rightarrow$ `project.md` $\rightarrow$ `hot.md` $\rightarrow$ `shared/`. |
| `exbrain fold [--keep 25] [--dry-run]` | Rotate older `wiki/log.md` entries cleanly into `wiki/archive/log-archive.md`. |
| `exbrain hooks install` | Install `.git/hooks/pre-commit` auto-lint hook. |

---

## What `exbrain lint` Catches Automatically

* **`DRIFT_DETECTED`**: Tracked repository `git HEAD` moved ahead of page `source_revision`.
* **`EXPIRED_REVIEW_DUE`**: Page exceeded `last_verified + review_cadence` (`7d`, `14d`, `30d`, `60d`, `90d`; `continuous` never expires).
* **`SECRET_LEAK`**: Scans `wiki/` and `AGENTS.md` for live API keys, GitHub tokens, AWS keys, and private key blocks (**exits `1`** immediately).
* **`BROKEN_LINK` & `ORPHAN_PAGE`**: Verifies `[[wikilinks]]` and Markdown links across `wiki/` and detects unlinked pages.
* **`MISSING_CORE_PAGE` & `ADR_NON_COMPLIANT`**: Enforces 7-page project completeness and 7-field ADRs (`ID`, `Date`, `Status`, `Context`, `Decision`, `Alternatives Considered`, `Consequences`).
* **`HOT_ITEM_EXPIRED`**: Flags overdue dashboard rows (`--fix` promotes overdue `[ACTIVE]`/`[IN-FLIGHT]` rows to `[EXPIRED]` and updates YAML `freshness_status`).

---

## Development & Tests

```bash
npm test
```

Contributions, issues, and feature PRs are welcome—keep runtime dependencies at **zero**.

## License

[MIT](LICENSE) © 2026 Tanmay Nath
