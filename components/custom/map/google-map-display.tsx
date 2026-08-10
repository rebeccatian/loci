"use client";

import { useEffect, useRef, useState } from "react";
import { PlusIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import MapModal from "./map-modal";
import MemoryPin from "./memory-pin";
import { type SavedMemory } from "./memory-types";
import { type GoogleMapInstance, loadGoogleMaps } from "@/lib/google-maps";

type GoogleMapDisplayProps = {
  isFirstEntry?: boolean;
  apiKey: string;
};

const defaultCenter = { lat: 40.7128, lng: -74.006 };

function isMappableMemory(memory: SavedMemory) {
  return (
    memory.location &&
    Number.isFinite(memory.location.lat) &&
    Number.isFinite(memory.location.lng)
  );
}

function normalizeMemory(memory: SavedMemory) {
  return {
    ...memory,
    attachments: memory.attachments.map((attachment) => ({
      ...attachment,
      id:
        attachment.id ||
        `${attachment.name}-${attachment.lastModified}-${attachment.size}`,
    })),
  };
}

export default function GoogleMapDisplay({ apiKey, isFirstEntry }: GoogleMapDisplayProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GoogleMapInstance | null>(null);
  const [map, setMap] = useState<GoogleMapInstance | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [memories, setMemories] = useState<SavedMemory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingMemories, setIsLoadingMemories] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);
  const visibleError = apiKey ? error : "Google Maps API key is missing.";
  const hasEntries = !isFirstEntry || memories.length > 0;
  const isInitialLoading = !visibleError && (!isLoaded || isLoadingMemories);

  useEffect(() => {
    let isMounted = true;

    fetch("/api/memories")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Saved memories could not be loaded.");
        }

        return response.json() as Promise<SavedMemory[]>;
      })
      .then((savedMemories) => {
        if (!isMounted) {
          return;
        }

        setMemories(savedMemories.map(normalizeMemory).filter(isMappableMemory));
      })
      .catch((loadError: Error) => {
        if (isMounted) {
          setError(loadError.message);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingMemories(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    if (!apiKey) {
      return;
    }

    loadGoogleMaps(apiKey)
      .then(() => {
        if (!isMounted || !mapContainerRef.current || !window.google?.maps) {
          return;
        }

        const nextMap = new window.google.maps.Map(mapContainerRef.current, {
          center: defaultCenter,
          zoom: 12,
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        mapRef.current = nextMap;
        setMap(nextMap);
        setIsLoaded(true);
      })
      .catch((loadError: Error) => {
        if (isMounted) {
          setError(loadError.message);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [apiKey]);

  useEffect(() => {
    if (!map || !window.google?.maps || !memories.length) {
      return;
    }

    if (memories.length === 1) {
      map.setCenter({
        lat: memories[0].location.lat,
        lng: memories[0].location.lng,
      });
      map.setZoom(13);
      return;
    }

    const bounds = new window.google.maps.LatLngBounds();

    memories.forEach((memory) => {
      bounds.extend({
        lat: memory.location.lat,
        lng: memory.location.lng,
      });
    });

    map.fitBounds(bounds, 72);
  }, [map, memories]);

  const handleMemorySaved = (memory: SavedMemory) => {
    setMemories((currentMemories) => {
      const existingMemoryIndex = currentMemories.findIndex(
        (currentMemory) => currentMemory.id === memory.id
      );

      if (existingMemoryIndex === -1) {
        return [...currentMemories, memory];
      }

      return currentMemories.map((currentMemory) =>
        currentMemory.id === memory.id ? memory : currentMemory
      );
    });
    setIsDialogOpen(false);

    const position = {
      lat: memory.location.lat,
      lng: memory.location.lng,
    };

    mapRef.current?.setCenter(position);
    mapRef.current?.setZoom(13);
  };

  return (
    <section className="relative h-[calc(100vh-10rem)] max-h-160 min-h-96 w-full overflow-hidden border border-border bg-muted">
      {!isInitialLoading && !hasEntries ? (
        <div className="absolute h-full w-full opacity-90 z-10 bg-background flex font-sans px-4">
          <p className="block font-heading self-center justify-center lg:text-2xl text-foreground mx-auto animate-in">
            Welcome to your digital book of memories.
          </p>
        </div>
      ) : null}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <div className="flex absolute top-6 left-6 z-20 gap-4">
          <DialogTrigger
            render={
              <Button
                size="icon-lg"
                id="add-memory"
                className="size-14 rounded-full border-border bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring/40"
                aria-label="Add memory"
              >
                <PlusIcon className="size-6" weight="bold" />
              </Button>
            }
          />
          {
            !hasEntries && <Label htmlFor="add-memory">Create your first entry</Label>
          }
        </div>
        <MapModal apiKey={apiKey} variant="create" onSaved={handleMemorySaved}/>
      </Dialog>
      {memories.map((memory) => (
        <MemoryPin
          key={memory.id}
          apiKey={apiKey}
          map={map}
          memory={memory}
          onSaved={handleMemorySaved}
        />
      ))}
      <div ref={mapContainerRef} className="absolute inset-0" aria-label="Memory map" />
      {isInitialLoading ? (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-background text-foreground">
          <Spinner className="size-8" />
        </div>
      ) : null}
      {visibleError ? (
        <div className="absolute inset-x-4 top-4 border border-border bg-background px-4 py-3 text-sm text-foreground shadow-sm">
          {visibleError}
        </div>
      ) : null}
    </section>
  );
}
