# 009: Changing one day of a repeating event

Status: replaced by [ADR-013](013-no-calendar.md), 2027-01-01

## Context

A repeating event is stored once, with its first day and how it repeats. Changing or deleting it changed every day, past ones too.

## Decision

- An event keeps the days that were deleted (`skippedDays`) and its last day (`until`).
- Changing one day deletes that day and adds a separate event that doesn't repeat. Changing a day and the later ones ends the event the day before and adds a new one.
- Another repetition always applies from the opened day on, so it doesn't rewrite the past.

## Consequences

- A day that was changed on its own no longer follows the others. "All" doesn't reach it.
- Every copy is an ordinary event, so nothing else has to know about exceptions.
