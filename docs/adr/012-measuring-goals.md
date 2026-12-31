# 012: Three ways to measure a goal

Status: accepted, 2026-12-31

## Context

Every goal was a list of steps. Some goals are really what a habit adds up to, such as hours of practice, and some are a single thing to do. Logging those twice, or making up steps for them, is work without a use.

## Decision

A goal has one measure:

- **Steps:** how many are done.
- **Habits:** what one or more habits add up to from a chosen day. Amounts are added when all of them are minimums in the same unit. Otherwise the days they were kept are counted.
- **Once:** done or not.

Progress is always worked out from the entries of the habits and never stored.

## Consequences

- Version 11 turns the steps of older goals into a measure.
- Correcting a past day of a habit also corrects its goals.
- Deleting a habit takes what it added away from its goals.
