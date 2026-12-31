# 010: Trackers instead of habits and fixed counters

Status: accepted, 2026-12-31. Replaces [ADR-008](008-events-do-not-count.md).

## Context

Habits were only yes or no, and water, sleep and exercise were fixed in the code. What a person wants to keep up changes, and often it is a small minimum or a limit.

## Decision

- Everything is a tracker: a tick, at least an amount, or at most an amount, with its own unit. It is asked for every day or some times a week.
- A day stores the amount for each category, and whether it was kept is worked out from the target. Nothing logged is not zero, so a forgotten day never counts as staying under a limit.
- A tracker is in focus, active or paused. Pausing keeps its history.
- A day is good when at least half of its trackers and written priorities are kept. A daily tracker counts from the first day it was logged, and until the last one when it is paused. A weekly one only counts on the days it is kept. Today can extend the streak of good days but can't break it. Events don't count.

## Consequences

- Changing a target judges the whole history again.
- Ticks can't become amounts, or the other way round, once something is logged.
- Data from before version 9 is not upgraded, because nobody used it outside development. [ADR-006](006-upgrading-stored-data.md) applies from version 9 on.
