"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { memoriesApi, type MemoryRecord } from "@/lib/api/memories";
import { resolvePlace } from "@/lib/google-maps";
import type { MemoryDraft, SavedMemory } from "@/lib/memory";

const memoryKey = (slug: string) => ["scrapbooks", slug, "memories"] as const;
const placeKey = (placeId: string) => ["place", placeId] as const;

function accessDenied(error: Error | null) {
  return error && "status" in error && error.status === 403;
}

export function useMemories(apiKey: string) {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data, isPending, error } = useQuery({
    queryKey: memoryKey(slug),
    queryFn: ({ signal }) => memoriesApi.list(slug, signal),
    retry: (count, error) => !accessDenied(error) && count < 1,
    refetchOnWindowFocus: "always",
  });

  useEffect(() => {
    if (accessDenied(error)) router.refresh();
  }, [error, router]);

  const records = accessDenied(error) ? [] : (data ?? []);
  const placeIds = [...new Set(records.map((record) => record.place_id))];
  const { memories, locationsPending } = useQueries({
    queries: placeIds.map((id) => ({
      queryKey: placeKey(id),
      queryFn: () => resolvePlace(apiKey, id),
      staleTime: 60 * 60 * 1000,
      retry: false,
    })),
    combine: (places) => {
      const byId = new Map(placeIds.map((id, index) => [id, places[index]]));
      const memories: SavedMemory[] = records.map((record) => {
        const place = byId.get(record.place_id);
        const fallback = place?.isError
          ? "Location unavailable"
          : "Loading location…";
        return {
          id: record.id,
          attachments: record.photos.map((photo) => ({
            id: photo.id,
            name: photo.original_filename,
            imageUrl: photo.image_url,
            thumbnailUrl: photo.thumbnail_url,
          })),
          memoryDate: record.memory_date,
          description: record.description,
          createdAt: record.created_at,
          updatedAt: record.updated_at,
          location: place?.data ?? null,
          place: place?.data?.label ?? fallback,
        };
      });
      return {
        memories,
        locationsPending: places.some((place) => place.isPending),
      };
    },
  });

  return { memories, isPending, locationsPending, error };
}

export type MemoryList = ReturnType<typeof useMemories>;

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
    onSuccess: (saved, { draft }) => {
      // Autocomplete already fetched this place. Reuse it for the new pin.
      if (draft.location)
        client.setQueryData(placeKey(saved.place_id), draft.location);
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
