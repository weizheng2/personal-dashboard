# Personal dashboard

A dashboard and tracker for your days, habits and goals, built with Angular. It is local-first: there is no backend, account or analytics, and everything stays in your browser.

![The Today page in dark mode, with priorities, events, water, sleep, movement, habits and goals](docs/images/today.webp)

## Pages

- **Today:** the habits in focus, the rest in small cards, the year so far, a score and recap of each day, events and the next step of each goal.
- **Week:** a review of eight parts of life, and a timetable where you drag to add, move or resize an event.
- **Progress, by month:** every habit against every day, how much you kept compared with the month before, time by category, and a score for each day. Any past day can be corrected.
- **Progress, by year:** a box for every day, stronger the more you did or the better it felt, and the best run of each habit.
- **Habits:** what you want to keep up, as a tick, a minimum or a limit, every day or some days a week, with categories and a reason why.
- **Goals:** a picture that fills with colour as you finish steps.

| Week | Habits | Goals |
| --- | --- | --- |
| ![The Week page, with a review and a timetable](docs/images/week.webp) | ![The Habits page, with a row of boxes for each habit](docs/images/habits.webp) | ![The Goals page, with pictures that fill with colour](docs/images/goals.webp) |

The pictures show the sample data.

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
