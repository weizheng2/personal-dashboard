# Design ideas to borrow

Ideas from other design systems, sites and repositories. Nothing here is decided: it is a list to choose from.

## To consider

| Idea                                                                                                       | What it could change here                                                                                     | From             |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------- |
| Lists are rows, and cards are for things that stand alone                                                  | Fewer boxes around the smaller habits and the goals, above all on a phone                                     | Astryx           |
| Small gaps join, big gaps separate                                                                         | 4–8px within a group and 16–24px between groups, with fewer lines and boxes                                   | Astryx           |
| A few fixed screen sizes                                                                                   | Three or four instead of the five in use (24, 40, 48, 60 and 72rem)                                           | Astryx           |
| Named speeds for motion                                                                                    | Variables such as `--fast` and `--slow` instead of 150, 400 and 600ms typed by hand                           | Astryx           |
| Bottom sheet, a panel that slides up                                                                       | The event form of the calendar on a phone                                                                     | Astryx           |
| Squint test: blur your eyes, and the most important thing should still stand out                           | A check for every page                                                                                        | Astryx           |
| Two screen sizes in `rem`, and a third only where the content breaks                                       | 40 and 60rem as the main two, which goes with the Astryx idea above                                           | Hallmark         |
| Three speeds: 120ms to press, 220ms for hover and menus, 420ms for panels; leaving is faster than arriving | Values for the named speeds above                                                                             | Hallmark         |
| Four states for each part with data: loading, empty, error and full                                        | Mostly empty: say what belongs there and give the one action that fills it                                    | Hallmark         |
| One thing that stands out in a graph, and the rest neutral                                                 | The graphs of Today and Progress                                                                              | Hallmark         |
| Twice as much space above a heading as below it                                                            | Headings that clearly belong to what follows                                                                  | Hallmark         |
| `viewport-fit=cover` with the safe area                                                                    | The bottom bar already asks for the safe area, but the page doesn't turn it on; check on the phone            | Hallmark         |
| No card inside a card                                                                                      | On a phone, the event form is a card inside the card of the timetable; on a computer it floats, which is fine | Hallmark checker |
| Disabled choices that look disabled                                                                        | In Settings, the theme and colour choices look the same when saved data can't be read and they are turned off | Hallmark checker |

## Looked at and left out

| Idea                                                  | Why not                                                                           | From     |
| ----------------------------------------------------- | --------------------------------------------------------------------------------- | -------- |
| Installing the components                             | They need React 19 and StyleX                                                     | Astryx   |
| 14px text and controls 28–36px high                   | 16px and 44px are better for reading and tapping on a phone                       | Astryx   |
| Installing the skill to restyle the app               | It is made for marketing pages, and its themes would replace the look of this app | Hallmark |
| No soft light behind the cards, and hardly any accent | The paintings and hues are a choice here, not a default                           | Hallmark |
| Controls 32–40px high                                 | 44px is better for tapping                                                        | Hallmark |

## Sources

- [Astryx](https://astryx.atmeta.com/), Meta's open source design system, in beta. Read on 2027-01-01: the main guides, not the pages of each component.
- [Hallmark](https://github.com/nutlope/hallmark), a design skill for coding agents by Together AI, MIT. Read on 2027-01-01: the rules and the guides for app screens, phones, charts and small interactions. Its checker, run on a copy of `src/`, gave 376 findings, nearly all false alarms: 225 are the colours of the palettes, which it only accepts in `:root`, and 114 come from reading each style file on its own.
