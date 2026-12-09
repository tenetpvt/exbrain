---
last_verified: 2026-12-09
source_revision: "initial"
review_cadence: 30d
freshness_status: fresh
---

# `edge-sensor-api` — Architecture Decision Records (ADRs)

## [ADR-001] Default SQLite Rollback Journal for Prototype
- **ID**: ADR-001
- **Date**: 2026-10-01
- **Status**: Superseded by [ADR-002] and [[wiki/retired/edge-sensor-demo-shortcuts.md]]
- **Context**: Needed zero-config persistence during an initial 24-hour prototype sprint.
- **Decision**: Used default SQLite journaling without concurrent write tuning.
- **Alternatives Considered**:
  - *Managed PostgreSQL*: Rejected for prototype due to network setup latency during offline demos.
- **Consequences**:
  - *Positive*: Zero setup time on day one.
  - *Negative / Trade-offs*: Failed with `database is locked` once concurrent writes exceeded ~15 req/sec.
- **Supersession Note**: Replaced by [ADR-002] enabling SQLite WAL mode locally and PostgreSQL in cloud deployments.

## [ADR-002] Dual-Mode PostgreSQL / SQLite WAL Persistence Seam
- **ID**: ADR-002
- **Date**: 2026-11-15
- **Status**: Accepted
- **Context**: Production clusters run PostgreSQL while offline field units still require local embedded persistence.
- **Decision**: Implement a pre-flight connection check ([[wiki/shared/dual-mode-failover.md]]) that uses PostgreSQL when reachable and local SQLite with `WAL` mode offline.
- **Alternatives Considered**:
  - *PostgreSQL-Only*: Breaks offline field tests and local zero-config evaluation.
- **Consequences**:
  - *Positive*: Zero lockups under load while keeping one-command offline startup.
  - *Negative / Trade-offs*: Schema migrations must remain compatible across both engines.
