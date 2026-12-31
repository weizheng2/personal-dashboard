# 005: What makes a good day

Status: replaced by [ADR-008](008-events-do-not-count.md), 2026-12-31

## Context

The Year page and the streak in the top bar need one rule to judge a day. The rule has to work from what is already stored, and stay fair when habits change.

## Decision

- A day's plan is its habits, written priorities and calendar events. A day is good when at least half of that plan is done.
- A daily habit counts from the first day it was done. A weekly habit only counts on the days it is done, because it isn't due on any fixed day.
- Water, sleep, exercise and tasks don't count. They are things to look at, not a test.
- Today can extend the streak of good days but can't break it.

## Consequences

- Nothing extra is stored, so correcting a past day corrects the year.
- Adding a habit doesn't change past days, but deleting one does, because its history goes with it.
- An event that is never ticked lowers its day.
