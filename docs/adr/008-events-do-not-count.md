# 008: Events don't count towards a good day

Status: accepted, 2026-12-31. Replaces [ADR-005](005-what-makes-a-good-day.md).

## Context

Events could be ticked, and an event that was never ticked lowered its day. The calendar is for planning time, and ticking events was one more thing to keep up.

## Decision

- Events can't be ticked. A day's plan is its habits and written priorities.
- The rest stays as it was. A day is good when at least half of its plan is done. A daily habit counts from the first day it was done, and a weekly one only on the days it is done. Water, sleep, exercise and tasks don't count. Today can extend the streak of good days but can't break it.

## Consequences

- Version 6 of the stored data drops the ticks of past events, so past days are judged again without them.
- Adding, moving or deleting an event never changes a day.
