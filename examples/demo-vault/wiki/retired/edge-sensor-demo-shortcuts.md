---
last_verified: 2026-12-09
source_revision: "initial"
review_cadence: 60d
freshness_status: fresh
---

# Retired Shortcuts — `edge-sensor-api` MVP Era

> **Historical Record Only**: Do not treat these early hackathon shortcuts as active engineering standards.

## 1. Single-File SQLite Without WAL Mode
- **Original Shortcut**: Early prototype wrote concurrent sensor streams into SQLite using default rollback journaling.
- **Failure Mode**: Concurrent reads and 20 Hz sensor writes threw `database is locked` errors under load.
- **Replaced By**: `PRAGMA journal_mode=WAL;` for local edge nodes and PostgreSQL connection pooling in production (see [[wiki/edge-sensor-api/decisions.md|ADR-002]] and [[wiki/shared/dual-mode-failover.md|Dual-Mode Failover]]).
