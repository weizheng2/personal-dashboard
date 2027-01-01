# 016: Habits have a place on Today

Status: accepted, 2027-01-01.

## Context

Today showed the habits one after the other in rows of the same height. A short habit had empty space in its card, and a row could not be arranged by hand.

## Decision

- Each habit can have a place on a grid of 12 columns and low rows: where it starts, how wide and how tall. It is stored with the habit, and is `null` until something is moved.
- A habit stays where it is dropped. What it overlaps moves down, and rows that are empty from side to side close up.
- Only wide screens use it. Narrow ones show the habits in the same reading order.

## Consequences

- The order in Progress is separate from the places on Today.
- A habit that is added later gets the first free place.
