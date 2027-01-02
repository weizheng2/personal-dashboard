# 024: Start again at version 22

Status: accepted, 2027-01-02. Limits [ADR-006](006-upgrading-stored-data.md), and replaces its start at version 9 in [ADR-010](010-trackers.md).

## Context

Versions 9 to 21 followed each other within three days of development. Their upgrade steps and tests were the largest part of the parser, for data that the only user no longer has.

## Decision

`parseDashboard` only reads version 22. From here on ADR-006 goes on as before: a change of shape raises the version and adds an upgrade step.

## Consequences

- A backup or a browser with older data is refused with a message, and nothing is changed.
- The next change of shape brings back a function that upgrades, with one step.
