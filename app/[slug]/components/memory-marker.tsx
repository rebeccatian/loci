import { useEffect } from "react";
import type { GoogleMapInstance } from "@/lib/google-maps";
import type { MemoryLocation } from "@/lib/memory";

type MemoryMarkerProps = {
  map: GoogleMapInstance;
  id: string;
  location: MemoryLocation;
  title: string;
  onSelect: (id: string) => void;
};

export default function MemoryMarker({
  map,
  id,
  location,
  title,
  onSelect,
}: MemoryMarkerProps) {
  const { lat, lng } = location;

  useEffect(() => {
    const markers = window.google?.maps.marker;
    if (!markers) return;

    const marker = new markers.AdvancedMarkerElement({
      map,
      position: { lat, lng },
      title,
      gmpClickable: true,
    });
    const openMemory = () => onSelect(id);
    marker.addEventListener("gmp-click", openMemory);

    return () => {
      marker.removeEventListener("gmp-click", openMemory);
      marker.map = null;
    };
  }, [map, id, lat, lng, title, onSelect]);

  return null;
}
