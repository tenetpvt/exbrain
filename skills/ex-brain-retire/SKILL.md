---
name: ex-brain-retire
description: >
  Quarantine obsolete hackathon shortcuts, MVP compromises, or superseded architecture
  decisions into wiki/retired/ without erasing historical context.
---

# EX Brain Retire Protocol

Never delete historical design decisions—quarantine them so active agents never copy outdated hacks.

## Steps

1. Document the retired shortcut in `wiki/retired/<project>-assumptions.md` with YAML frontmatter:
   - Original hackathon/MVP context and why it existed
   - Failure mode that caused retirement
   - Replacement production pattern and active file link
2. In `wiki/<project>/decisions.md`, change the ADR's `Status` to:
   `Superseded by [ADR-YYY]` or `Superseded by [[wiki/retired/<project>-assumptions.md]]`
   and append a short **Supersession Note** at the bottom of the ADR.
3. Add the note to `wiki/retired/index.md` and `wiki/index.md`.
4. Append an entry to `wiki/log.md` and verify zero broken links with `exbrain lint`.
