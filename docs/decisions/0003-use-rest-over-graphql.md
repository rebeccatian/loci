# ADR 0003 — Use REST over GraphQL

## Status

Accepted

## Context

The map and timeline use the same memory data. The frontend already uses HTTP endpoints to list, create, edit, and delete memories.

## Options considered

| Option | Benefit | Trade-off |
| --- | --- | --- |
| REST (chosen) | Fits the existing requests and supports multipart uploads directly | The server defines which fields each endpoint returns |
| GraphQL | Lets each view request specific fields and related records | Requires a schema, resolvers, and a separate upload strategy |

## Decision

Expose the scrapbook and memory APIs through REST endpoints using Django REST Framework.

### Rationale

One memory list already serves both the map and timeline, so letting each view select its own fields offers little benefit today. REST lets us reuse the existing client and send new photos as multipart uploads alongside memory details.

## Consequences

- Reuse of the existing API client and TanStack Query hooks.
- Direct support for multipart photo uploads.
- Smaller responses for individual views may require new endpoints or query parameters.
