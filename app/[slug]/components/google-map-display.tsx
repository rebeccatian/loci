"use client";

import { useMemo } from "react";
import MapOverlay from "./map-overlay";
import { Spinner } from "@/components/ui/spinner";
import { useMapCamera, type MapSelection } from "../hooks/use-map-camera";
import type { MappedMemory } from "@/lib/memory";
import type { MemoryList } from "../hooks/use-memories";
import { useGoogleMap } from "../hooks/use-google-map";
import MemoryMarker from "./memory-marker";

type GoogleMapDisplayProps = {
  onReady: () => void;
  collection: MemoryList;
  apiKey: string;
  mapId: string;
  editMode: boolean;
  selection: MapSelection | null;
  onSelect: (id: string) => void;
};

export default function GoogleMapDisplay({
  onReady,
  collection,
  apiKey,
  mapId,
  editMode,
  selection,
  onSelect,
}: GoogleMapDisplayProps) {
  const { memories, isPending, error } = collection;
  const pins = useMemo(
    () =>
      memories.filter(
        (memory): memory is MappedMemory => memory.location !== null,
      ),
    [memories],
  );
  const {
    mapContainerRef,
    map,
    error: mapError,
  } = useGoogleMap(apiKey, mapId, onReady);
  const visibleError = mapError ?? error?.message;
  const isInitialLoading = !visibleError && (!map || isPending);
  const showWelcome =
    !isInitialLoading && !visibleError && memories.length === 0;

  useMapCamera(map, pins, selection, collection.locationsPending);

  return (
    <section
      className={`relative min-h-0 w-full flex-1 overflow-hidden rounded-sm border bg-muted ${showWelcome ? "border-neutral-500" : "border-border"}`}
    >
      <MapOverlay
        editMode={editMode}
        showWelcome={showWelcome}
        error={visibleError}
      />
      <div
        ref={mapContainerRef}
        className="absolute inset-0 z-0"
        aria-label="Memory map"
        inert={showWelcome || isInitialLoading}
      />
      {map &&
        pins.map(({ id, location, place, memoryDate }) => (
          <MemoryMarker
            key={id}
            map={map}
            id={id}
            location={location}
            title={place ?? `Memory from ${memoryDate}`}
            onSelect={onSelect}
          />
        ))}
      {isInitialLoading ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background text-foreground">
          <Spinner aria-label="Loading memory map" className="size-8" />
        </div>
      ) : null}
    </section>
  );
}
