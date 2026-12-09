---
last_verified: {{DATE}}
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

---

## In-Flight Operations

| Status | Project | Operation / Deliverable | Source Ref | Target / Expiry Date |
| :--- | :--- | :--- | :--- | :--- |

---

## Recently Resolved (Ready for Archive)

| Status | Project | Milestone Completed | Source Ref | Completed On |
| :--- | :--- | :--- | :--- | :--- |

---

## Maintenance Lifecycle Rules
1. **Prune on Completion**: Any item marked `[RESOLVED]` for more than 7 days is moved to `log.md` and removed here.
2. **Review Overdue Flag**: If `today > Expiry Date` and status is still `[ACTIVE]` or `[IN-FLIGHT]`, `exbrain lint --fix` elevates it to `[EXPIRED]`.
