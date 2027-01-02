# 021: Missed days in Trends

Status: accepted, 2027-01-02. Changes how Trends draw what [ADR-014](014-what-stats-count.md) leaves out.

## Context

The line of an amount was the average of the last 7 days, without the days that had no entry. A missed day didn't show, or stood at the height of the days around it, and the line broke where little was logged. A habit that is done or not had a line with the percentage of the last days, which was hard to read.

## Decision

- The line of a habit shows each day as it was logged, and zero for a day without an entry, from its first entry on. It isn't an average, so every missed day is at the bottom. Over a year, where single days can't be told apart, each point is the average of 7 days, with the missed ones as zero. A habit without entries in the period has no graph.
- A habit that is done or not has a box for each day, and the number of days as its figure.
- The averages, weekdays, connections and the day score still leave out what wasn't logged, as in ADR-014.

## Consequences

- The line goes up and down more.
- A forgotten entry looks the same as a missed day, also for a habit with a limit, where less is better.
- The average beside a graph can be higher than what its line shows.
