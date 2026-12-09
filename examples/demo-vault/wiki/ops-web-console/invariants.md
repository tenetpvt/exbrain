---
last_verified: 2026-12-09
source_revision: "initial"
review_cadence: 30d
freshness_status: fresh
---

# `ops-web-console` — Non-Negotiables & System Invariants

> **Agent Warning**: Do not violate these rules during refactors or feature additions.

## Non-Negotiable Invariants
1. **Non-Destructive Map Theme Toggles**: Never call `map.setStyle()` at runtime when toggling dark/light basemaps; toggle layer visibility instead so active GeoJSON sources stay mounted.
2. **Mock Fallback Seam**: Dashboard panels must render deterministic demo data when `edge-sensor-api` is unreachable (see [[wiki/shared/dual-mode-failover.md|Dual-Mode Failover]]).

## Refactoring Guardrails (What NOT To Do)
- **DO NOT** expose server-only tokens via `NEXT_PUBLIC_*` environment variables.
