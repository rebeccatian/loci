"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { memoriesApi } from "@/lib/api/memories";
import type {
  EditableAttachment,
  MemoryDraft,
  SavedMemory,
  SerializedAttachment,
} from "@/lib/memory";

const queryKey = ["memories"] as const;

export function useMemories() {
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => memoriesApi.list(signal),
    staleTime: 60_000,
  });
}

async function updateCollection(
  client: QueryClient,
  change: (items: SavedMemory[]) => SavedMemory[],
) {
  // A pending list response may predate the write. Never seed a partial list.
  await client.cancelQueries({ queryKey });
  if (!client.getQueryData(queryKey)) {
    await client.invalidateQueries({ queryKey });
    return;
  }
  client.setQueryData<SavedMemory[]>(
    queryKey,
    (items) => items && change(items),
  );
}

function serializeAttachment(
  attachment: EditableAttachment,
): Promise<SerializedAttachment> {
  const { file, ...photo } = attachment;
  if (!file) return Promise.resolve(photo);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ ...photo, dataUrl: String(reader.result) });
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function useSaveMemory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, draft }: { id?: string; draft: MemoryDraft }) => {
      const { location, attachments } = draft;
      if (!location) throw new Error("Choose a location from the suggestions.");
      return memoriesApi.save(
        {
          ...draft,
          location,
          attachments: await Promise.all(attachments.map(serializeAttachment)),
        },
        id,
      );
    },
    onSuccess: (saved) =>
      updateCollection(client, (items) =>
        items.some((item) => item.id === saved.id)
          ? items.map((item) => (item.id === saved.id ? saved : item))
          : [...items, saved],
      ),
  });
}

export function useDeleteMemory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: memoriesApi.delete,
    onSuccess: (_, id) =>
      updateCollection(client, (items) =>
        items.filter((item) => item.id !== id),
      ),
  });
}
