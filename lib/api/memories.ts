import { apiRequest } from "./request";
import type { Coordinates, MemoryDraft, SavedMemory } from "@/lib/memory";

export type MemoryRecord = {
  id: string;
  place_id: string;
  coordinates: Coordinates | null;
  memory_date: string;
  description: string;
  created_at: string;
  updated_at: string;
  photos: {
    id: string;
    original_filename: string;
    position: number;
    image_url: string;
    thumbnail_url: string;
  }[];
};

function endpoint(slug: string, id?: string) {
  const collection = `/api/scrapbooks/${encodeURIComponent(slug)}/memories`;
  return id ? `${collection}/${encodeURIComponent(id)}` : collection;
}

async function request(url: string, options: RequestInit, fallback: string) {
  const response = await apiRequest(url, options);
  if (response.ok) return response;

  if (response.status === 403) {
    throw Object.assign(
      new Error("Refresh the page to check your scrapbook access."),
      { status: 403 },
    );
  }
  if (response.status === 409)
    throw Object.assign(
      new Error(
        "This entry changed elsewhere. Copy your edits, then cancel and reopen it to see the latest version.",
      ),
      { status: 409 },
    );
  if (response.status === 404)
    throw new Error("This scrapbook or memory no longer exists.");
  if (response.status === 413)
    throw new Error("Upload too large. Choose smaller photos and try again.");
  const body = await response.json().catch(() => null);
  const photoError = body?.photos && Object.values(body.photos)[0];
  const message = Array.isArray(photoError) ? photoError[0] : photoError;
  throw new Error(
    message ??
      body?.photo_order?.[0] ??
      body?.place_id?.[0] ??
      body?.memory_date?.[0] ??
      body?.description?.[0] ??
      body?.detail ??
      fallback,
  );
}

export const memoriesApi = {
  async list(slug: string, signal: AbortSignal): Promise<MemoryRecord[]> {
    const response = await request(
      endpoint(slug),
      { signal, cache: "no-store" },
      "Saved memories could not be loaded.",
    );
    return response.json();
  },

  async coordinates(slug: string, record: MemoryRecord, signal: AbortSignal) {
    const response = await request(
      endpoint(slug, record.id) + "/coordinates",
      { signal, cache: "no-store" },
      "Unable to load coordinates.",
    );
    const result: Pick<MemoryRecord, "place_id" | "coordinates"> =
      await response.json();
    if (result.place_id !== record.place_id) throw new Error("Place changed.");
    return result.coordinates;
  },

  async cacheCoordinates(
    slug: string,
    record: MemoryRecord,
    point: Coordinates,
  ) {
    await request(
      endpoint(slug, record.id) + "/coordinates",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ place_id: record.place_id, ...point }),
      },
      "Unable to cache coordinates.",
    );
  },

  async save(
    slug: string,
    draft: MemoryDraft,
    memory?: Pick<SavedMemory, "id" | "updatedAt" | "location">,
  ): Promise<MemoryRecord> {
    if (!draft.location)
      throw new Error("Choose a location from the suggestions.");
    const body = new FormData();
    if (memory) body.append("expected_updated_at", memory.updatedAt);
    body.append("place_id", draft.location.placeId);
    if (memory?.location?.placeId !== draft.location.placeId) {
      body.append("coordinates.lat", String(draft.location.lat));
      body.append("coordinates.lng", String(draft.location.lng));
    }
    body.append("memory_date", draft.memoryDate);
    body.append("description", draft.description);
    if (draft.attachments) {
      const order = draft.attachments.map((photo) => {
        if (!("file" in photo)) return photo.id;
        body.append("photos", photo.file);
        return "new";
      });
      body.append("photo_order", JSON.stringify(order));
    }

    // The browser supplies the multipart boundary.
    const response = await request(
      endpoint(slug, memory?.id),
      { method: memory ? "PUT" : "POST", body },
      "Unable to save this memory.",
    );
    return response.json();
  },

  async delete(slug: string, id: string) {
    await request(
      endpoint(slug, id),
      { method: "DELETE" },
      "Unable to delete this memory. Try again.",
    );
  },
};
