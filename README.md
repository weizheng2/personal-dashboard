# My dashboard

A personal, local-first dashboard for habits and goals, built with Angular. There is no backend, account or tracking: everything stays in your browser.

## Run it

```bash
npm install
npm start        # http://localhost:4200
npm run check    # lint, tests and production build
```

## Your data

The app starts with generic sample data. Replace it in **Settings** by importing a backup file, or edit it in the app.

Exports are named `dashboard-YYYY-MM-DD-backup.json`. Git ignores every `*-backup.json`, so your own habits and goals never end up in the repository.

## How it is built

See [CLAUDE.md](CLAUDE.md) for the layers and conventions, and [docs/adr](docs/adr) for the decisions behind them.
