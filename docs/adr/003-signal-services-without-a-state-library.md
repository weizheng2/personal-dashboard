# 003: Signal services without a state library

Status: accepted, 2026-12-30

## Context

The whole state is one small document: habits, goals and the theme.

## Decision

One `DashboardStore` holds the document in a signal and saves it after each change. Small services for habits, goals, theme and backups expose computed signals and use cases on top of it. There is no state library.

## Consequences

- There is one place where state changes and is saved.
- Changes show immediately and are saved afterwards, so a failed save must be shown to the user.
