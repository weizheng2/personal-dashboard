# 015: Stats by the calendar

Status: accepted, 2027-01-01. Replaces the periods of [ADR-014](014-what-stats-count.md); the rest of it stays.

## Context

Stats covered 4 or 13 whole weeks, so that every weekday was there as often. But people think in months and years, and dates such as "2 Oct to 31 Dec" are hard to place.

## Decision

- A period is a calendar month, quarter or year. The latest one holds yesterday.
- One that isn't over is compared with the same number of days of the one before.

## Consequences

- In the first days of a month or quarter there is little to see. The arrow goes to the one before.
- Some weekdays are there once more than others. Averages by weekday don't change because of it.
