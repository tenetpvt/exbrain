---
last_verified: 2026-12-09
source_revision: "system"
review_cadence: 7d
freshness_status: fresh
---

# EX Brain — Operational Focus Dashboard

> **Short-Lived Operational Surface**: Tracks active blockers, sprint operations, and near-term review targets. Expired items are automatically flagged by `exbrain lint`.

---

## Critical / Blockers

| Status | Project | Task / Issue | Source Ref | Review / Expiry Date |
| :--- | :--- | :--- | :--- | :--- |
| `[ACTIVE]` | **edge-sensor-api** | Add automated load test covering 20 Hz WAL concurrent writes | [[wiki/edge-sensor-api/invariants.md]] | **2026-12-20** |

---

## In-Flight Operations

| Status | Project | Operation / Deliverable | Source Ref | Target / Expiry Date |
| :--- | :--- | :--- | :--- | :--- |
| `[ACTIVE]` | **ops-web-console** | Verify non-destructive basemap switch preserves live GeoJSON overlays | [[wiki/ops-web-console/invariants.md]] | **2026-12-22** |

---

## Recently Resolved (Ready for Archive)

| Status | Project | Milestone Completed | Source Ref | Completed On |
| :--- | :--- | :--- | :--- | :--- |
| `[RESOLVED]` | **edge-sensor-api** | Enabled SQLite WAL fallback and superseded ADR-001 | [[wiki/retired/edge-sensor-demo-shortcuts.md]] | 2026-12-09 |

---

## Maintenance Lifecycle Rules
1. **Prune on Completion**: Any item marked `[RESOLVED]` for more than 7 days is moved to `log.md` and removed here.
2. **Review Overdue Flag**: If `today > Expiry Date` and status is still `[ACTIVE]` or `[IN-FLIGHT]`, `exbrain lint --fix` elevates it to `[EXPIRED]`.
