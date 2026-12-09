---
last_verified: 2026-12-09
source_revision: "initial"
review_cadence: 30d
freshness_status: fresh
---

# `edge-sensor-api` — Non-Negotiables & System Invariants

> **Agent Warning**: Do not violate these rules during refactors or feature additions.

## Non-Negotiable Invariants
1. **Offline Ring Buffer Persistence**: Edge telemetry must spool to local disk before network sync; never drop sensor frames on transient cellular outages.
2. **WAL Mode on Local SQLite**: Local embedded SQLite databases must always run with `PRAGMA journal_mode=WAL;` to avoid write-lock contention (see [[wiki/shared/dual-mode-failover.md|Dual-Mode Failover]]).
3. **Zero Hardcoded Secrets**: API keys (`INGEST_API_KEY`, `DATABASE_URL`) are strictly injected via environment variables.

## Refactoring Guardrails (What NOT To Do)
- **DO NOT** revert to synchronous single-file SQLite without WAL mode (archived in [[wiki/retired/edge-sensor-demo-shortcuts.md|Retired Shortcuts]]).
- **DO NOT** hardcode fallback API keys in route handlers.

## Verification Commands
```bash
pytest -q
```
