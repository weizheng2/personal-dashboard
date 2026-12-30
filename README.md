# My dashboard

A personal, local-first dashboard for your days, habits, tasks and goals, built with Angular. There is no backend, account or tracking: everything stays in your browser.

## Pages

- **Today:** what is next, three priorities, the run sheet, water, sleep, exercise, habits and the next step of each goal.
- **Habits:** daily or weekly targets, streaks and 12 weeks of boxes you can correct.
- **Week:** a review of eight parts of life, and a timetable where you choose an empty time to add an event.
- **Tasks:** a board with projects and dates.
- **Goals:** a picture that fills with colour as you finish steps.
- **Year:** a box for every day, stronger the more you did.
- **Notes:** plain text, saved as you type.

Type plain words to add things: `Dentist Friday 5pm`, `Swim every Tue and Fri 6:30am` or `Send the draft Monday #Site !`.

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

The pages and the look follow Man of Many's [2027 dashboard](https://github.com/manofmanyweb/2027-dashboard) (MIT). The code and drawings here are original, and this project isn't connected to them.
