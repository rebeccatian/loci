"use client";

import { useEffect, useRef, useState } from "react";
import { PlusIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { FieldLabel as Label } from "@/components/ui/field";
import { DialogTrigger } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import MapModal from "./modal/map-modal";
import { useMemoriesState } from "../memories-context";
import { type GoogleMapInstance, loadGoogleMaps } from "@/lib/google-maps";

type GoogleMapDisplayProps = {
  apiKey: string;
  mapId: string;
};

const defaultCenter = { lat: 40.7128, lng: -74.006 };

export default function GoogleMapDisplay({ apiKey, mapId }: GoogleMapDisplayProps) {
  const {
    memories,
    isLoadingMemories,
    memoriesError,
    lastSavedMemory,
  } = useMemoriesState();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<GoogleMapInstance | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const visibleError = apiKey ? (error ?? memoriesError) : "Google Maps API key is missing.";
  const isInitialLoading = !visibleError && (!map || isLoadingMemories);
  const showWelcome = !isInitialLoading && memories.length === 0;
  const selectedMemory = memories.find((memory) => memory.id === selectedMemoryId);

  useEffect(() => {
    let isMounted = true;

    if (!apiKey) {
      return;
    }

    loadGoogleMaps(apiKey)
      .then(() => {
        if (!isMounted || !mapContainerRef.current) {
          return;
        }

        const maps = window.google?.maps;
        if (!maps?.marker?.AdvancedMarkerElement) {
          throw new Error("Google Maps markers could not be loaded.");
        }

        const nextMap = new maps.Map(mapContainerRef.current, {
          center: defaultCenter,
          mapId,
          zoom: 12,
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        setMap(nextMap);
      })
      .catch((loadError: Error) => {
        if (isMounted) {
          setError(loadError.message);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [apiKey, mapId]);

  useEffect(() => {
    const maps = window.google?.maps;
    if (!map || !maps?.marker || memories.length === 0) {
      return;
    }

    const { AdvancedMarkerElement } = maps.marker;
    const bounds = new maps.LatLngBounds();
    const removeMarkers = memories.map(({ id, location }) => {
      const position = { lat: location.lat, lng: location.lng };
      bounds.extend(position);
      const marker = new AdvancedMarkerElement({
        map,
        position,
        title: location.label,
        gmpClickable: true,
      });
      const openMemory = () => setSelectedMemoryId(id);
      marker.addEventListener("gmp-click", openMemory);

      return () => {
        marker.removeEventListener("gmp-click", openMemory);
        marker.map = null;
      };
    });

    if (memories.length === 1) {
      const { lat, lng } = memories[0].location;
      map.setCenter({ lat, lng });
      map.setZoom(13);
    } else {
      map.fitBounds(bounds, 72);
    }

    return () => {
      removeMarkers.forEach((removeMarker) => removeMarker());
    };
  }, [map, memories]);

  useEffect(() => {
    if (map && lastSavedMemory) {
      const { lat, lng } = lastSavedMemory.location;
      map.setCenter({ lat, lng });
      map.setZoom(13);
    }
  }, [map, lastSavedMemory]);

  return (
    <section className={`relative min-h-0 w-full flex-1 overflow-hidden border bg-muted ${showWelcome ? "border-neutral-500" : "border-border"}`}>
      {showWelcome ? (
        <div className="absolute inset-0 z-10 flex bg-black/65 px-4 text-white">
          <p className="mx-auto self-center text-center font-heading lg:text-2xl">
            Welcome to your digital book of memories.
          </p>
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-x-6 top-6 z-20 flex flex-col items-start gap-3">
        <MapModal
          apiKey={apiKey}
          variant="create"
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          trigger={
            <div className="pointer-events-auto flex items-center gap-4">
              <DialogTrigger
                render={
                  <Button
                    size="icon-lg"
                    id="add-memory"
                    className="shrink-0 rounded-full hover:bg-primary/90"
                    aria-label={showWelcome ? undefined : "Add memory"}
                  >
                    <PlusIcon aria-hidden="true" className="size-6" weight="bold" />
                  </Button>
                }
              />
              {showWelcome && <Label htmlFor="add-memory" className="text-white">Create your first entry</Label>}
            </div>
          }
        />
        {visibleError && (
          <div role="alert" className="pointer-events-auto w-full border border-border bg-background px-4 py-3 text-sm text-foreground shadow-sm">
            {visibleError}
          </div>
        )}
      </div>
      {selectedMemory && (
        <MapModal
          key={selectedMemory.id}
          apiKey={apiKey}
          variant="view"
          memory={selectedMemory}
          open
          onOpenChange={(open) => {
            if (!open) setSelectedMemoryId(null);
          }}
        />
      )}
      <div
        ref={mapContainerRef}
        className="absolute inset-0 z-0"
        aria-label="Memory map"
        inert={showWelcome || isInitialLoading}
      />
      {isInitialLoading ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background text-foreground">
          <Spinner aria-label="Loading memory map" className="size-8" />
        </div>
      ) : null}
    </section>
  );
}
