# 013: No calendar

Status: accepted, 2027-01-01. Replaces [ADR-009](009-changing-one-day-of-a-repeating-event.md).

## Context

The app had a calendar with events that repeat and can be dragged. It never counted towards habits or goals, other calendars do it better, and it was about a fifth of the code.

## Decision

The app is for habits, goals and the reasons behind them. It has no events, and planning time is left to another calendar.

## Consequences

- Version 12 deletes saved events. Older backups still import, without them.
- Nothing in the app needs the time of day any more, only the day.
