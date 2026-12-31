# 011: A score and a recap instead of priorities

Status: accepted, 2026-12-31. Changes one rule of [ADR-010](010-trackers.md).

## Context

Three priorities a day were another list to fill in. What was missing is how the day felt, to compare it later with the habits that were kept.

## Decision

- Each day can have a score from 1 to 10, with one decimal, and a short recap. Both are optional.
- Priorities are gone, so a day is good when at least half of its trackers are kept.
- The score never decides whether a day is good. Doing and feeling stay apart, so they can be compared.

## Consequences

- Version 10 deletes saved priorities, and past days are judged by trackers only.
- The recap leaves the app only when it is copied by hand.
