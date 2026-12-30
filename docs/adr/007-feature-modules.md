# 007: Feature modules with layers inside

Status: accepted, 2026-12-30. Replaces [ADR-002](002-light-hexagonal-layers.md).

## Context

With the layers at the top, one feature was spread over four folders, with its tests in between. To change habits you had to open all of them.

## Decision

- `src/app/modules/<feature>/` holds everything about one feature, in the layers it needs: `domain`, `application`, `infrastructure` and `ui`.
- `src/app/shared/` has the same layers, for what belongs to no feature. It imports no module.
- Dependencies between layers still point inward, and ESLint checks it. There are still only two ports, `StorageService` and `Clock`.
- A module may use the domain, services and components of another one. It imports its own files by relative path and everything else by alias.
- Tests live in `tests/unit/`, with the same folders as `src/app/`. Builders and fakes live in `tests/support/`.
- Every component has its own folder, with its template and styles in their own files. A page is a component too, named `<feature>-page`.

## Consequences

- A feature can be read, changed or removed in one place.
- A test is one tree away from its source, but always at the same path.
- Small components have more files.
- Nothing stops two modules from using each other. `today` and `year` read from most of them, because that is their job.
