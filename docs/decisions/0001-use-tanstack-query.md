# ADR 0001 — Use TanStack Query for saved memories

## Status

Accepted

## Context

The map and timeline share one list of memories. Our React Context provider manually fetched that list, tracked loading and error states, and updated it after each save or deletion.

## Options considered

| Option | Benefit | Trade-off |
| --- | --- | --- |
| TanStack Query (chosen) | Shares cached data and tracks request status | Requires a new dependency and cache conventions |
| React Context with fetch | Keeps the existing provider and adds no dependencies | Leaves request tracking and synchronization to us |
| RTK Query | Provides caching and automatic refetching through Redux | Requires a Redux store that Loci otherwise does not use |

## Decision

Use TanStack Query to fetch, cache, and update saved memories.

### Rationale

Keeping React Context would save a dependency, but we’d still have to track request status and prevent stale responses from overwriting edits ourselves. TanStack Query gives us request tracking, cancellation, and a shared cache for the map and timeline. RTK Query offers similar tools, but we’d have to introduce Redux solely to manage saved memories.

## Consequences

- One shared cache for the map and timeline.
- Less manual tracking of loading, saving, and error states.
- Each scrapbook needs its own query key and rules for refreshing cached data after edits.
