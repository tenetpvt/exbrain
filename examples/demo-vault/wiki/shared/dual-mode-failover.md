---
last_verified: 2026-12-09
source_revision: "cross-project"
review_cadence: 60d
freshness_status: fresh
---

# Shared Pattern — Dual-Mode Cloud / Edge Failover

## Overview
Both [[wiki/edge-sensor-api/project.md|edge-sensor-api]] and [[wiki/ops-web-console/project.md|ops-web-console]] use a pre-flight connection check so local evaluation and offline field deployments never crash on startup when cloud credentials are absent.

## Contract
1. Attempt PostgreSQL connection with a short pre-flight ping (`pool_pre_ping=True`).
2. When offline or unconfigured, fall back transparently to local SQLite in `WAL` mode (backend) or deterministic mock fixtures (frontend).
3. Never require live production cloud secrets just to run local tests or demos.
