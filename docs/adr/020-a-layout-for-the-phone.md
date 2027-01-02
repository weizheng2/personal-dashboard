# 020: A layout for the phone

Status: accepted, 2027-01-02. Changes one decision of [ADR-016](016-habits-have-a-place.md).

## Context

A narrow screen showed the habits in the reading order of the wide one, and only the large ones on a row of their own. What is handy on a phone is not what looks good on a desk, and it could not be changed there.

## Decision

- Each habit also has a place for a narrow screen, on the same grid but simpler: half a row or all of it, and no gaps above it. It is stored with the habit, and is `null` until something is changed on a narrow screen.
- A habit is as tall as its content needs, or taller when that was chosen. What it needs is measured, because it depends on the width of the screen, and is not stored.
- Holding a habit moves it, so that a swipe still scrolls. Its size changes while editing the layout.
- The two layouts don't touch each other, and "Reset layout" only resets the one on screen.

## Consequences

- Until something is changed on a phone, it follows the wide screen as before.
- A habit that is added later gets the first free place.
