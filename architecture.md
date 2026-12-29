# How Loci works

Loci is a scrapbook with two views of the same memories. The **timeline** shows when something happened. The **map** shows where. Click a card or a pin and you open the same entry.

Imagine you create a scrapbook called `summer` and add a beach photo. **Next.js** builds the page, **React** keeps the card and pin in sync, and **Django** checks who can see or change the entry. **PostgreSQL** stores the entry and the paths to its photos. **Private file storage** holds the images. **Google** supplies the map and place details.

## The whole system

```mermaid
flowchart LR
    B["Browser<br/>React + TanStack Query"] <-->|Pages and API requests| N["Next.js"]
    N <-->|Access checks and API traffic| D["Django REST Framework"]
    D <-->|Records and sessions| DB[(PostgreSQL)]
    D <-->|Image files| F["Private storage"]
    B <-->|Map, search and addresses| G["Google Maps and Places"]
```

There are two ways a request reaches Django.

- **Opening a page.** The Next.js server asks Django directly whether this browser can open the scrapbook. It forwards the browser's `sessionid` cookie.
- **Using the page.** The browser sends requests to the same site it loaded. [Next.js rewrites](next.config.ts) forward `/api/csrf` and `/api/scrapbooks` and its subpaths to Django at `DJANGO_API_URL`. This also works for photo requests.

Django makes the permission decisions and owns the saved data.

## 1. Creating, opening and sharing a scrapbook

The **slug** is the unique name in the URL. In `/summer/edit`, the slug is `summer`. Each scrapbook has its own memories and access settings.

| Page           | What happens                                                                                |
| -------------- | ------------------------------------------------------------------------------------------- |
| `/`            | Create a scrapbook or open an existing one.                                                 |
| `/summer`      | Show a read-only page. A private scrapbook requires viewer or editor access.                |
| `/summer/edit` | Show editing controls when the session has editor access. Otherwise ask for the editor PIN. |

**Creating.** Choose a name and a four-digit editor PIN. Django checks the name, stores a hash of the PIN and gives this browser editor access. The new scrapbook starts publicly viewable. The app opens `/summer/edit`.

**Opening.** Both URLs use the same [server page](app/%5Bslug%5D/scrapbook-page.tsx). Django returns the scrapbook's privacy setting and two answers, `can_view` and `can_edit`.

```mermaid
flowchart TD
    A["Open a scrapbook link"] --> B{"Does it exist?"}
    B -->|No| C["Return home with the name filled in"]
    B -->|Yes| D{"Does this session have the requested access?"}
    D -->|Yes| E["Load the timeline and map"]
    D -->|No| F["Show the PIN form"]
    F -->|Correct PIN| G["Django remembers the role in this session"]
    G --> D
    F -->|Incorrect PIN| F
```

**Sharing.** Share offers a view link and, in edit mode, an edit link. Links contain no PIN or permission. An editor can make the scrapbook private by setting a different four-digit viewer PIN. Clearing that PIN makes viewing public again. Editing always requires editor access.

**Remembering access.** The cookie identifies a server-side session. Django remembers access separately for each scrapbook and role. Changing a PIN invalidates access tied to its old hash. Forget access in the editor's Share dialog clears both roles for this scrapbook in this session and returns home. Other browsers keep their own sessions.

[Access checks](backend/scrapbooks/access.py) run again on protected API requests, including image downloads. Unlock attempts are limited to five per minute per scrapbook and client address as seen by Django. Before each write, the [API helper](lib/api/request.ts) gets a CSRF token and sends it in a header to protect against unwanted requests from other sites.

## 2. Loading one list into two views

Once access is granted, [MemoryBrowser](app/%5Bslug%5D/components/memory-browser.tsx) loads the memories and remembers which entry is selected. TanStack Query keeps a temporary copy of the server response in the browser, keyed by scrapbook name.

```mermaid
flowchart TD
    A["Django returns the memories for summer"] --> B["useMemories combines records with place details"]
    B --> T["Timeline<br/>All entries"]
    B --> M["Map<br/>Entries with coordinates"]
    T -->|Click a card| S["Selected memory ID"]
    M -->|Click a pin| S
    S --> V["One details dialog"]
    V -->|Editor saves or deletes| D["Django checks and saves the change"]
    D -->|Update the shared list| B
```

- **Timeline.** Sort by memory date, newest first. If dates match, the most recently created entry comes first. The first photo supplies the card thumbnail.
- **Map.** Fit the available pins into view. Selecting a mapped entry centers the camera on it and scrolls its timeline card into view. Two visits to the same beach can share a location while keeping separate memory IDs.
- **Layout.** Desktop shows both views side by side. On mobile, Map and Entries switch visibility while both stay mounted. The loading screen has an eight-second fallback.
- **Freshness.** The list reloads when the window regains focus. A denied list request hides cached entries and asks Next.js to recheck access. Privacy changes and forgetting access also notify other open tabs for that scrapbook when the browser supports it. Memory edits do not stream live between browsers.

## 3. Where the map gets its information

A saved memory contains a **Google place ID**. Loci uses it to find two different things.

| Information  | How Loci gets it                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Address text | The browser asks Google Places once per distinct place in the loaded collection and reuses the result. Django never stores the formatted address. |
| Pin position | Django includes latitude and longitude when it has a recent pair for this scrapbook and place. Multiple memories can reuse that pair.             |

When coordinates are missing, [useMemories](app/%5Bslug%5D/hooks/use-memories.ts) asks Django to check the cache again. If Django returns no point, the browser resolves it with Google Maps. In edit mode it also tries to save that result back to Django.

[Coordinates](backend/memories/coordinates.py) expire after **28 days**. Expired points immediately stop appearing in API results. A cleanup command removes the old rows later. The memory and its place ID remain.

If a place cannot be located, its entry stays in the timeline without a pin. If only the address fails, the coordinates can still put it on the map.

## 4. Saving a memory and its photos

Suppose you add the beach visit to `summer`.

1. **Draft.** Pick a Google Places suggestion, choose the date and optionally add a note of up to 250 characters and up to six photos. The form keeps unsaved changes in the browser. Typed place text alone cannot enable Save.
2. **Send.** The [memory API client](lib/api/memories.ts) sends the fields and new files together as a multipart request. It includes coordinates for a new or changed place. On edits, `photo_order` lists saved photo IDs and one `"new"` per upload. Omitting the order keeps existing photos and appends uploads.
3. **Validate and save.** Django checks editor access. The [serializer](backend/memories/serializers.py) validates the fields and photo order, prepares uploads and saves the related database changes in one transaction.
4. **Update both views.** After success, the [mutation hooks](app/%5Bslug%5D/hooks/use-memory-mutations.ts) cancel older list requests and insert or replace the returned entry in the cache. A successful delete removes the ID. Both views read the updated list.

**What if two people edit the same entry?** The form sends the timestamp it started with as `expected_updated_at`. Django locks the row and compares that timestamp with the current one. A mismatch returns `409 Conflict` and triggers a list refresh. Copy your draft before closing and reopening the entry. The check applies to updates that supply the timestamp. Deletes do not send one.

### The photo lifecycle

```text
JPEG, PNG or WebP upload
    ↓  Django checks size and decodes the image
    ↓  Pillow corrects orientation and strips embedded metadata
    ├── thumbnail.webp   up to 400 px on the longest side
    └── display.webp     up to 2,000 px on the longest side
                    ↓
            Private file storage
                    ↓  Django checks viewing access for each request
            Timeline, photo grid or enlarged image
```

Each upload is limited to **10 MiB and 50 megapixels**. The [image processor](backend/memories/photos.py) rejects animated PNG and WebP files. Only the two optimized images go into storage. The database keeps the original filename, position and file paths.

The list response contains relative photo URLs. The browser requests thumbnails for cards and the grid, then the display image when enlarged. Django checks that the photo belongs to the requested memory and scrapbook before streaming it.

Deleting a memory also deletes its photo rows. Django schedules file removal after the database commits. File storage is separate from the database, so the save code also cleans up newly written files if a later step fails.

## 5. What lives where

```text
Scrapbook  "summer" • unique slug and PIN hashes
├── Memories  one row per visit
│   ├── Memory  date, note, place ID, creation and update times
│   │   └── Photos  up to six ordered rows pointing to private files
│   └── Another memory  possibly at the same place
└── PlaceCoordinates  one temporary row per distinct cached place ID
```

The [scrapbook model](backend/scrapbooks/models.py) and [memory models](backend/memories/models.py) define these relationships. A memory belongs to one scrapbook. A photo belongs to one memory. Coordinates are shared within a scrapbook by place ID.

### API quick reference

For this example, start each path below with `/api/scrapbooks/summer`. The two exceptions are `POST /api/scrapbooks` to create a scrapbook and `GET /api/csrf` to obtain a write token.

| Method and suffix                                                   | Purpose                                                             |
| ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `GET` with no suffix                                                | Check existence, privacy and this session's access                  |
| `POST /unlock` · `POST /lock`                                       | Verify a role and PIN, or forget both roles                         |
| `PUT /privacy`                                                      | Set or clear the viewer PIN                                         |
| `GET /memories` · `POST /memories`                                  | List entries with photo metadata, or add one                        |
| `PUT /memories/{id}` · `DELETE /memories/{id}`                      | Update or delete an entry                                           |
| `GET /memories/{id}/coordinates` · `PUT /memories/{id}/coordinates` | Resolve the point, or let an editor fill a missing or expired point |
| `GET /memories/{id}/photos/{photoId}/{variant}`                     | Read a `thumbnail` or `display` image                               |

## 6. Running and testing Loci

| Environment              | Database                      | Photos                                      | Google                              |
| ------------------------ | ----------------------------- | ------------------------------------------- | ----------------------------------- |
| Local development        | PostgreSQL                    | Private files under `backend/private-media` | Browser key                         |
| Production               | PostgreSQL via `DATABASE_URL` | Private S3-compatible bucket                | Browser key                         |
| Playwright browser tests | Temporary SQLite              | Temporary directory                         | Maps and Places stub                |

Next.js passes `GOOGLE_MAPS_API_KEY` and the map ID to the browser. Treat that key as browser-visible. [Django settings](backend/config/settings.py) configure storage, database access, trusted origins and secure production cookies.

[Railway](backend/railway.json) runs migrations before deployment and checks `/healthz`. The [startup script](backend/start.sh) collects static files, starts Gunicorn to serve Django and runs `purge_coordinates` at startup and every 12 hours. Django also exposes its own admin interface at `/admin/`.

See the [README](README.md) for browser test setup. Run `yarn test:e2e` from the repository root. [Playwright](playwright.config.ts) starts both servers. These tests cover the browser flows with simulated Google responses. Live Google behavior and PostgreSQL row locking need separate checks. Django tests live alongside each backend app.

## Where to start reading the code

| If you want to change…              | Start here                                                                                                                        |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Home form and PIN prompts           | [Access form logic](components/custom/inputs/use-scrapbook-access.ts) → [Django access rules](backend/scrapbooks/access.py) |
| Page layout, buttons and dialogs    | [Scrapbook components](app/%5Bslug%5D/components) and [shared UI](components/ui)                                            |
| Pins, camera or place search        | [Map hooks](app/%5Bslug%5D/hooks) and [Google helpers](lib/google-maps.ts)                                                  |
| What the browser sends and receives | [API clients](lib/api) and [memory types](lib/memory.ts)                                                                    |
| Backend behavior                    | [Scrapbook views](backend/scrapbooks/views.py) and [memory views](backend/memories/views.py)                                |
| Why these technologies were chosen  | [Architecture decisions](docs/decisions/)                                                                                              |
