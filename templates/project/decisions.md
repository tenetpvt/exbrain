---
last_verified: {{DATE}}
source_revision: "{{REVISION}}"
review_cadence: 30d
freshness_status: fresh
---

# {{PROJECT}} — Architecture Decision Records (ADRs)

## [ADR-001] Initial Architecture Baseline
- **ID**: ADR-001
- **Date**: {{DATE}}
- **Status**: Accepted
- **Context**: Baseline technical choices captured at initial ingestion.
- **Decision**: Document core stack and architectural boundaries.
- **Alternatives Considered**:
  - *Ad-hoc undocumented changes*: Rejected because cross-session context is lost.
- **Consequences**:
  - *Positive*: Agents share deterministic architecture context.
  - *Negative / Trade-offs*: Requires running `exbrain lint` after major refactors.
