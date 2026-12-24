# How Loci works

Loci is a Next.js app that shows the same memories in two ways. The timeline answers **when** something happened. Google Maps shows **where**. Each entry and its pin share a memory ID, so either one opens the same details dialog. Saving an edit updates both views from one server response.

> **Privacy boundary:** All scrapbook names currently lead to one shared collection. For example, adding a memory at `/summer` makes it available at `/winter` on the same server. Anyone who can reach the API can read, change, or delete those memories and photos. The four-digit PIN only affects the home form.

This guide follows the current source. [Technical design](technical-design.md) describes a proposed Django backend, database, access checks, and private photo storage. The running implementation uses Next.js route handlers and a local JSON file.

[Runtime](#runtime) · [Navigation and sharing](#navigation-and-sharing) · [Memory queries](#memory-queries) · [Google Maps and Places](#google-maps-and-places) · [Memory actions](#memory-actions) · [Photos](#photos) · [API and storage](#api-and-storage) · [Troubleshooting](#troubleshooting)

## Runtime

The [package manifest](../package.json) defines a Next.js 16 App Router application with React 19 and TypeScript. The pages compose the UI on the server. Client components handle interaction, browser APIs, and fetching. Node.js runs the memory API in the same project.

```text
Browser                                      Next.js server
  /  ── enter a name ──► /[slug]  ◄────────  page shell + Maps configuration
                            │
                     Query cache      ◄────► /api/memories            GET, POST
                            │                /api/memories/[id]       PUT, DELETE
                      MemoryBrowser                     │
                     /      │       \             memory-store.ts
             Timeline    Details    Map                 │
                         + edit     + create      data/memories.json
                            \        /
                             MemoryForm
                                 │
                         Places autocomplete

  Map and autocomplete ──► Google Maps JavaScript API + Places
```

There are two separate network paths. The browser asks Google for the map, suggestions, and selected place details. It sends the completed memory, including coordinates and photos, to Loci. Reading saved memories needs no new place lookup.

### Who owns what?

| Owner | Responsibility | Lifetime |
| --- | --- | --- |
| [Root layout](../app/layout.tsx) and [global styles](../app/globals.css) | Shared header, home link, fonts, and Tailwind styles. [UI components](../components/ui) wrap controls such as Base UI dialogs and fields. | Across pages |
| [ScrapbookAccess](../components/custom/inputs/scrapbook-access.tsx) | Name, create/open mode, privacy switch, PIN, and validation feedback | Home form |
| [Slug page](../app/%5Bslug%5D/page.tsx) | Reads Maps configuration and wraps the browser and share button in the provider | Page render |
| [QueryProvider](../app/%5Bslug%5D/query-provider.tsx) | One TanStack Query client with the shared memory cache | Mounted scrapbook page |
| [MemoryBrowser](../app/%5Bslug%5D/components/memory-browser.tsx) | Selected ID and mobile view. Looks up the selected object in the shared array on each render. | Browser component |
| [GoogleMapDisplay](../app/%5Bslug%5D/components/google-map-display.tsx) | Map instance, marker effects, Maps errors, and whether the create dialog is open | Map component |
| [MapModal](../app/%5Bslug%5D/components/modal/map-modal.tsx) and [MemoryForm](../app/%5Bslug%5D/components/modal/memory-form.tsx) | Dialog mode, unsaved fields, files, and submit feedback | Dialog or form instance |
| [Memory store](../app/api/memories/memory-store.ts) | Reads, validates, and writes the collection | JSON file on the server filesystem |

## Navigation and sharing

1. **Visit [home](../app/page.tsx).** The form starts in create mode. “Already have a scrapbook?” switches to open mode. Switching modes clears the name and its error and focuses the name input. It leaves the privacy and PIN state in memory.
2. **Enter a name.** The form accepts one or more lowercase ASCII letters, digits, or hyphens (`^[a-z0-9-]+$`). Invalid input shows a hint. An empty or invalid name blocks submission with an alert.
3. **Toggle private.** Create mode can reveal a [numeric PIN input](../components/custom/inputs/number-input.tsx). An incomplete PIN blocks private creation and focuses the field. Open mode skips this check.
4. **Enter the scrapbook.** Both modes replace the current URL's pathname with `/<name>` and navigate. There is no scrapbook creation request, uniqueness check, login, or PIN submission. A direct link goes straight to the slug page. That page never reads the slug to choose data.
5. **Switch views.** At the `md` breakpoint and above the timeline occupies one column and the map takes twice its width. On smaller screens, Map and Entries toggle CSS visibility. Both components stay mounted, so switching preserves state and does not trigger another memory fetch.
6. **[Copy link to share](../app/%5Bslug%5D/components/share-link-button.tsx).** The button writes the current URL to the clipboard. A three-second toast reports success or suggests copying from the address bar. Selection and map position live in React or Google Maps, so the link does not reopen a particular entry or camera view. Sharing creates no permission or token.
7. **Click Loci.** The header links back to `/`. Leaving the scrapbook unmounts its provider. A fresh mount loads the server collection again.

## Memory queries

The [query hooks](../app/%5Bslug%5D/hooks/use-memories.ts) connect React to the [memory API client](../lib/api/memories.ts). Each mounted scrapbook page creates one TanStack Query client. All readers subscribe to the same `["memories"]` key because the API currently serves one collection.

| Hook | Responsibility |
| --- | --- |
| `useMemories()` | Shares the list, pending state, and fetch errors between browser, timeline, and map. |
| `useSaveMemory()` | Serializes photos, submits a draft, and updates the list. The form owns this mutation's pending state and errors. |
| `useDeleteMemory()` | Deletes an ID and removes it from the cache. Its confirmation dialog handles errors independently. |

### Initial read

1. The first reader starts a GET while the map independently loads Google's script. The query passes its cancellation signal to fetch.
2. The API client excludes records with missing or nonfinite coordinates from both views. It fills missing dates from `createdAt` and reconstructs missing photo IDs from filename, last-modified time, and size in memory.
3. Data stays fresh for one minute. Stale queries can refetch on mount, window focus, or reconnect. There is no periodic polling or live cross-tab sync.
4. The [timeline](../app/%5Bslug%5D/components/memory-timeline.tsx) sorts a copy by descending `memoryDate`, breaking ties by descending `createdAt`. Month headings use UTC to keep date-only values in the right month. Each row shows the place, date, description, and first photo if present. Sorting leaves the shared array in its original order.

### After a write

The mutation waits for server success, then cancels any older list request before changing the cache. A save replaces a matching ID or appends a new one. A delete filters the ID out. When no list is cached yet, the hook invalidates the query so active readers fetch the full collection. This avoids treating a single new record as the complete list.

The browser owns selection and requests zoom 13 on edit success. The API client still sends `variant` for compatibility. Camera behavior is independent of that field.

## Google Maps and Places

### Loading the map

The map delegates [initialization](../app/%5Bslug%5D/hooks/use-google-map.ts), [marker cleanup and creation](../app/%5Bslug%5D/hooks/use-memory-markers.ts), and [camera movement](../app/%5Bslug%5D/hooks/use-map-camera.ts) to separate hooks.

The slug page reads `GOOGLE_MAPS_API_KEY` and `GOOGLE_MAPS_MAP_ID`. A missing key becomes an empty string. A blank or missing map ID falls back to `DEMO_MAP_ID`. The page passes both as client props. The browser can see the key in the script URL, so use a browser key restricted to the intended sites and APIs.

[lib/google-maps.ts](../lib/google-maps.ts) defines the Google interfaces used here and coordinates loading. `loadGoogleMaps` returns immediately if `window.google.maps` exists, otherwise reuses an in-flight promise on `window`. The first caller inserts an asynchronous script for the weekly Maps JavaScript API with the `places` and `marker` libraries. The `initLociGoogleMap` callback resolves the promise. A script load error clears the cached promise for a future attempt. The authentication failure callback attempts to reject it with a configuration message.

Once the marker library is available, the map component creates a map in its container at New York City (40.7128, −74.006), zoom 12. It enables zoom controls and disables the other default controls. While waiting for the map or initial data, it shows a spinner unless an error is visible. With zero entries after loading, a welcome overlay makes the map inert and points to the plus button.

### Turning a search into a saved location

The [combobox](../app/%5Bslug%5D/components/modal/places-autocomplete/index.tsx) renders the input and results. The [autocomplete hook](../app/%5Bslug%5D/components/modal/places-autocomplete/use-place-autocomplete.ts) manages the search and which text has been verified.

1. **Type.** The autocomplete owns search text. Changing the accepted label clears the draft location and disables saving. Returning to the exact accepted label restores validity.
2. **Search.** Suggestions require a key, an open request for suggestions, at least one Unicode letter or number, and unaccepted input with no selection resolving. After 250 ms without another change, `loadPlacesLibrary` uses `importLibrary("places")` or the already loaded Places classes.
3. **Show predictions.** The hook sends the trimmed input and a session token to `fetchAutocompleteSuggestions`. It keeps place predictions in Google's order. The token is reused while typing and reset on blank input or selection. Effect cleanup cancels the timer and ignores obsolete results.
4. **Choose a result.** The hook marks the input invalid while it converts the prediction with `toPlace()` and requests `formattedAddress` and `location` with `fetchFields`. A version counter prevents an old selection from replacing newer input.
5. **Accept coordinates.** The formatted address, or prediction text as a fallback, becomes the visible label and the source for the API client’s `place` field. The form also receives `placeId`, `lat`, and `lng`. A missing location or failed lookup leaves saving blocked. Blur prompts the user to choose a suggestion when required.

The plus button starts creation. Clicking an empty spot on the map does not assign coordinates. Existing entries open using their saved coordinates and can keep their current location during an edit.

### How pins and camera movements stay in sync

When the map or collection changes, the marker effect removes previous click listeners and detaches old markers. It builds one `AdvancedMarkerElement` per memory, using the coordinates for position and `location.label` for the title. Each `gmp-click` passes the memory ID to the same selection callback used by timeline rows.

| Event | Map behavior |
| --- | --- |
| No entries | No markers. The welcome overlay appears. Removing the last entry does not explicitly reset the camera. |
| One entry | Center on it at zoom 13. |
| Multiple entries | Extend a `LatLngBounds` with every point and call `fitBounds` with 72 pixels of padding. |
| Select an entry | Center on that location without explicitly changing zoom. |
| Save an edit | After the marker refresh, request centering on the edited location at zoom 13. |
| Pan or zoom manually | Only the map instance changes. No memory request runs. |

## Memory actions

### Create

1. Press **+** to open the map's create dialog. The form starts with the user's local calendar date, blank text, no selected location, and no files.
2. Choose a place, supply a required date, and optionally add a description and photos. The description has a live counter and a 250-character limit.
3. Press **Save**. The form checks location validity and pending state. The save mutation covers both file conversion and the POST request.
4. The server assigns an ID and creation time. The save mutation adds the returned record. The timeline sorts it by the date of the memory, and the map rebuilds its pins.
5. On success the form clears the draft, resets the date, and changes a React key to reset the place input and dropzone. The dialog closes.

**Cancel or close before saving** sends no write. The create dialog uses [a portal with keepMounted](../components/ui/dialog.tsx), so reopening it on the same page can restore the unfinished draft. Closing the dialog does not abort an already submitted request.

### Read one entry

Click a row or marker. `MemoryBrowser` sets `selectedId`, finds the record in the query cache, and opens a view dialog keyed by that ID. The timeline marks the selected row and scrolls it into view. The map centers on the record. There is no detail fetch.

[MemoryDetails](../app/%5Bslug%5D/components/modal/memory-details.tsx) displays place, date, description, and a [photo grid](../app/%5Bslug%5D/components/modal/memory-image-grid.tsx) of up to six images. Empty descriptions and images have fallback text. Closing clears selection and unmounts this dialog.

### Update

1. **Edit Memory** switches the details dialog to a form seeded from the selected cached record. The saved location starts valid. Changing the place text requires a valid selection again unless the accepted label is restored.
2. **Cancel** discards the edit form and returns to the unchanged details. Closing the entire dialog also discards unsaved edits. Neither action writes to the API.
3. **Save edits** serializes the complete draft, including retained photos, and passes the ID to the save mutation for a PUT. The server replaces the editable fields, preserves the ID and creation time, and stamps `updatedAt`.
4. The mutation replaces the matching cached record. The modal returns to details, reads the updated record from props, and restores focus to **Edit Memory**. Canceling an edit restores that focus too.

For example, changing a July memory to May moves its row to the May group. Changing its place in the same save moves its pin. Its ID stays the same, so the dialog stays on that entry.

### Delete

[DeleteMemoryButton](../app/%5Bslug%5D/components/modal/delete-memory-button.tsx) is available in details and edit mode. **Delete** opens a confirmation focused on **Cancel**. Cancel dismisses only the confirmation and keeps any draft. **Delete memory** sends the saved ID, ignoring unsaved edits. While waiting, the confirmation blocks dismissal and repeat submissions.

On success the server record and its embedded photos are gone. The delete mutation removes the entry, the dialogs close, and both views update. The last deletion restores the empty state. There is no undo. On failure the confirmation stays open with a retry message.

## Photos

The [upload dropzone](../app/%5Bslug%5D/components/modal/memory-upload-dropzone.tsx) and form handle the whole photo lifecycle.

| Stage | What happens |
| --- | --- |
| Browse or drop | Keep files with an `image/` MIME type and size at most 10 MiB each. Reject duplicate filenames across existing and incoming files. Fill up to six slots. A mixed batch can add valid files and still show an error. |
| Preview | New images use temporary object URLs for browser `File` objects. Existing images use saved data URLs. Cleanup revokes temporary URLs when previews change or the component unmounts. |
| Remove | Filter the draft by attachment ID. Removing a saved image takes effect on the server only after Save edits. |
| Submit | `Promise.all` converts new files via `FileReader.readAsDataURL` in attachment order. Previously serialized photos pass through unchanged. |
| Persist and display | The API stores the data URLs inline with the record. The timeline and grid read those strings directly. There is no separate upload, image server, or thumbnail file. |

## API and storage

### Data contract

The client and [server store](../app/api/memories/memory-store.ts) share [types and limits](../lib/memory.ts). A draft allows a null location and local files. The request requires coordinates and serialized photos.

| Field | Meaning |
| --- | --- |
| `id` | Server-generated UUID. Used for selection, updates, and deletion. Multiple memories may share a Google place ID. |
| `memoryDate` | User-chosen calendar day in `YYYY-MM-DD`. Controls timeline order. |
| `createdAt`, `updatedAt` | Server ISO timestamps. Creation breaks timeline ties. Update time appears after editing. |
| `variant` | The API client sends `create` or `edit`. PUT forces `edit`. The modal's separate `view` mode is UI-only. |
| `place`, `description` | Display text and optional note. The form sends an empty string for no note. |
| `location` | Google label, place ID, numeric latitude and longitude. Drafts can hold null. The client expects a location on loaded records. |
| `attachments` | Ordered array of `id`, `name`, `type`, `size`, `lastModified`, and `dataUrl`. A temporary `file` exists only while editing new photos. |

### HTTP behavior

The [collection route](../app/api/memories/route.ts) and [item route](../app/api/memories/%5Bid%5D/route.ts) implement four operations. No request includes the scrapbook name or PIN.

| Request | Server operation | Success | Missing ID |
| --- | --- | --- | --- |
| `GET /api/memories` | Read the entire array, including photos, in file order | 200 + array | — |
| `POST /api/memories` | Validate, assign UUID and `createdAt`, append | 201 + saved record | — |
| `PUT /api/memories/{id}` | Validate the full body, find by ID, replace editable fields in place | 200 + updated record | 404 + error |
| `DELETE /api/memories/{id}` | Remove the matching record if present | 204, empty body | Also 204, no rewrite |

POST and PUT return 400 with an `error` message for validation failures. The server checks a nonblank place, a real date that round-trips through ISO format, description length, finite coordinates, an attachment array, count, MIME prefix, and declared size. Duplicate filenames are checked only by the UI.

Validation assumes parts of the request already have the expected types. Malformed JSON or missing fields such as `description` can throw before a structured 400 response. The server does not verify Google ownership of a place ID, coordinate ranges, image bytes, or whether declared sizes match the data URLs.

### How a write reaches disk

1. `readMemories()` reads [data/memories.json](../data/memories.json) relative to the server working directory. A missing file means an empty collection. Other read errors and invalid JSON propagate.
2. `mutateMemories()` chains mutations through a module-level promise. Each queued operation reads the latest file, then runs its callback. An undefined result skips the write, as when an ID is missing. A failed operation rejects its caller while allowing the queue to continue.
3. `writeMemories()` creates the directory if needed, writes the full array to a uniquely named temporary file, and renames it over the target. On failure it attempts to remove the temporary file. This keeps readers from seeing a partially written JSON document.

The queue coordinates callers sharing that module instance. Separate processes or server instances have independent queues. There is no version check for stale edits. A later full update can overwrite another user's changes. Persistence depends on a writable, durable filesystem. Every list request transfers every photo, and each successful mutation rewrites the collection, so cost grows with total photo size.

## Troubleshooting

| Symptom | Where to look first |
| --- | --- |
| A different scrapbook shows the same entries | The slug page never passes a scrapbook identifier to the API. All routes use the same file. |
| A record exists on disk but neither view shows it | Check `location.lat` and `location.lng` for finite numbers. Check the load error if normalization failed. |
| The map is blank but Entries works | Check the key, Maps JavaScript API access, allowed referrers, network blockers, and marker library. Map loading and memory fetching are independent. |
| The map works but Save stays disabled | Check Places API (New), choose a prediction, and wait for coordinates. Typed text alone is insufficient for a new entry. |
| A save fails | Check the form for API validation feedback. A file read failure can happen before any request. The draft remains editable. |
| Another tab shows stale data | Refocus after the one-minute freshness period or reload. |
