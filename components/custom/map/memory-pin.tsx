"use client";

import { memo, useEffect, useRef, useState } from "react";

import { Dialog } from "@/components/ui/dialog";
import {
  type GoogleMapInstance,
  type GoogleMapsEventListener,
  type GoogleMarkerInstance,
} from "@/lib/google-maps";
import MapModal from "./map-modal";
import { type SavedMemory } from "./memory-types";

type MemoryPinProps = {
  apiKey: string;
  map: GoogleMapInstance | null;
  memory: SavedMemory;
};

function MemoryPin({ apiKey, map, memory }: MemoryPinProps) {
  const markerRef = useRef<GoogleMarkerInstance | null>(null);
  const listenerRef = useRef<GoogleMapsEventListener | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!map || !window.google?.maps) {
      return;
    }

    const position = {
      lat: memory.location.lat,
      lng: memory.location.lng,
    };

    if (!markerRef.current) {
      markerRef.current = new window.google.maps.Marker({
        map,
        position,
        title: memory.location.label,
      });
    } else {
      markerRef.current.setMap(map);
      markerRef.current.setPosition(position);
      markerRef.current.setTitle(memory.location.label);
    }

    listenerRef.current?.remove();
    listenerRef.current = markerRef.current.addListener("click", () => {
      setIsOpen(true);
    });

    return () => {
      listenerRef.current?.remove();
    };
  }, [map, memory.location.label, memory.location.lat, memory.location.lng]);

  useEffect(() => {
    return () => {
      listenerRef.current?.remove();
      markerRef.current?.setMap(null);
    };
  }, []);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <MapModal
        apiKey={apiKey}
        variant="view"
        memory={memory}
      />
    </Dialog>
  );
}

export default memo(MemoryPin);
