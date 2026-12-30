# 002: Light hexagonal layers

Status: replaced by [ADR-007](007-feature-modules.md), 2026-12-30

## Context

The rules for dates and streaks should be easy to test, and storage has to be replaceable. A full set of command, query and mapping layers would cost more than it returns here.

## Decision

Four folders: `domain`, `application`, `infrastructure` and `ui`. Dependencies point inward. There are only two ports, `StorageService` and `Clock`. ESLint rejects imports that cross the layers the wrong way.

## Consequences

- Domain code runs in tests without Angular or a browser.
- There are no command buses, DTO classes or repositories per entity. Add a layer only when a real need appears.
