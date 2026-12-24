import {
  attachmentId,
  type MemoryRequest,
  type SavedMemory,
} from "@/lib/memory";

const endpoint = "/api/memories";

async function request(url: string, options: RequestInit, fallback: string) {
  const response = await fetch(url, options);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(typeof body?.error === "string" ? body.error : fallback);
  }
  return response;
}

function normalize(memory: SavedMemory): SavedMemory {
  return {
    ...memory,
    memoryDate: memory.memoryDate ?? memory.createdAt.slice(0, 10),
    attachments: memory.attachments.map((photo) => ({
      ...photo,
      id: photo.id || attachmentId(photo),
    })),
  };
}

export const memoriesApi = {
  async list(signal: AbortSignal) {
    const response = await request(
      endpoint,
      { signal },
      "Saved memories could not be loaded.",
    );
    const memories: SavedMemory[] = await response.json();
    return memories
      .filter(
        ({ location }) =>
          Number.isFinite(location?.lat) && Number.isFinite(location?.lng),
      )
      .map(normalize);
  },

  async save(data: Omit<MemoryRequest, "variant" | "place">, id?: string) {
    const body: MemoryRequest = {
      ...data,
      place: data.location.label,
      variant: id ? "edit" : "create",
    };
    const response = await request(
      id ? `${endpoint}/${encodeURIComponent(id)}` : endpoint,
      {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
      "Unable to save this memory.",
    );
    return normalize(await response.json());
  },

  async delete(id: string) {
    await request(
      `${endpoint}/${encodeURIComponent(id)}`,
      { method: "DELETE" },
      "Unable to delete this memory. Try again.",
    );
  },
};
