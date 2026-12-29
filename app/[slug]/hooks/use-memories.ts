"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQueries, useQuery } from "@tanstack/react-query";
import { memoriesApi, type MemoryRecord } from "@/lib/api/memories";
import { resolveAddress, resolveCoordinates } from "@/lib/google-maps";
import type { Coordinates, SavedMemory } from "@/lib/memory";

export const memoryKey = (slug: string) =>
  ["scrapbooks", slug, "memories"] as const;
export const addressKey = (placeId: string) => ["address", placeId] as const;

function accessDenied(error: Error | null) {
  return error && "status" in error && error.status === 403;
}

export function useMemories(apiKey: string, editMode: boolean) {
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
  const places = new Map(records.map((record) => [record.place_id, record]));
  const missing = [...places.values()].filter((record) => !record.coordinates);
  const points = useQueries({
    queries: missing.map((record) => ({
      queryKey: ["coordinates", slug, record.place_id],
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        const cached = await memoriesApi.coordinates(slug, record, signal);
        if (cached) return cached;
        const point = await resolveCoordinates(apiKey, record.place_id);
        if (editMode && !signal.aborted)
          void memoriesApi
            .cacheCoordinates(slug, record, point)
            .catch(() => {});
        return point;
      },
      retry: false,
      staleTime: 60 * 60 * 1000,
    })),
  });
  const byId = new Map(
    missing.map((record, index) => [record.place_id, points[index]]),
  );
  const locationsPending = points.some((point) => point.isPending);
  const ids = [...places.keys()];
  const memories = useQueries({
    queries: ids.map((id) => ({
      queryKey: addressKey(id),
      queryFn: () => resolveAddress(apiKey, id),
      retry: false,
      staleTime: Infinity,
    })),
    combine: (addresses) => {
      const labels = new Map(ids.map((id, index) => [id, addresses[index]]));
      return records.map((record) => {
        const point = byId.get(record.place_id);
        const address = labels.get(record.place_id);
        return toSavedMemory(
          record,
          record.coordinates ?? point?.data,
          address?.data,
          address?.isError || point?.isError,
        );
      });
    },
  });

  return { memories, isPending, locationsPending, error };
}

export type MemoryList = ReturnType<typeof useMemories>;

function toSavedMemory(
  record: MemoryRecord,
  point?: Coordinates,
  address?: string | null,
  failed = false,
): SavedMemory {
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
    location: point
      ? {
          ...point,
          placeId: record.place_id,
          label: address || `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`,
        }
      : null,
    place: address || (failed ? "Location unavailable" : null),
  };
}
