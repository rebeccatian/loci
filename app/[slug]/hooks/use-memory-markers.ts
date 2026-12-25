import { useEffect } from "react";
import type { GoogleMapInstance } from "@/lib/google-maps";
import type { MappedMemory } from "@/lib/memory";

export function useMemoryMarkers(
  map: GoogleMapInstance | null,
  memories: MappedMemory[],
  onSelect: (id: string) => void,
) {
  useEffect(() => {
    const maps = window.google?.maps;
    if (!map || !maps?.marker || memories.length === 0) {
      return;
    }

    const { AdvancedMarkerElement } = maps.marker;
    const removeMarkers = memories.map(({ id, location }) => {
      const position = { lat: location.lat, lng: location.lng };
      const marker = new AdvancedMarkerElement({
        map,
        position,
        title: location.label,
        gmpClickable: true,
      });
      const openMemory = () => onSelect(id);
      marker.addEventListener("gmp-click", openMemory);

      return () => {
        marker.removeEventListener("gmp-click", openMemory);
        marker.map = null;
      };
    });

    return () => {
      removeMarkers.forEach((removeMarker) => removeMarker());
    };
  }, [map, memories, onSelect]);
}
