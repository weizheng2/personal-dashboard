# 006: Upgrading stored data

Status: accepted, 2026-12-30

## Context

Version 2 of the dashboard adds tasks, events, day logs, week plans and notes, and drops the colour of each habit. Browsers and backup files still hold version 1.

## Decision

`parseDashboard` upgrades older versions before it validates them, so storage and imports share one path. The upgraded data is only written back with the next change. Every future change of shape raises the version and adds one upgrade step.

## Consequences

- Old backups can always be imported.
- An older copy of the app can't read newer data. It says so and changes nothing.
