# EX Brain

[![CI](https://github.com/tenetpvt/exbrain/actions/workflows/ci.yml/badge.svg)](https://github.com/tenetpvt/exbrain/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](package.json)
[![Dependencies: Zero](https://img.shields.io/badge/dependencies-0-success.svg)](package.json)

**Persistent, Git-drift-checked Markdown memory for AI coding agents — built on the [Karpathy LLM-Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) pattern.**

Stop re-explaining your codebase to Claude Code, Cursor, Codex, and Antigravity every session. EX Brain gives agents a structured multi-repo knowledge base with **hard architectural guardrails (`invariants.md`)**, **obsolete-shortcut quarantine (`retired/`)**, and a **zero-dependency Node.js CLI** that detects stale code drift, broken links, expired tasks, and leaked API keys in `<100ms` at `$0` token cost.

![EX Brain Obsidian Graph View](assets/obsidian-graph.jpg)
*Obsidian Graph View of the bundled `examples/demo-vault` and repository layout—plain Markdown files, zero plugins or database daemons required.*

---

## Why Developers Use EX Brain

| Pain Point | How EX Brain Fixes It |
| :--- | :--- |
| **Vector RAG loses context** across files and re-discovers architecture from scratch every prompt. | **Compounding Markdown Wiki**: Agents synthesize code once into cross-linked project pages and a master `index.md`. |
| **Static `CLAUDE.md` / memory banks** silently rot as soon as your code moves ahead. | **Live Git Drift Detection (`exbrain lint`)**: Compares page `source_revision` against live `git rev-parse --short HEAD` in milliseconds. |
| **Agents break working fixes** or resurrect old hackathon/MVP shortcuts. | **`invariants.md` + `retired/`**: Non-negotiables tell agents what NOT to touch; `retired/` marks superseded compromises non-actionable. |
| **Cloud memory tools lock in your notes** behind SaaS APIs or local vector DB daemons. | **100% Local Markdown + Git + Obsidian**: Plain files in `wiki/` and `raw/` you own forever, viewable natively in Obsidian Graph View. |

---

## Quick Start

Requires **Node.js `>=20.0.0`** and **Git**. Zero `npm` dependencies.

### 1. Create Your Vault

* **Multi-repo brain** (one central vault tracking all your repositories):
  ```bash
  npx github:tenetpvt/exbrain init ./my-brain --obsidian
  cd my-brain
  ```
* **Inside an existing repo** (embeds `.exbrain/` inside your project):
  ```bash
  cd /path/to/your-repo
  npx github:tenetpvt/exbrain init --local
  ```
* **Clone & install globally** (recommended if you want the `exbrain` command everywhere):
  ```bash
  git clone https://github.com/tenetpvt/exbrain.git
  cd exbrain
  npm test
  npm link
  ```
* **Run from anywhere (`EXBRAIN_HOME`)**: Set `EXBRAIN_HOME=/path/to/my-brain` to run `exbrain status`, `query`, and `lint` from any project folder. Local `.exbrain/` or parent vaults still take precedence.

### 2. Register a Project & Check Drift

```bash
exbrain new edge-sensor-api --path ../edge-sensor-api
exbrain status
```

```text
EX Brain Status (2026-12-09)
Vault: /workspace/my-brain
Wiki pages: 18 | Errors: 0 | Warnings: 1
hot.md -> Active: 2, Blocked: 0, Expired: 0, Overdue now: 0, Resolved: 1

Tracked Projects (Wiki Rev vs Live Git HEAD):
  [OK]    ops-web-console   wiki=4a72c0d   live=4a72c0d
  [DRIFT] edge-sensor-api   wiki=9db191e   live=c7389c7
```

### 3. Enable Automatic Pre-Commit Protection

```bash
exbrain hooks install
```
Every `git commit` runs `exbrain lint --quiet`:
* **Blocks commits (`exit 1`)** if a live secret, PAT, or private key accidentally lands in your docs.
* **Warns immediately** if a tracked repo drifted ahead of the wiki or a `hot.md` deadline expired.

---

## How the Workflow Splits Between You, Your Agent & the CLI

1. **Before editing code** → Your agent runs `exbrain query "<topic>"` to load `invariants.md` and `project.md` first—preventing accidental regressions.
2. **After shipping changes** → You ask your agent to ingest the repo diff (`patterns.md`, `interfaces.md`, `decisions.md`, `bugs.md`, `log.md`).
3. **Verification & housekeeping** → The CLI handles all deterministic checks (`exbrain lint --fix`, `exbrain fold`) in milliseconds with zero token spend.

---

## Vault Structure

```text
my-brain/
├── AGENTS.md                 # Agent schema, 7-page standard, ADR & log rules
├── exbrain.config.json       # Maps project names to local git repo paths
├── raw/                      # Immutable source specs, PDFs, and reference drops
└── wiki/                     # Agent-maintained Markdown knowledge base
    ├── index.md              # Machine-checkable catalog with revision & cadence status
    ├── hot.md                # Ephemeral sprint/blocker dashboard with expiry dates
    ├── log.md                # Append-only event history with compact diff summaries
    ├── archive/              # Older log entries rotated via `exbrain fold`
    ├── shared/               # Cross-project patterns extracted across 2+ repos
    ├── retired/              # Quarantined MVP shortcuts & superseded ADRs
    └── <project-name>/       # Standardized 7-page project knowledge base:
        ├── project.md        # Fast orientation: purpose, repo path, run commands, deploy
        ├── interfaces.md     # Boundaries: API routes, DB schemas, env var names
        ├── invariants.md     # Non-negotiables: rules & guardrails agents MUST NOT break
        ├── stack.md          # Languages, frameworks, runtime configs
        ├── patterns.md       # Data flows, state seams, UI/system conventions
        ├── decisions.md      # 7-field Architecture Decision Records (ADRs)
        └── bugs.md           # Known quirks, edge cases & verified fixes
```

### Try the Bundled Example Vault
Explore [`examples/demo-vault/`](examples/demo-vault) right after cloning:
```bash
cd examples/demo-vault
node ../../bin/exbrain.mjs status
node ../../bin/exbrain.mjs lint --strict
node ../../bin/exbrain.mjs query "WAL"
```

---

## Agent Setup (Antigravity, Claude Code, Codex, Cursor)

EX Brain includes a portable [`skills/`](skills/plugin.json) bundle alongside [`AGENTS.md`](AGENTS.md):

* **Antigravity / Claude Code / Codex**: Copy `skills/ex-brain`, `skills/ex-brain-lint`, and `skills/ex-brain-retire` into `~/.gemini/config/skills/`, `~/.claude/skills/`, or `.agents/skills/`.
* **Cursor / Windsurf / Cline**: Include [`AGENTS.md`](AGENTS.md) in your workspace rules and instruct the agent to run `exbrain query` before modifying code.

---

## CLI Reference

| Command | Description |
| :--- | :--- |
| `exbrain init [dir] [--local] [--obsidian] [--force]` | Scaffold a new vault (`--local` creates `.exbrain/` inside an existing repo). |
| `exbrain new <project> [--path <repo-dir>]` | Create a 7-page project folder, read live `git HEAD`, and register in `wiki/index.md`. |
| `exbrain status [--json]` | Show Git commit drift across all tracked repos and `hot.md` counts. |
| `exbrain lint [--fix] [--strict] [--quiet] [--json]` | Validate frontmatter, Git drift, review cadences, 7-page completeness, 7-field ADRs, broken links, orphan pages, `hot.md` expiry, and secrets. |
| `exbrain query <term> [--project <name>] [--json]` | Offline search ranked by `invariants.md` → `project.md` → `hot.md` → `shared/`. |
| `exbrain fold [--keep 25] [--dry-run]` | Archive older `wiki/log.md` entries into `wiki/archive/log-archive.md`. |
| `exbrain hooks install` | Install the `.git/hooks/pre-commit` auto-lint hook. |

---

## Development & Contributing

```bash
npm test
```

PRs and issues are welcome—please keep runtime dependencies at **zero**.

## License

[MIT](LICENSE) © 2026 Tanmay Nath
