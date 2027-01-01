# 014: What Stats count

Status: accepted, 2027-01-01

## Context

Stats compare habits, scores and ratings. Two choices change every figure: what a day without an entry means, and when there is enough to say that two things are connected.

## Decision

- Stats end yesterday, because today isn't over. They cover 4 or 13 whole weeks, so that every weekday is there as often, or a calendar year. A year that isn't over is compared with the same days of the year before.
- A day without an entry is zero for a tick and for a habit of some days a week. For an amount of every day, such as sleep, it is unknown and left out.
- A connection is Pearson's correlation, from -1 to 1. It needs 20 days with both, and only gets a colour when chance alone would rarely give one as strong (about the 5% level).
- Everything is worked out from what is already saved, and nothing is stored.

## Consequences

- With many habits, about one in twenty coloured connections is still chance. The page says that moving together doesn't show a cause.
- A daily amount that is only logged on good days looks better than it was.
