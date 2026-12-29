import { useParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { memoriesApi, type MemoryRecord } from "@/lib/api/memories";
import type { MemoryDraft, SavedMemory } from "@/lib/memory";
import { memoryKey, addressKey } from "./use-memories";

function useCollection() {
  const { slug } = useParams<{ slug: string }>();
  const client = useQueryClient();
  const queryKey = memoryKey(slug);

  async function update(change: (items: MemoryRecord[]) => MemoryRecord[]) {
    await client.cancelQueries({ queryKey });
    if (!client.getQueryData(queryKey)) {
      await client.invalidateQueries({ queryKey });
      return;
    }
    client.setQueryData<MemoryRecord[]>(
      queryKey,
      (items) => items && change(items),
    );
  }

  return { slug, client, update };
}

export function useSaveMemory() {
  const { slug, client, update } = useCollection();
  return useMutation({
    gcTime: 0,
    mutationFn: ({
      memory,
      draft,
    }: {
      memory?: SavedMemory;
      draft: MemoryDraft;
    }) => memoriesApi.save(slug, draft, memory),
    onError: (error) => {
      if ("status" in error && error.status === 409)
        return client.invalidateQueries({ queryKey: memoryKey(slug) });
    },
    onSuccess: (saved, { draft, memory }) => {
      if (draft.location && draft.location !== memory?.location)
        client.setQueryData(addressKey(saved.place_id), draft.location.label);
      return update((items) => [
        saved,
        ...items.filter((item) => item.id !== saved.id),
      ]);
    },
  });
}

export function useDeleteMemory() {
  const { slug, update } = useCollection();
  return useMutation({
    mutationFn: (id: string) => memoriesApi.delete(slug, id),
    onSuccess: (_, id) =>
      update((items) => items.filter((item) => item.id !== id)),
  });
}
