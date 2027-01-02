# 023: Habits without categories

Status: accepted, 2027-01-02. Replaces the amounts for each category of [ADR-010](010-trackers.md).

## Context

A habit with an amount could be split into categories, each with its own amount for a day. That added a list to the form, a choice to every log and a card to Progress, for something that two habits do as well.

## Decision

A habit is one thing, with at most one amount for each day. Who wants to tell two things apart makes two habits.

## Consequences

- Logging asks for nothing but the amount.
- Time can't be split within a habit any more. A goal can still add up several habits.
- Nothing is done to add up older amounts for each category: a file with several on one day is refused.
