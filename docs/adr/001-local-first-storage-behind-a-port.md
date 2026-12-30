# 001: Local-first storage behind a port

Status: accepted, 2026-12-30

## Context

The dashboard is for one person and should work without a server or an account. A Symfony API may replace local storage later.

## Decision

All persistence goes through one asynchronous `StorageService` interface that loads, saves and clears the whole dashboard as a single document. The first adapter uses `localStorage`. Data is validated whenever it is read, whether from storage or from an imported backup.

## Consequences

- Swapping the backend means writing one adapter, passing the shared storage tests, and changing one provider.
- Saving the whole document is simple and fast enough at this size. An API used from several devices would need conflict handling, which this interface doesn't cover.
- Data lives in one browser. Clearing site data deletes it, so exporting backups matters.
- Unreadable data is never overwritten automatically.
