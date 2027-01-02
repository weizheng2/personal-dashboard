# CLAUDE.md

Personal, local-first dashboard: Angular (standalone, signals, zoneless), strict TypeScript, no backend. Keep it simple; this is a one-person app.

## Commands

- `npm start`: dev server on http://localhost:4200
- `npm run check`: lint (with `scripts/check-styles.mjs`), tests and production build. Run it before every commit; on GitHub it only runs when started by hand.
- `npm test -- --include='../tests/unit/modules/trackers/**/*.spec.ts'`: part of the suite
- `npm run fix`: fixes what lint can, then formats with Prettier (`npm run format` only formats)

## Structure

One folder for each feature, with its layers inside ([ADR-007](docs/adr/007-feature-modules.md)).

```
src/app/
  modules/<feature>/     dashboard goals progress settings stats today todos trackers year
    domain/              pure TypeScript: no Angular, RxJS or browser APIs
    application/         signal services (use cases), and the ports they need in ports/
    infrastructure/      adapters that implement the ports
    ui/<component>/      one folder for each component; the page is <feature>-page
  shared/                the same layers, for what belongs to no feature
  app.config.ts          the only place that binds a port to an adapter
tests/
  unit/                  the same folders as src/app/
  support/               builders, fakes and shared test suites
```

- Dependencies point inward: `ui` and `infrastructure` use `application`, which uses `domain`. `ui` never uses `infrastructure`. ESLint enforces it.
- A module has only the layers it needs. `modules/dashboard/` holds what is stored and how. `shared/` imports no module.
- Import within a module by relative path, and everything else with `@modules/*`, `@shared/*` or `@tests/*`.

## Conventions

- Files: `kebab-case.scope.ts`, such as `trackers.service.ts`. Tests are `*.spec.ts` under `tests/unit/`, at the same path as their source.
- Every component has a `.ts` and an `.html` file, and a `.css` file only when it needs one. No inline templates or styles.
- `inject()`, `input()`, `output()`, `signal()`, `computed()`; no decorators for inputs or outputs, no constructor injection. OnPush is Angular's default here, so don't declare it.
- Templates show signals and plain properties. Work out text and ids in a `computed()`, not in a function called from the template; event handlers are fine.
- `@if`, `@for` and `@switch` in templates. No `any`.
- Domain data is `readonly`: functions return a new object. A change of shape raises the version and adds an upgrade step ([ADR-006](docs/adr/006-upgrading-stored-data.md)).
- Days are `LocalDate` strings, never `Date` ([ADR-004](docs/adr/004-local-dates-and-streaks.md)). Ask the `Clock` port for today.
- Colours, spacing and type sizes come from the CSS variables in `src/styles.css`. No UI kit.
- Look: calm cards on a ground with soft light in the chosen hues. A painting only behind the header of Today, always shaded so white text can be read on it, and `card wash` for a little of a habit's own hue. Gradients only there, under the line of a graph and on progress bars. Tall Bebas Neue headlines and figures, Hanken Grotesk for the rest. A family of four hues, chosen in Settings: use `--accent` with `--on-accent`, `data-tone` to tell things apart where each has its own card or graph (not in a list of habits), `--heat-1` to `--heat-4` for little to much, and never a fixed hue, except for the parts of life, which share one graph. At most one `card filled` on a page. Only the main action of a page is `button primary`.
- Text sizes, corners, speeds and the heights of controls are the `--text-*`, `--radius-*`, `--speed-*` and `--control-*` variables; `npm run lint` refuses others, and hues that text can't be read on.
- Shapes: 1rem corners for cards, 0.625rem for controls, full pills for small tags only. Sizes sit on a 4px grid. Animate colour, opacity and transform, never width or height. Hover styles go in `@media (hover: hover)`, so they don't stay on after a tap. Captions of one sentence end without a full stop.
- Text never takes the accent or a tone as its colour, because it isn't dark enough to read on every surface. Only a change for better or worse has one, with `tag good` or `tag bad`, and the days missed of a habit.
- Move focus when a control is replaced or removed (`injectFocus`).
- Comment only a non-obvious why.
- The app makes no network calls: no external fonts, scripts or analytics.

## Tests

- Test through the use case: real services and domain, with only the ports replaced (`InMemoryStorageService`, `FixedClock`). Don't mock domain code.
- Dates and streaks also have direct tests.
- Every `StorageService` adapter must pass `describeStorageContract`.
- Build data with the builders in `tests/support/`. Name tests "should ...".

## Commits

- No `Co-Authored-By` line for Claude, and no "Generated with Claude Code" or other mention of it, in commits or pull requests.
- Plain messages that start with a verb, such as "Add npm run fix for lint and formatting". No `feat:`, `docs:`, `fix:` or other prefixes.

## Personal data

Never commit personal habits, goals or backups. The repository holds generic sample data only; personal data lives in a git-ignored `*-backup.json`. Don't mention it in code, tests, docs or commit messages.

## ADRs

Add a short one in `docs/adr/` (context, decision, consequences) when a choice is hard to reverse or would surprise a reader. Don't edit an accepted ADR to change its decision; write a new one that replaces it.
