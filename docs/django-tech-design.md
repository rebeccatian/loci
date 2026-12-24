# Loci technical design

Loci is a shared scrapbook. Give it a name, add a passcode if you want one, and save memories as pins on a map. The scrapbook name is also its link. For example, a scrapbook named `weekend-in-chicago` opens at `/weekend-in-chicago`.

## Current state and proposed architecture

Today, the home form navigates to a URL without saving a scrapbook or checking its PIN. Every URL reads and writes the same list through the Next.js `/api/memories` routes. The [current architecture](architecture.md) describes that implementation.

The plan keeps the existing Next.js interface and moves persistence and access checks to Django. Each scrapbook URL will identify one collection of memories shared by the map and timeline.

- **Next.js** runs the website. It shows the forms, map, timeline, and memory popup.
- **Django** runs the Python backend. It creates scrapbooks, checks passcodes, and reads and saves memories. Django REST Framework helps check the data the website sends and return results as JSON.
- **The database** keeps scrapbook names, passcode hashes, memories, and which scrapbooks a browser has unlocked. Start with SQLite, a local file that comes with Python. Move to PostgreSQL after the first flow works locally.
- **Private photo storage** holds the image files when photo uploads are ready. The database keeps track of which photos belong to each memory and in what order.

### Local development

Keep both applications in this repository. The proposed Python project sits alongside the existing frontend.

```text
app/                   Next.js pages, map, timeline, and memory dialogs
components/            Shared UI and scrapbook access forms
lib/api/               Browser API clients
backend/
  manage.py            Django management commands
  config/              Settings and URL routing
  scrapbooks/          Scrapbook creation, access checks, and sessions
  memories/            Memories, photo metadata, and file access
  requirements.txt     Python dependencies
```

After setup, run `yarn dev` from the repository root on port 3000. In a second terminal, activate the Python virtual environment and run `python manage.py runserver` from `backend/` on port 8000.

The browser calls relative URLs on the Next.js origin. Initially, forward only `/api/scrapbooks` and its subpaths to Django so the existing memory routes still work during development. Preserve session cookies and Django’s CSRF protection for writes. When Next.js checks a direct link on the server, forward the browser’s session cookie and avoid caching that response across visitors.

### Data model

| Model | Stored fields | Relationship |
| --- | --- | --- |
| Scrapbook | ID, unique slug, optional passcode hash, creation time | One scrapbook contains many memories. |
| Memory | UUID, scrapbook ID, place label, Google Place ID, latitude, longitude, memory date, description, creation and update times | Each memory belongs to one scrapbook. |
| Photo | ID, memory ID, private file key, original filename, content type, size, display order | Each memory has up to six ordered photos. |

Keep the memory date separate from its creation time so adding an older memory places it correctly on the timeline. Use Django sessions to record which scrapbooks a browser has unlocked. The first version assumes no individual user accounts.

## Creating and opening scrapbooks

- **Create at `/create`.** Enter a name and optionally set a passcode. Django saves the scrapbook and returns its link. The name must be unique and can use lowercase letters, numbers, and hyphens. Reserve names the site already uses, like `create` and `api`. Show a message under the name if it is taken. If the creator sets a passcode, their browser can open the scrapbook right away.
- **Open by name from `/`.** The home page has an **Open scrapbook** form and a link to `/create`. When someone submits a name, Django checks whether the scrapbook exists and whether this browser needs a passcode. Open the map if access is allowed. Otherwise, reveal the passcode field on the same form, or show a message under the name if the scrapbook is unknown.
- **Open a direct link at `/<slug>`.** Run the same check when the page loads. Open the map immediately if access is allowed. If access is locked or the name is unknown, show the same **Open scrapbook** form at that URL with the name already filled in.

Keep the name editable in both flows. Changing it clears the old passcode and error. A wrong passcode shows an error on the same form. A correct one unlocks that scrapbook for the browser and opens the map at its shareable URL.

**Sharing assumption.** Anyone who can open a scrapbook can add and edit memories. A scrapbook without a passcode can be opened by anyone with its URL. Decide whether everyone with access can also delete memories before enabling deletion. View-only links would require a separate way to identify editors.

Django stores a hash, which lets it check a passcode without keeping the original. It slows down repeated guesses and uses an expiring browser session to remember each unlocked scrapbook. Django checks access every time someone asks to read or change a protected memory or view a protected photo. Decide before launch whether to keep the prototype’s four-digit passcode or use a longer one.

## Proposed API

| Method | Path | Behavior |
| --- | --- | --- |
| POST | `/api/scrapbooks` | Create a scrapbook and return its link. Report duplicate or reserved names. |
| GET | `/api/scrapbooks/{slug}` | Report whether the scrapbook is open, locked, or missing. |
| POST | `/api/scrapbooks/{slug}/unlock` | Verify the passcode and grant this session access to this scrapbook. |
| GET | `/api/scrapbooks/{slug}/memories` | List this scrapbook’s memories with ordered photo metadata. |
| POST | `/api/scrapbooks/{slug}/memories` | Validate and create a memory in this scrapbook. |
| PUT | `/api/scrapbooks/{slug}/memories/{id}` | Update a memory and its ordered attachments. |
| DELETE | `/api/scrapbooks/{slug}/memories/{id}` | Delete a memory if the sharing policy allows it. |

Django must look up each memory within the authorized scrapbook, even when the caller supplies a valid memory ID. Apply the same rule to photo downloads and retained photo IDs on edits. Never include protected content in a locked response.

Keep the existing client’s date format (`YYYY-MM-DD`), nested location, and readable `error` messages. Validate the place, coordinates, date, and 250-character description limit on the server. Use the [API client](../lib/api/memories.ts) to translate any differences between Django responses and the UI.

## Map, memories, and timeline

- **Map.** This is the default view. Load only the current scrapbook’s memories after the access check. Once they finish loading, show “Create your first memory” if the scrapbook is empty. Put the message over the map on desktop and beside or below it on mobile. Show a separate message if loading fails.
- **Memory popup.** The button at the bottom of the map opens a blank form. A pin opens the saved memory in display mode with an Edit action. A memory has a location, an optional description, and up to six photos. Reuse the existing location picker and popup. Saving the first memory adds its pin and clears the empty state. Saving an edit returns to display mode. If a save fails, keep the form filled in so the user can retry.
- **Timeline.** Keep the existing newest-first order by memory date, with creation time breaking ties. The map and timeline share one collection and open the same memory dialog.
- **Cache.** Pass the URL slug into the [query hooks](../app/%5Bslug%5D/hooks/use-memories.ts). Use `["memories", slug]` for reads and updates. If the session expires, clear protected data from the view and cache and prompt for the passcode again.

## Photo storage

The prototype embeds six photos in three memories, making the JSON file about 39 MB. Fetching the list also downloads every full image. Instead, send new files as multipart uploads and reference retained photos by ID on edits. Return photo metadata and protected URLs so the browser can load images as needed.

Use private local files during development and private object storage in production. Django checks the actual file type and size, enforces six images per memory and 10 MiB per image, and authorizes access before serving a file or issuing a short-lived download URL.

## Implementation roadmap

### Phase 1 — Save one scrapbook

1. Create `backend/`, a Python virtual environment, and a dependency file for Django and Django REST Framework.
2. Configure SQLite, create the Scrapbook model, run migrations, and register the model in Django admin.
3. Implement `POST /api/scrapbooks` with slug validation and a database uniqueness constraint. Test it directly before changing the frontend.

**Milestone.** Create a scrapbook, restart Django, and find it in admin. A second request for the same name must leave exactly one record.

### Phase 2 — Connect creation, opening, and PIN access

1. Configure Next.js forwarding and connect the [existing form](../components/custom/inputs/scrapbook-access.tsx) to the create and open flows. Reuse the access check on direct links.
2. Once the basic flow works, run migrations against PostgreSQL and repeat the creation and lookup tests there.
3. Add hashed passcodes, rate limits for repeated guesses, expiring sessions, and CSRF checks. Keep the new flow local until the memory and photo routes enforce access.

**Milestone.** Open a private link in a fresh browser. A wrong PIN keeps it locked. The correct PIN unlocks only that scrapbook, and access expires with the session.

### Phase 3 — Scope memories to each scrapbook

1. Add the Memory model and migrations. Implement list, create, and update operations. Resolve deletion permissions before enabling delete.
2. Pass the slug from the scrapbook page through the API client and query hooks. Test text-only memories first while the prototype still supports existing photos.
3. Verify that a memory ID from another scrapbook cannot be used to read, edit, or delete its contents.

**Milestone.** Save a pin in scrapbook A and reload. It appears on A’s map and timeline and stays absent from scrapbook B.

### Phase 4 — Store photos privately

1. Add the Photo model and private storage. Replace data URL serialization with file uploads and ordered references to existing photos.
2. Update previews, the timeline, and the memory dialog to load protected images. Test file limits, photo removal, ordering, and retry after a failed save.

**Milestone.** Photos retain their order after a refresh. The list response contains no image bytes, and a locked browser cannot fetch a protected photo directly.

### Phase 5 — Import, verify, and deploy

1. Back up `data/memories.json` and choose one destination scrapbook. The file contains no reliable mapping from memories to old URLs.
2. Rehearse a repeatable import that preserves memory IDs, dates, timestamps, locations, and photo order. Decode photos into private storage. Compare record counts and open the imported memories in both views.
3. Test duplicate names, invalid inputs, expired sessions, cross-scrapbook access, and photo permissions against PostgreSQL. Verify the deployed Next.js proxy, Django service, database, and private storage together.
4. Pause prototype writes for the final import. Verify the result before switching traffic. Disable the shared API at the switch so it cannot bypass privacy checks. Retain a private backup for recovery and remove the obsolete Next.js handlers after verification.

**Milestone.** The existing memories and photos are accounted for, new edits survive a restart, and shared links enforce the same permissions as direct API requests.
