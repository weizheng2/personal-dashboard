# CLAUDE.md

Personal, local-first dashboard: Angular (standalone, signals, zoneless), strict TypeScript, no backend. Keep it simple; this is a one-person app.

## Commands

- `npm start`: dev server on http://localhost:4200
- `npm run check`: lint, tests and production build. Run it before every commit.
- `npm test -- --include='src/app/domain/**/*.spec.ts'`: part of the suite
- `npm run format`: Prettier

## Layers

Dependencies point inward only, and ESLint enforces it ([ADR-002](docs/adr/002-light-hexagonal-layers.md)).

- `src/app/domain/`: pure TypeScript. No Angular, RxJS or browser APIs.
- `src/app/application/`: signal services (use cases) and the ports they need, in `ports/`. May import `domain`.
- `src/app/infrastructure/`: adapters that implement the ports. May import `domain` and `application`.
- `src/app/ui/`: screens and shared components. May import `domain` and `application`, never `infrastructure`.
- `src/app/app.config.ts`: the only place that binds a port to an adapter.
- `src/testing/`: builders, fakes and shared test suites. Never imported by app code.

Inside a layer there is one folder for each feature, with the same name in every layer: `habits/`, `goals/`, `tasks/`, `calendar/`, `week/`, `year/`, `notes/`, `today/`, `quick-add/`. `dashboard/` holds everything stored, and `dates/` and `shared/` what several features use. Don't leave files loose in a layer. In `ui/`, a page sits at the top of its feature folder and each component has its own folder.

Import across layers with the aliases `@domain/*`, `@application/*`, `@infrastructure/*`, `@ui/*`, `@testing/*`.

## Conventions

- Files: `kebab-case.scope.ts`, such as `habits/habits.service.ts`. Tests sit beside the source as `*.spec.ts`.
- `inject()`, `input()`, `output()`, `signal()`, `computed()`; no decorators for inputs or outputs, no constructor injection. OnPush is Angular's default here, so don't declare it.
- `@if`, `@for` and `@switch` in templates. No `any`.
- Domain data is `readonly`: functions return a new object. A change of shape raises the version and adds an upgrade step ([ADR-006](docs/adr/006-upgrading-stored-data.md)).
- Days are `LocalDate` strings, never `Date` ([ADR-004](docs/adr/004-local-dates-and-streaks.md)). Ask the `Clock` port for today.
- Colours, spacing and type sizes come from the CSS variables in `src/styles.css`. No UI kit.
- Look: deep or white cards on a quiet ground, tall Bebas Neue headlines and figures, Hanken Grotesk for the rest. One accent in tones, chosen in Settings: use `--accent` with `--on-accent`, never a fixed hue. At most two `card filled` on a page.
- Text never takes the accent colour, because it isn't dark enough to read on every surface.
- Move focus when a control is replaced or removed (`injectFocus`).
- Comment only a non-obvious why.
- The app makes no network calls: no external fonts, scripts or analytics.

## Tests

- Test through the use case: real services and domain, with only the ports replaced (`InMemoryStorageService`, `FixedClock`). Don't mock domain code.
- Dates and streaks also have direct tests.
- Every `StorageService` adapter must pass `describeStorageContract`.
- Build data with the builders in `src/testing/`. Name tests "should ...".

## Personal data

Never commit personal habits, goals or backups. The repository holds generic sample data only; personal data lives in a git-ignored `*-backup.json`. Don't mention it in code, tests, docs or commit messages.

## ADRs

Add a short one in `docs/adr/` (context, decision, consequences) when a choice is hard to reverse or would surprise a reader. Don't edit an accepted ADR to change its decision; write a new one that replaces it.
