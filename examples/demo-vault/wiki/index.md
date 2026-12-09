---
last_verified: 2026-12-09
source_revision: "system"
review_cadence: 30d
freshness_status: fresh
---

# EX Brain — Master Catalog & Machine-Checkable Wiki Index

> **Machine-Checkable Catalog**: Every page in the wiki indexed with canonical link, one-line summary, verification date, source revision, review cadence, and freshness status.

---

## Core Wiki Navigation

| Page | One-Line Summary | Last Verified | Source Revision | Cadence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [[wiki/hot.md\|hot.md]] | Ephemeral operational dashboard: active focus, blockers, review targets | 2026-12-09 | system | 7d | `fresh` |
| [[wiki/log.md\|log.md]] | Append-only event history with compact diff summaries | 2026-12-09 | system | continuous | `fresh` |
| [[AGENTS.md\|AGENTS.md]] | Operating schema, 7-page standard, ADR templates, and linting rules | 2026-12-09 | system | 30d | `fresh` |
| [[wiki/retired/index.md\|retired/index.md]] | Master catalog of retired assumptions and superseded decisions | 2026-12-09 | system | 60d | `fresh` |

---

## Shared Concepts (Cross-Project Architecture)

| Concept Page | One-Line Summary | Last Verified | Source Revision | Cadence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [[wiki/shared/dual-mode-failover.md\|shared/dual-mode-failover.md]] | Pre-flight PostgreSQL / SQLite WAL and mock-fixture failover seam | 2026-12-09 | cross-project | 60d | `fresh` |

---

## Retired Knowledge & Superseded Assumptions

| Document | One-Line Summary | Last Verified | Source Revision | Cadence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [[wiki/retired/index.md\|retired/index.md]] | Operational guide to retired shortcuts and superseded ADRs | 2026-12-09 | system | 60d | `fresh` |
| [[wiki/retired/edge-sensor-demo-shortcuts.md\|retired/edge-sensor-demo-shortcuts.md]] | Retired default SQLite locking compromise superseded by WAL + Postgres | 2026-12-09 | `initial` | 60d | `fresh` |

---

## Project Catalogs (Core 7-Page Knowledge Bases)

### edge-sensor-api
*Git Ref*: `initial`

| Document | One-Line Summary | Last Verified | Source Revision | Cadence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [[wiki/edge-sensor-api/project.md\|edge-sensor-api/project.md]] | Core project documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/edge-sensor-api/interfaces.md\|edge-sensor-api/interfaces.md]] | Core interfaces documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/edge-sensor-api/invariants.md\|edge-sensor-api/invariants.md]] | Core invariants documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/edge-sensor-api/stack.md\|edge-sensor-api/stack.md]] | Core stack documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/edge-sensor-api/patterns.md\|edge-sensor-api/patterns.md]] | Core patterns documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/edge-sensor-api/decisions.md\|edge-sensor-api/decisions.md]] | Core decisions documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/edge-sensor-api/bugs.md\|edge-sensor-api/bugs.md]] | Core bugs documentation | 2026-12-09 | `initial` | 30d | `fresh` |

### ops-web-console
*Git Ref*: `initial`

| Document | One-Line Summary | Last Verified | Source Revision | Cadence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [[wiki/ops-web-console/project.md\|ops-web-console/project.md]] | Core project documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/ops-web-console/interfaces.md\|ops-web-console/interfaces.md]] | Core interfaces documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/ops-web-console/invariants.md\|ops-web-console/invariants.md]] | Core invariants documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/ops-web-console/stack.md\|ops-web-console/stack.md]] | Core stack documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/ops-web-console/patterns.md\|ops-web-console/patterns.md]] | Core patterns documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/ops-web-console/decisions.md\|ops-web-console/decisions.md]] | Core decisions documentation | 2026-12-09 | `initial` | 30d | `fresh` |
| [[wiki/ops-web-console/bugs.md\|ops-web-console/bugs.md]] | Core bugs documentation | 2026-12-09 | `initial` | 30d | `fresh` |
