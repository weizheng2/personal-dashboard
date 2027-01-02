# Design ideas to borrow

Ideas from other design systems, sites and repositories. Nothing here is decided: it is a list to choose from.

Every idea was checked again on 2027-01-02, at `c52fe0c`, against the code and the running app at the size of a phone. What is done or no longer fits is under "Done or no longer fits", with the reason.

## Mistakes to fix

Seen in the running app, so these are more than ideas. Fixed on 2027-01-02: the scroll of a new page, a question before a half written form is lost, the period of Progress in the address, and small targets on a phone.

| Part                    | Now                                                                                                                                                                                            | What could change                                                     | From             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------- |
| The period of Stats     | Reloading goes back to the current 3 months. Progress has its week, month or year in the address now                                                                                           | The same address                                                      | Vercel           |
| A form on the same page | Opening another goal or habit to edit closes the first one, and what was written there is lost. Leaving the page asks now                                                                      | Ask there too                                                         | This app         |
| The category of a habit | Its text is 14px, and an iPhone may zoom in on a field below 16px. It is also only 32px high                                                                                                   | 16px on a phone, and taller                                           | This app         |
| Text on a hue           | 5 hues are between 4.31 and 4.37 to 1, just under the 4.5 that text needs: the first and fourth of Forest and the fourth of Aurora in light, the third of Gold in light and the fourth in dark | Make them a little darker or lighter, and add a test for every family | Atlassian        |
| Disabled choices        | In Settings, the theme and colour choices look the same when saved data can't be read and they are turned off. Rare                                                                            | Make them look disabled                                               | Hallmark checker |

## To consider

| Idea                                                                             | What it could change here                                                                                                                                                  | From                                 |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| A finished habit looks finished                                                  | A tick already fills its button. A habit with an amount only changes the box of today, and no card changes                                                                 | Streaks, HabitKit, Sunsama           |
| A small moment when everything is done                                           | Nothing happens now. In Streaks the page turns gold                                                                                                                        | Streaks                              |
| Soft buttons without a border                                                    | A phone shows many outlined buttons under each other. Lines for what can be typed in, soft fills for what is pressed. Keep − where it is, so that the buttons stay aligned | Streaks, HabitKit, Oura, Sunsama     |
| The last twelve months instead of the calendar year                              | The grid on Today is nearly empty in January. So are the 3 months of Stats, which follow the calendar on purpose (ADR-015)                                                 | HabitKit                             |
| A mark on the bar for where a goal should be today                               | Only for goals with a date. The pace was just taken off the goals made of habits, so this may be too much again                                                            | Strides                              |
| `viewport-fit=cover` with the safe area                                          | The bottom bar asks for the safe area, but the page doesn't turn it on; check on the phone                                                                                 | Hallmark                             |
| `theme-color` in the colour of the page                                          | The bar of the browser on a phone has its default colour                                                                                                                   | Vercel                               |
| `touch-action: manipulation` on buttons                                          | Two quick taps on +5 may zoom in on an iPhone; not tried on a real one                                                                                                     | Vercel                               |
| The headline font loads early                                                    | It starts after the first text is shown, at about 320ms against 220ms on the development server. Measure a production build first                                          | Vercel                               |
| A "Skip to content" link                                                         | There is no way to jump over the menu with the keys. It is short, so this is small                                                                                         | Vercel                               |
| Squint test: blur your eyes, and the most important thing should still stand out | Not a change, but a check for every page                                                                                                                                   | Astryx                               |
| The same day a year ago                                                          | Its score and note under How was today. Needs a year of data first                                                                                                         | Not found again on the page of Exist |

## The design system itself

| Part                   | Now                                                                                                                       | What could change                                                                                                                         | From                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Text sizes             | 14 fixed sizes, and only 3 have a name. 12px is typed by hand in 14 places and 11px in 2. 34 and 35px are nearly the same | About 8 named sizes, such as `--text-tiny` for 12px and two or three for figures. Nothing below 12px                                      | Carbon, Atlassian         |
| Control heights        | 44px has a name. 36, 32 and 40px are typed by hand in many places                                                         | One named small size for a mouse                                                                                                          | Primer                    |
| Corners                | 2 named. 4, 6 and 8px are typed by hand, and sometimes 16px too                                                           | Four names: box, small, control and card                                                                                                  | Primer                    |
| One grey for four jobs | `--soft` is the hover, the chosen item, the empty bar and the back of a tag                                               | A hover, a chosen and an empty colour of their own, so that hovering and being chosen look different                                      | Radix                     |
| States                 | No rule for how a card looks when it is empty, started, done or missed                                                    | Write it down, together with the finished habit above                                                                                     | Atlassian, Radix          |
| Motion                 | 150, 350 and 400ms, typed by hand. Tabs and icons change at once                                                          | Three named speeds, such as 120, 220 and 420ms                                                                                            | Hallmark, Carbon          |
| Screen sizes           | 40, 48, 60 and 72rem, and 24 and 30rem for a few details. The sizes inside a habit card are a different thing and fine    | Two or three main ones, such as 40 and 60rem                                                                                              | Hallmark                  |
| Where it is written    | Rules in `CLAUDE.md` and values in `styles.css`                                                                           | A `DESIGN.md` with what each value is for, or a page for development only that shows every part. Only worth it if the look keeps changing | awesome-design-md, Primer |

Measured on the screen on 2027-01-02, at 1280px wide. Only a rough comparison: Beaver is a small demo, Super Productivity was empty, and the last three are marketing pages.

|                | This app, for each page | Beaver | Super Productivity | Habitify | everyday | Exist |
| -------------- | ----------------------- | ------ | ------------------ | -------- | -------- | ----- |
| Text sizes     | 5–8                     | 5      | 8                  | 8        | 9        | 13    |
| Spacing values | 5–7                     | 3      | 10                 | 20       | 12       | 9     |
| Font weights   | 3–4                     | 2      | 3                  | 5        | 5        | 5     |
| Shadows        | 1                       | 1      | 1                  | 1        | 2        | 2     |

Once the sizes have names, a lint rule could refuse the ones typed by hand.

Good as it is: two fonts, four weights, hardly any shadows, one short list of spaces, one way to name hues for light and dark, every page has its own title, dragging also works with the keys, and less motion is respected.

## Habit apps: behaviour, psychology and data

| Idea                                      | Why                                                                                                                                                                                                                                            | What it could change here                                                                                                                                                      | From                          |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| The strength of a habit beside its streak | After one missed day the streak of a daily habit disappears from Today, and only Progress shows the best one. Strength falls a little: with Loop's formula, from 90 to 85%                                                                     | A percentage worked out from the entries, so nothing new is stored. Loop: `score = old × m + done × (1 − m)`, with `m = 0.5^(√frequency / 13)`; 80% after a month of every day | Loop, its source code         |
| A day off                                 | Illness or a holiday isn't a failure. Loop leaves the score and the streak as they were. Mostly for daily habits, as weekly ones already have free days                                                                                        | A third state of a day besides done and nothing logged. Changes the stored data and what Stats count                                                                           | Loop, everyday                |
| A small minimum and a full target         | Duolingo let one lesson keep the streak, apart from the daily goal: 3.3% more people still there after 14 days, but fewer reached their daily goal. The boxes already show a lighter hue below the target, but it doesn't count for the streak | 5 minutes keeps the streak and 30 is the target. Changes the stored data. For a tick it means nothing                                                                          | Duolingo                      |
| When and where                            | A plan such as "after coffee, at my desk" helps people do what they intend: an effect of 0.65 over 94 studies, smaller in some later ones                                                                                                      | One optional line on a habit                                                                                                                                                   | Gollwitzer and Sheeran, Lally |

### Data, for when it goes online

| Part             | Now                                                                                                      | What others do                                                                                        | What fits here                                                                                          |
| ---------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Where it is kept | One JSON text in `localStorage`, written whole at each change                                            | Super Productivity, Actual and Linear use IndexedDB                                                   | Fine for now; the storage port makes it easy to change                                                  |
| Two devices      | Nothing is shared between them. Sending the whole text would let the last one to save replace everything | Actual merges each field, and the latest change wins. Linear lets the server put the changes in order | One record for each habit and day, and the latest change wins. Nobody else edits it, so not a full CRDT |
| Deleting         | The item is gone                                                                                         | Actual keeps a mark that it was deleted, so another device doesn't bring it back                      | The same mark, once there is sync                                                                       |
| Losing the data  | A backup by hand                                                                                         | Safari may remove the data of a site that isn't used for some time                                    | Ask for `navigator.storage.persist()`, which Safari may refuse, and show when the last backup was made  |

Good as it is: no account and no network, works at once, zero and nothing logged are kept apart in the data, weekly habits count weeks, past days can be corrected, the score of a day is a feeling and not a count, and the whys stay beside the goal.

## Suggested order

Claude's suggestion, not chosen yet.

1. Fix the mistakes that are left.
2. Name the text sizes, corners and speeds, with almost no visible change.
3. Design how a finished habit looks.
4. The strength of a habit beside its streak, which needs no change to the stored data.
5. Days off, and then a small minimum for each habit, which fits the purpose best and changes the most.
6. Before the phone: ask the browser to keep the data, and show when the last backup was made.

## Done or no longer fits

| Idea                                                      | Why it is off the list                                                                                                                                       | From                      |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- |
| What you log comes first on a phone                       | Done: the tasks, then the habits, then the goal                                                                                                              | Streaks, HabitKit, Things |
| Twice as much space above a heading as below it           | Done: 16px above and 8px below on Today                                                                                                                      | Hallmark                  |
| Small gaps join, big gaps separate                        | Done: 4–12px inside a group and 16–24px between them                                                                                                         | Astryx                    |
| What helps and what doesn't, as one sorted list           | Done: The strongest connections, which come first on a phone                                                                                                 | Bearable, Gyroscope       |
| Say what belongs in an empty part                         | Done for tasks, habits, goals and Stats, each with what to do next                                                                                           | Hallmark                  |
| Zero and not logged look different                        | Done: zero under a limit is coloured, nothing logged is grey, and a graph leaves a gap. For a tick they are the same on purpose (ADR-014)                    | Taste Skill               |
| One thing that stands out in a graph                      | Done: nearly every graph has one line                                                                                                                        | Hallmark                  |
| The finding above the graph                               | Mostly done: each graph has its figure and the change above it. Only one graph has two lines and a legend                                                    | Taste Skill               |
| Each page with awkward data                               | Tried on Today at the size of a phone: long names, twelve habits, nothing at all and 320px wide. Nothing overflowed. The other pages were only tried in part | Taste Skill, Vercel       |
| A space that doesn't break between number and unit        | Didn't break at 320px or with a long unit                                                                                                                    | Vercel                    |
| The last few days in one table                            | Already there: Progress shows the week of every habit, and a day can be corrected by tapping it.                                                             | Beaver Habits, everyday   |
| Kind words after a miss                                   | Nothing unkind is shown: the streak just disappears. The strength of a habit covers the rest                                                                 | Silverman and Barasch     |
| A missed day doesn't wipe everything out                  | The same as the strength of a habit                                                                                                                          | HabitKit                  |
| Lists are rows, and cards are for things that stand alone | No longer fits: each habit is now a card with its own hue, place and size                                                                                    | Astryx                    |
| The week of its habits inside each goal                   | No longer fits: the habits were taken out of the goals to keep them calm                                                                                     | Griply                    |
| Undo for a deleted task                                   | Tried and taken out: a task is short, and deleting it should just delete it                                                                                  | Vercel                    |
| The day score as ten buttons                              | No longer fits: a score can be 7.5, and ten buttons would lose that                                                                                          | Bearable, Exist           |
| Add 20 and 32px to the spaces                             | Not needed: only the padding of a card is 20px, and only on a phone                                                                                          | Primer, Atlassian         |

## Later steps

Not about design, but worth keeping for when the app is about to go online.

| Step                                                                                    | Why                                                                                                                                                                                                                          | When                                  |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| A few tests in a real browser with [Playwright Test](https://playwright.dev/docs/intro) | The tests now run in jsdom, which has no layout or scrolling, so they can't notice that a page doesn't open at the top. Enough to start: log a habit, add a goal, import a backup, and open each page at the size of a phone | Just before Cloudflare                |
| [playwright-cli](https://github.com/microsoft/playwright-cli)                           | Lets a coding agent control a browser with short commands, and shows it live. Not needed while scripts with Chrome do the same                                                                                               | Only if those scripts become a burden |

## Looked at and left out

| Idea                                                  | Why not                                                                                                                                                | From                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| Installing the components                             | They need React 19 and StyleX                                                                                                                          | Astryx              |
| 14px text and controls 28–36px high                   | 16px and 44px are better for reading and tapping on a phone                                                                                            | Astryx              |
| Installing the skill to restyle the app               | It is made for marketing pages, and its themes would replace the look of this app                                                                      | Hallmark            |
| No soft light behind the cards, and hardly any accent | The paintings and hues are a choice here, not a default                                                                                                | Hallmark            |
| Controls 32–40px high                                 | 44px is better for tapping                                                                                                                             | Hallmark            |
| Pets, coins, levels and challenges                    | They reward opening the app more than the habit                                                                                                        | Finch, Productive   |
| Points and punishments                                | In a study of 45 people using Habitica, all had some effect that worked against them, such as being punished on a productive day                       | Habitica            |
| Money for a missed goal                               | Accountability by fear, and it needs a payment service                                                                                                 | Beeminder           |
| A time for each thing in the day                      | This app is about the minimum of a day, not its hours                                                                                                  | Structured, Sunsama |
| One score for the whole of life                       | It hides which part changed                                                                                                                            | Gyroscope, Oura     |
| Installing Taste Skill                                | Made mostly for marketing sites: no capitals, no glow and no violet, which are choices here. It also adds a script that runs each time the agent stops | Taste Skill         |
| Copying the design file of a brand                    | They describe the marketing site of each company, written by others, and this app has its own look                                                     | awesome-design-md   |
| Title Case, and & for "and"                           | Vercel's own style; plain sentences read calmer                                                                                                        | Vercel              |

## Sources

- [Astryx](https://astryx.atmeta.com/), Meta's open source design system, in beta. Read on 2027-01-01: the main guides, not the pages of each component.
- [Hallmark](https://github.com/nutlope/hallmark), a design skill for coding agents by Together AI, MIT. Read on 2027-01-01: the rules and the guides for app screens, phones, charts and small interactions. Its checker, run on a copy of `src/`, gave 376 findings, nearly all false alarms: 225 are the colours of the palettes, which it only accepts in `:root`, and 114 come from reading each style file on its own.
- Apps with similar goals, looked at on 2027-01-01 through the pictures in the App Store and their own sites, without using them: Streaks, HabitKit, Habitify, Atoms, (Not Boring) Habits, Strides, Griply, Way of Life, Productive, Daylio, How We Feel, Finch, Bearable, stoic, Gyroscope, Oura, Things, Sunsama, Structured, everyday, Exist and Beeminder.
- [What researchers say about streaks](https://www.nationalgeographic.com/health/article/streaks-motivation-habit-formation), National Geographic, and [a study of 859 streak designs](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs), Mobbin.
- Design systems, read on 2027-01-01: [Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale), [Primer](https://primer.style/foundations/primitives/size), [Carbon](https://carbondesignsystem.com/elements/motion/overview/) and [Atlassian](https://atlassian.design/foundations/color). Material 3 couldn't be read.
- Read on 2027-01-02: [Vercel's Web Interface Guidelines](https://vercel.com/design/guidelines), all of them; [awesome-design-md](https://github.com/voltagent/awesome-design-md), its introduction, the file of Oura and the rules of Linear, out of more than 130; [Taste Skill](https://github.com/leonxlnx/taste-skill) 2.6, its main file and the guides for tools, charts, writing and its system. Nothing was installed or run.
- Habit apps, on 2027-01-02. Tried without an account: the demo of [Beaver Habits](https://beaverhabits.com/demo), and the first screen of [Super Productivity](https://app.super-productivity.com). Only the public pages: everyday, Habitify, Exist, Habitica, Tweek and Beeminder. The demo of Actual didn't finish loading.
- Research and data: [Loop's score](https://github.com/iSoron/uhabits/blob/dev/uhabits-core/src/commonMain/kotlin/org/isoron/uhabits/core/models/Score.kt), [Duolingo's streak](https://blog.duolingo.com/improving-the-streak), [broken streaks](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions), [when and where](https://cancercontrol.cancer.gov/brp/research/constructs/implementation-intentions), [time to form a habit](https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/), [Habitica](https://games.jmir.org/2024/1/e43078/PDF), [Actual's sync](https://archive.jlongster.com/using-crdts-in-the-wild), [Linear's sync](https://github.com/wzhudev/reverse-linear-sync-engine), worked out by someone outside Linear, and [Safari's storage](https://webkit.org/blog/14403/updates-to-storage-policy/). The studies were read through summaries, not in full.
