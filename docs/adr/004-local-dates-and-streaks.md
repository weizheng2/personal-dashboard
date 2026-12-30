# 004: Local dates and streak rules

Status: accepted, 2026-12-30

## Context

A habit belongs to the day the person lived it. Timestamps move between days when the time zone or the clock changes.

## Decision

- A day is a `YYYY-MM-DD` string taken from the device's local calendar. Day arithmetic uses UTC internally, where every day has 24 hours.
- Weeks run from Monday to Sunday.
- A habit is done either daily or a number of times a week (1 to 6). Seven times a week is the same as daily.
- A daily streak counts consecutive days. A weekly streak counts consecutive weeks that reach the target.
- Today, or the current week, counts once it is done. Until then it doesn't break the streak.
- Days can be corrected in the past but not set in the future.

## Consequences

- Travelling or a clock change never moves a completed day.
- Changing a habit's schedule recalculates its whole history with the new rule.
