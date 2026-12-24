# ADR 0002 — Use Django for the backend

## Status

Accepted

## Context

The Next.js prototype stores all memories in one JSON file. Loci needs separate scrapbooks, relationships between memories and photos, and passcode-protected access. I also want hands-on experience with Python and Django.

## Options considered

| Option | Benefit | Trade-off |
| --- | --- | --- |
| Django and Django REST Framework (chosen) | Integrates database tools, sessions, an admin interface, and API development | Adds a Python service alongside Next.js |
| Next.js route handlers | Keeps the frontend and backend in one TypeScript project | Requires choosing and integrating database and session tools |
| FastAPI | Offers a lightweight Python API with type-based validation | Requires more setup for migrations and an admin interface |

## Decision

Introduce Django and Django REST Framework as a dedicated backend for Loci.

### Rationale

Keeping Next.js route handlers would simplify deployment, but we’d need to integrate database and session tools ourselves. FastAPI would give us Python experience, but Django also includes migrations and an admin interface for inspecting scrapbooks and memories. Those built-in tools, Django REST Framework’s support for common API operations, and the chance to learn Django made a second service worth maintaining.

## Consequences

- The database enforces unique scrapbook names and links each memory to one scrapbook.
- Django checks which scrapbooks a browser has unlocked before serving memories or private photos, even through direct links.
- The map and timeline share the same server-side rules for memory dates, description length, and photo limits.
- Django admin lets us inspect saved memories and their scrapbook assignments without editing the database by hand.
- I must maintain two deployments, forward session cookies from Next.js to Django, and run migrations when the database schema changes.
