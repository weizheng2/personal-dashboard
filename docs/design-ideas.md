# Design ideas to borrow

Ideas from other design systems, sites and repositories. Nothing here is decided: it is a list to choose from.

## To consider

| Idea                                                                                                       | What it could change here                                                                                     | From                         |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Lists are rows, and cards are for things that stand alone                                                  | Fewer boxes around the smaller habits and the goals, above all on a phone                                     | Astryx                       |
| Small gaps join, big gaps separate                                                                         | 4–8px within a group and 16–24px between groups, with fewer lines and boxes                                   | Astryx                       |
| A few fixed screen sizes                                                                                   | Three or four instead of the five in use (24, 40, 48, 60 and 72rem)                                           | Astryx                       |
| Named speeds for motion                                                                                    | Variables such as `--fast` and `--slow` instead of 150, 400 and 600ms typed by hand                           | Astryx                       |
| Squint test: blur your eyes, and the most important thing should still stand out                           | A check for every page                                                                                        | Astryx                       |
| Two screen sizes in `rem`, and a third only where the content breaks                                       | 40 and 60rem as the main two, which goes with the Astryx idea above                                           | Hallmark                     |
| Three speeds: 120ms to press, 220ms for hover and menus, 420ms for panels; leaving is faster than arriving | Values for the named speeds above                                                                             | Hallmark                     |
| Four states for each part with data: loading, empty, error and full                                        | Mostly empty: say what belongs there and give the one action that fills it                                    | Hallmark                     |
| One thing that stands out in a graph, and the rest neutral                                                 | The graphs of Today and Progress                                                                              | Hallmark                     |
| Twice as much space above a heading as below it                                                            | Headings that clearly belong to what follows                                                                  | Hallmark                     |
| `viewport-fit=cover` with the safe area                                                                    | The bottom bar already asks for the safe area, but the page doesn't turn it on; check on the phone            | Hallmark                     |
| Disabled choices that look disabled                                                                        | In Settings, the theme and colour choices look the same when saved data can't be read and they are turned off | Hallmark checker             |
| A finished habit looks finished                                                                            | A tick and a calmer card once the target of the day is reached; now it looks like one that is still open      | Streaks, HabitKit, Sunsama   |
| A mark on the bar for where a goal should be today                                                         | On Today and Goals; the pace is only worked out in Stats now                                                  | Strides, Griply              |
| What you log comes first on a phone                                                                        | The habits above the goals on small screens                                                                   | Streaks, HabitKit, Things    |
| The day score as ten buttons                                                                               | One tap instead of typing a number                                                                            | Bearable, Exist              |
| The last twelve months instead of the calendar year                                                        | The grid on Today isn't empty in January                                                                      | HabitKit                     |
| A missed day doesn't wipe everything out                                                                   | The best streak or the total beside the current one, or one missed day allowed                                | Atoms, Habitify, HabitKit    |
| Quieter controls                                                                                           | Soft filled buttons without a border, and − only once something is logged                                     | Streaks, HabitKit            |
| The week of its habits inside each goal                                                                    | Shows what moves the goal, in the empty space of its card                                                     | Griply                       |
| What helps and what doesn't, as one sorted list                                                            | A simpler first view for Connections in Stats, from most to least                                             | Bearable, Gyroscope          |
| A small moment when everything is done                                                                     | The header changes when the last habit is done                                                                | Streaks, (Not Boring) Habits |
| The same day a year ago                                                                                    | Its score and note under How was today                                                                        | Exist                        |

## The design system itself

Measured in `src/`, and compared with the sites of 14 similar products and four public design systems. Nothing here is decided either.

| Part                   | Now                                                                                                                                                                           | What could change                                                                                    | From              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------- |
| Text sizes             | 13 sizes, and only 4 have a name. 11 and 12px are typed by hand in 17 places                                                                                                  | About 8 named sizes, such as `--text-tiny` for 12px and two or three for figures. Nothing below 12px | Carbon, Atlassian |
| Control heights        | 44px has a name, 36px is typed by hand in about 15 places, and 32px in a few                                                                                                  | A named small size for a mouse, and 44px wherever it is tapped                                       | Primer            |
| Spacing                | 4, 8, 12, 16, 24 and 40px. Cards use 20px, which isn't one of them                                                                                                            | Add 20 and 32px                                                                                      | Primer, Atlassian |
| Corners                | 2 named, and 4 more by hand: 3, 4, 6 and 8px                                                                                                                                  | Four names: box, small, control and card                                                             | Primer            |
| One grey for four jobs | `--soft` is the hover, the chosen item, the empty bar and the back of a tag                                                                                                   | A hover, a chosen and an empty colour of their own, so that hovering and being chosen look different | Radix             |
| Text on a hue          | 5 hues are just under the 4.5 to 1 that small text needs: the first and fourth of Forest and the fourth of Aurora in light, the third of Gold in light and the fourth in dark | Make them a little darker or lighter, and add a test for every family                                | Atlassian         |
| States                 | Hover, press and focus are there. Done has no rule for a whole card                                                                                                           | Write down what each part looks like when it is empty, started, done and missed                      | Atlassian, Radix  |
| Motion                 | Only `.button` fades. Tabs, tools and the copy icon change at once                                                                                                            | Three named speeds, used by everything that reacts                                                   | Carbon            |
| Borders                | Cards, fields and buttons all have a line                                                                                                                                     | Lines for what can be typed in, soft fills for what is pressed                                       | Oura, Sunsama     |
| Where it is written    | Rules in `CLAUDE.md` and values in `styles.css`                                                                                                                               | One page in the app, for development only, that shows every part in every state and family           | Primer            |

Good as it is: two fonts, four weights, hardly any shadows, one way to name hues for light and dark, and heat colours that go from light to dark in order in all nine families.

## Looked at and left out

| Idea                                                  | Why not                                                                           | From                |
| ----------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------- |
| Installing the components                             | They need React 19 and StyleX                                                     | Astryx              |
| 14px text and controls 28–36px high                   | 16px and 44px are better for reading and tapping on a phone                       | Astryx              |
| Installing the skill to restyle the app               | It is made for marketing pages, and its themes would replace the look of this app | Hallmark            |
| No soft light behind the cards, and hardly any accent | The paintings and hues are a choice here, not a default                           | Hallmark            |
| Controls 32–40px high                                 | 44px is better for tapping                                                        | Hallmark            |
| Pets, coins, levels and challenges                    | They reward opening the app more than the habit                                   | Finch, Productive   |
| Money for a missed goal                               | Accountability by fear, and it needs a payment service                            | Beeminder           |
| A time for each thing in the day                      | This app is about the minimum of a day, not its hours                             | Structured, Sunsama |
| One score for the whole of life                       | It hides which part changed                                                       | Gyroscope, Oura     |

## Sources

- [Astryx](https://astryx.atmeta.com/), Meta's open source design system, in beta. Read on 2027-01-01: the main guides, not the pages of each component.
- [Hallmark](https://github.com/nutlope/hallmark), a design skill for coding agents by Together AI, MIT. Read on 2027-01-01: the rules and the guides for app screens, phones, charts and small interactions. Its checker, run on a copy of `src/`, gave 376 findings, nearly all false alarms: 225 are the colours of the palettes, which it only accepts in `:root`, and 114 come from reading each style file on its own.
- Apps with similar goals, looked at on 2027-01-01 through the pictures in the App Store and their own sites, without using them: Streaks, HabitKit, Habitify, Atoms, (Not Boring) Habits, Strides, Griply, Way of Life, Productive, Daylio, How We Feel, Finch, Bearable, stoic, Gyroscope, Oura, Things, Sunsama, Structured, everyday, Exist and Beeminder.
- [What researchers say about streaks](https://www.nationalgeographic.com/health/article/streaks-motivation-habit-formation), National Geographic, and [a study of 859 streak designs](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs), Mobbin.
- Design systems, read on 2027-01-01: [Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale), [Primer](https://primer.style/foundations/primitives/size), [Carbon](https://carbondesignsystem.com/elements/motion/overview/) and [Atlassian](https://atlassian.design/foundations/color). Material 3 couldn't be read.
