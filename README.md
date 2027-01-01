# Personal dashboard

A dashboard and tracker for your days, habits and goals, built with Angular. It is local-first: there is no backend, account or analytics, and everything stays in your browser.

![The Today page in dark mode, with a painting and a quote above the habits, the year, a graph and goals](docs/images/today.webp)

## Pages

- **Today:** a painting and a quote for the day, the habits in focus, the rest in small cards, the year so far, a graph of the last 14 days, a score and recap of each day, and the next step of each goal.
- **Progress:** every habit against every day of a week, month or year, how much you kept compared with the one before, time by category, and a score for each day. Any past day can be corrected. Habits are added, edited and put in order here: a tick, a minimum or a limit, every day or some days a week. A weekly review of eight parts of life is averaged by month and year.
- **Goals:** a picture that fills with colour as you finish steps, as your habits add up, or when you do it once.

Settings has ten colours, each a family of four hues with its own painting, in light and dark mode.

| Progress                                                                                                | Goals                                                                          |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ![The Progress page, with a weekly review and a row of boxes for each habit](docs/images/progress.webp) | ![The Goals page, with pictures that fill with colour](docs/images/goals.webp) |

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
- The paintings are [CC0 images from the Cleveland Museum of Art](https://www.clevelandart.org/open-access), cropped. Settings names the one for each colour.
- The quotes come from public domain editions on [Project Gutenberg](https://www.gutenberg.org).
