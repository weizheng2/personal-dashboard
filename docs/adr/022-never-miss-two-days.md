# 022: Never miss two days

Status: accepted, 2027-01-02. Replaces the rule for a daily streak of [ADR-004](004-local-dates-and-streaks.md).

## Context

One missed day set the streak of a daily habit back to nothing, which says more about one bad day than about the habit. A smaller minimum for each habit was considered, but it would be one more thing to set and to log.

## Decision

- A daily streak goes on after one missed day, and ends after two in a row. It counts the days that were done, not the missed ones.
- While days are missed, Today warns beside the habit until it is done: after one that a second shouldn't follow, and after more how many there were. A habit that was never done has no warning.
- Weekly streaks stay as they were, because their weeks already have free days.

## Consequences

- Streaks of the past are longer than before, as they are worked out from the entries. Nothing that is stored changes.
- A habit done every other day keeps its streak. The share of days done still shows the difference.
