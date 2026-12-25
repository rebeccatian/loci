# ADR 0004 — Switch from SQLite to PostgreSQL

## Status

Accepted

## Context

Loci currently stores scrapbook names and passcode hashes in a local SQLite file. SQLite kept the initial Django setup simple. As we move memory storage into Django, people using different scrapbooks may save entries at the same time.

## Options considered

| Option | Benefit | Trade-off |
| --- | --- | --- |
| PostgreSQL (chosen) | Handles concurrent writes and lets us limit the permissions of Django’s database user | Requires a database server, a Python driver, and connection credentials |
| SQLite | Keeps local development simple and requires no separate database service | Only one transaction can write to the database at a time |

|                                | SQLite                            | PostgreSQL            |
| ------------------------------ | --------------------------------- | --------------------- |
| Architecture                   | Local file                        | Database server       |
| Setup                          | Minimal                           | Requires installation |
| Concurrent writes              | Limited                           | Strong support        |
| Database users and permissions | Limited                           | Built-in              |
| Production scalability         | Limited for write-heavy workloads | Excellent             |
| Django ORM support             | Yes                               | Yes                   |

## Decision

Switch Loci’s Django database from SQLite to PostgreSQL for local development and production.

### Rationale

With SQLite, a write to one scrapbook can delay a save to an unrelated scrapbook because both share the same database file. PostgreSQL lets those writes proceed concurrently. Both databases work with Django’s ORM, so we can keep the existing scrapbook model and REST API. Using PostgreSQL locally also lets us test migrations and concurrent saves under the same database rules we’ll use in production.

## Consequences

- Local development and deployment require a PostgreSQL instance, a Python driver, and connection settings.
- We need to run Django’s migrations on PostgreSQL, transfer existing scrapbook records, and verify that names and passcode hashes are preserved.
- PostgreSQL roles control Django’s database access. Django still decides which scrapbooks each visitor can open.
- We need to back up and restore PostgreSQL instead of copying a single SQLite file.
