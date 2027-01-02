# Design ideas to borrow

Ideas from other design systems, sites and repositories. Nothing here is decided: it is a list to choose from. What is done, fixed or left out is taken off; git still has it.

## To consider

| Idea                                                                             | What it could change here                                                                                                                                                                         | From                                 |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Soft buttons without a border                                                    | A phone shows many outlined buttons under each other. Lines for what can be typed in, soft fills for what is pressed. Keep − where it is, so that the buttons stay aligned                        | Streaks, HabitKit, Oura, Sunsama     |
| The last twelve months instead of the calendar year                              | The grid on Today is nearly empty in January. So are the 3 months of Stats, which follow the calendar on purpose (ADR-015)                                                                        | HabitKit                             |
| A mark on the bar for where a goal should be today                               | Only for goals with a date. The pace was just taken off the goals made of habits, so this may be too much again                                                                                   | Strides                              |
| `viewport-fit=cover` with the safe area                                          | The bottom bar, the painting of Today and the titles ask for the safe area, but the page doesn't turn it on. It matters more now that the painting reaches the top of a phone; check on the phone | Hallmark                             |
| `theme-color` in the colour of the page                                          | The bar of the browser on a phone has its default colour                                                                                                                                          | Vercel                               |
| `touch-action: manipulation` on buttons                                          | Two quick taps on +5 may zoom in on an iPhone; not tried on a real one                                                                                                                            | Vercel                               |
| The headline font loads early                                                    | It starts after the first text is shown, at about 320ms against 220ms on the development server. Measure a production build first                                                                 | Vercel                               |
| A "Skip to content" link                                                         | There is no way to jump over the menu with the keys. It is short, so this is small                                                                                                                | Vercel                               |
| Squint test: blur your eyes, and the most important thing should still stand out | Not a change, but a check for every page                                                                                                                                                          | Astryx                               |
| The same day a year ago                                                          | Its score and note under How was today. Needs a year of data first                                                                                                                                | Not found again on the page of Exist |

## The design system itself

| Part                   | Now                                                                                                                    | What could change                                                                                                                         | From                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Control heights        | 44px has a name. 36, 32 and 40px are typed by hand in many places                                                      | One named small size for a mouse                                                                                                          | Primer                    |
| One grey for four jobs | `--soft` is the hover, the chosen item, the empty bar and the back of a tag                                            | A hover, a chosen and an empty colour of their own, so that hovering and being chosen look different                                      | Radix                     |
| States                 | Done and about to miss a second day have a look of their own on Today. Empty and started have no rule                  | Write those down too                                                                                                                      | Atlassian, Radix          |
| Screen sizes           | 40, 48, 60 and 72rem, and 24 and 30rem for a few details. The sizes inside a habit card are a different thing and fine | Two or three main ones, such as 40 and 60rem                                                                                              | Hallmark                  |
| Where it is written    | Rules in `CLAUDE.md` and values in `styles.css`                                                                        | A `DESIGN.md` with what each value is for, or a page for development only that shows every part. Only worth it if the look keeps changing | awesome-design-md, Primer |

## Habit apps: behaviour, psychology and data

| Idea           | Why                                                                                                                                                     | What it could change here                                                                            | From                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------- |
| A day off      | Illness or a holiday isn't a failure. Loop leaves the score and the streak as they were. Mostly for daily habits, as weekly ones already have free days | A third state of a day besides done and nothing logged. Changes the stored data and what Stats count | Loop, everyday                |
| When and where | A plan such as "after coffee, at my desk" helps people do what they intend: an effect of 0.65 over 94 studies, smaller in some later ones               | One optional line on a habit                                                                         | Gollwitzer and Sheeran, Lally |

### Data, for when it goes online

| Part             | Now                                                                                                      | What others do                                                                                        | What fits here                                                                                          |
| ---------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Where it is kept | One JSON text in `localStorage`, written whole at each change                                            | Super Productivity, Actual and Linear use IndexedDB                                                   | Fine for now; the storage port makes it easy to change                                                  |
| Two devices      | Nothing is shared between them. Sending the whole text would let the last one to save replace everything | Actual merges each field, and the latest change wins. Linear lets the server put the changes in order | One record for each habit and day, and the latest change wins. Nobody else edits it, so not a full CRDT |
| Deleting         | The item is gone                                                                                         | Actual keeps a mark that it was deleted, so another device doesn't bring it back                      | The same mark, once there is sync                                                                       |
| Losing the data  | The app asks the browser to keep the data, and Settings shows the last backup                            | Safari may remove the data of a site that isn't used for some time                                    | Perhaps a reminder when the last backup is long ago                                                     |

## Suggested order

Claude's suggestion, not chosen yet.

1. On the phone itself: the safe area, `theme-color` and quick taps on +5.
2. Days off, for illness or a holiday.

## Later steps

Not about design, but worth keeping.

| Step                                                                                    | Why                                                                                                                                                                                                                          | When                  |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| A few tests in a real browser with [Playwright Test](https://playwright.dev/docs/intro) | The tests now run in jsdom, which has no layout or scrolling, so they can't notice that a page doesn't open at the top. Enough to start: log a habit, add a goal, import a backup, and open each page at the size of a phone | Now that it is hosted |

## Sources

Read between 2027-01-01 and 2027-01-02. The studies were read through summaries, not in full.

- Design systems and guides: [Astryx](https://astryx.atmeta.com/), [Hallmark](https://github.com/nutlope/hallmark), [Vercel's Web Interface Guidelines](https://vercel.com/design/guidelines), [Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale), [Primer](https://primer.style/foundations/primitives/size), [Atlassian](https://atlassian.design/foundations/color) and [awesome-design-md](https://github.com/voltagent/awesome-design-md).
- Apps, through their own sites and pictures in the App Store: [HabitKit](https://apps.apple.com/us/app/id6443918070), [Streaks](https://apps.apple.com/us/app/id963034692), Strides, Oura, Sunsama, everyday and Exist.
- Behaviour: [Loop's score](https://github.com/iSoron/uhabits/blob/dev/uhabits-core/src/commonMain/kotlin/org/isoron/uhabits/core/models/Score.kt), [when and where](https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions) and [time to form a habit](https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/).
- Data: [Actual's sync](https://archive.jlongster.com/using-crdts-in-the-wild), [Linear's sync](https://github.com/wzhudev/reverse-linear-sync-engine), worked out by someone outside Linear, and [Safari's storage](https://webkit.org/blog/14403/updates-to-storage-policy/).
