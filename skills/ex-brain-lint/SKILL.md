---
name: ex-brain-lint
description: >
  Audit an EX Brain vault for git code drift, expired review windows, broken links,
  orphan pages, missing 7-page project structure, non-compliant ADRs, and leaked secrets.
  Runs deterministic CLI verification first, then checks semantic contradictions.
---

# EX Brain Lint

Offload deterministic bookkeeping to the CLI, then spend agent reasoning only on semantic checks.

## 1. Run Deterministic Audit First

Run:
```bash
node bin/exbrain.mjs lint
```
(Or `exbrain lint` if installed globally; add `--fix` to automatically refresh `freshness_status` frontmatter and elevate overdue `hot.md` items to `[EXPIRED]`).

## 2. Review & Semantic Checks (Agent Layer)

After fixing any structural errors (`BROKEN_LINK`, `SECRET_LEAK`, `ORPHAN_PAGE`, `ADR_NON_COMPLIANT`):
1. If `DRIFT_DETECTED` appears for a project, inspect its git log since the last `source_revision` and re-ingest changes.
2. Check for semantic contradictions across `wiki/<project>/` and `wiki/shared/`.
3. Flag recurring technologies across 2+ projects that deserve extraction into `wiki/shared/`.
4. If `wiki/log.md` exceeds ~25–50 entries, run `exbrain fold --keep 25`.
