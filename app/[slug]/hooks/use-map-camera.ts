import { useEffect } from "react";
import type { GoogleMapInstance } from "@/lib/google-maps";
import type { MappedMemory } from "@/lib/memory";

export type MapSelection = { id: string; zoom?: number };

export function useMapCamera(
  map: GoogleMapInstance | null,
  memories: MappedMemory[],
  selection: MapSelection | null,
) {
  useEffect(() => {
    const maps = window.google?.maps;
    if (!map || !maps || !memories.length) return;

    if (memories.length === 1) {
      const { lat, lng } = memories[0].location;
      map.setCenter({ lat, lng });
      map.setZoom(13);
    } else {
      const bounds = new maps.LatLngBounds();
      for (const {
        location: { lat, lng },
      } of memories)
        bounds.extend({ lat, lng });
      map.fitBounds(bounds, 72);
    }
  }, [map, memories]);

  useEffect(() => {
    if (!map || !selection) return;
    const memory = memories.find(({ id }) => id === selection.id);
    if (!memory) return;

    const { lat, lng } = memory.location;
    map.setCenter({ lat, lng });
    if (selection.zoom !== undefined) map.setZoom(selection.zoom);
  }, [map, memories, selection]);
}
