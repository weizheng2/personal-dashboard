# Personal dashboard

[![Checks](https://github.com/weizheng2/personal-dashboard/actions/workflows/checks.yml/badge.svg)](https://github.com/weizheng2/personal-dashboard/actions/workflows/checks.yml)

A dashboard and tracker for your days, habits, tasks and goals, built with Angular. It is local-first: there is no backend, account or analytics, and everything stays in your browser.

![The Today page in dark mode, with priorities, events, water, sleep, movement, habits and goals](docs/images/today.webp)

## Pages

- **Today:** what is next, three priorities, the run sheet, water, sleep, exercise, habits and the next step of each goal.
- **Habits:** daily or weekly targets, streaks and 12 weeks of boxes you can correct.
- **Week:** a review of eight parts of life, and a timetable where you choose an empty time to add an event.
- **Tasks:** a board with projects and dates.
- **Goals:** a picture that fills with colour as you finish steps.
- **Year:** a box for every day, stronger the more you did.
- **Notes:** plain text, saved as you type.

| Week | Habits | Goals |
| --- | --- | --- |
| ![The Week page, with a review and a timetable](docs/images/week.webp) | ![The Habits page, with a row of boxes for each habit](docs/images/habits.webp) | ![The Goals page, with pictures that fill with colour](docs/images/goals.webp) |

The pictures show the sample data.

Type plain words to add things: `Dentist Friday 5pm`, `Swim every Tue and Fri 6:30am` or `Send the draft Monday #Site !`.

## Run it

```bash
git clone https://github.com/weizheng2/personal-dashboard.git
cd personal-dashboard
npm install
npm start        # http://localhost:4200
npm run fix      # fix lint problems and format
npm run check    # lint, tests and production build
```

## Your data

The app starts with generic sample data. Replace it in **Settings** by importing a backup file, or edit it in the app.

Exports are named `dashboard-YYYY-MM-DD-backup.json`. Git ignores every `*-backup.json`, so your own habits and goals never end up in the repository.

## How it is built

See [CLAUDE.md](CLAUDE.md) for the layers and conventions, and [docs/adr](docs/adr) for the decisions behind them.

## Licence and credits

The code is [MIT](LICENSE).

- The pages and the look follow Man of Many's [2027 dashboard](https://github.com/manofmanyweb/2027-dashboard) (MIT). The code and drawings here are original, and this project isn't connected to them.
- The fonts are [Hanken Grotesk](https://fontsource.org/fonts/hanken-grotesk) and [Bebas Neue](https://fontsource.org/fonts/bebas-neue), both under the SIL Open Font License 1.1.
