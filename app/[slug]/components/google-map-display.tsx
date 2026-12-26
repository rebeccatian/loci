"use client";

import Image from "next/image";
import { useMemo } from "react";
import { PlusIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useMapCamera, type MapSelection } from "../hooks/use-map-camera";
import type { MappedMemory } from "@/lib/memory";
import type { MemoryList } from "../hooks/use-memories";
import { useGoogleMap } from "../hooks/use-google-map";
import { useMemoryMarkers } from "../hooks/use-memory-markers";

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

  useMemoryMarkers(map, pins, onSelect);
  useMapCamera(map, pins, selection, collection.locationsPending);

  return (
    <section
      className={`relative min-h-0 w-full flex-1 overflow-hidden rounded-sm border bg-muted ${showWelcome ? "border-neutral-500" : "border-border"}`}
    >
      {showWelcome ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center-safe overflow-y-auto bg-black/65 px-2 pt-4 pb-2">
          <div className="pointer-events-none relative z-10 -mb-5 aspect-828/260 w-52 max-w-full shrink-0 sm:-mb-7 sm:w-72">
            <Image
              data-page-image
              className="absolute top-1/2 h-auto w-full -translate-y-1/2 motion-safe:animate-[bunny-bounce_1.6s_ease-in-out_infinite]"
              src="/bunnies.png"
              alt=""
              width={288}
              height={278}
            />
          </div>
          <div className="relative isolate aspect-7/4 w-full max-w-md shrink-0">
            <div className="absolute top-[20%] right-[30%] bottom-[16%] left-[21%] flex flex-col items-center justify-center gap-0.5 bg-white px-1 py-0.5 text-center sm:gap-2 sm:px-6 sm:pt-1 sm:pb-5">
              {editMode ? (
                <DialogTrigger
                  render={
                    <Button
                      variant="ghost"
                      className="min-h-8 px-2 py-1 sm:min-h-10 sm:text-lg italic underline mx-2 rounded-sm"
                    />
                  }
                >
                  Create your first entry
                </DialogTrigger>
              ) : (
                <p className="px-6 text-sm sm:text-base">
                  No entries for this scrapbook yet! And sadly you are in
                  read-only mode.
                </p>
              )}
            </div>
            <Image
              data-page-image
              className="pointer-events-none z-1 object-contain"
              src="/camera.png"
              alt=""
              fill
              sizes="(min-width: 640px) 448px, 100vw"
            />
          </div>
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-x-6 top-6 z-20 flex flex-col items-start gap-3">
        {editMode && !showWelcome && (
          <div className="pointer-events-auto flex items-center gap-4">
            <DialogTrigger
              render={
                <Button
                  size="icon-lg"
                  id="add-memory"
                  className="shrink-0 rounded-full hover:bg-primary/90"
                  aria-label="Add memory"
                >
                  <PlusIcon
                    aria-hidden="true"
                    className="size-6"
                    weight="bold"
                  />
                </Button>
              }
            />
          </div>
        )}
        {visibleError && (
          <div
            role="alert"
            className="pointer-events-auto w-full border border-border bg-background px-4 py-3 text-sm text-foreground shadow-sm"
          >
            {visibleError}
          </div>
        )}
      </div>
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
