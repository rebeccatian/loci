"use client";

import { useState } from "react";
import { PlusIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { FieldLabel as Label } from "@/components/ui/field";
import { DialogTrigger } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useMapCamera, type MapSelection } from "../hooks/use-map-camera";
import MapModal from "./modal/map-modal";
import { useMemories } from "../hooks/use-memories";
import { useGoogleMap } from "../hooks/use-google-map";
import { useMemoryMarkers } from "../hooks/use-memory-markers";

type GoogleMapDisplayProps = {
  apiKey: string;
  mapId: string;
  editMode: boolean;
  selection: MapSelection | null;
  onSelect: (id: string) => void;
};

export default function GoogleMapDisplay({
  apiKey,
  mapId,
  editMode,
  selection,
  onSelect,
}: GoogleMapDisplayProps) {
  const { data: memories = [], isPending, error } = useMemories();
  const { mapContainerRef, map, error: mapError } = useGoogleMap(apiKey, mapId);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const visibleError = mapError ?? error?.message;
  const isInitialLoading = !visibleError && (!map || isPending);
  const showWelcome = !isInitialLoading && !error && memories.length === 0;

  useMemoryMarkers(map, memories, onSelect);
  useMapCamera(map, memories, selection);

  return (
    <section
      className={`relative min-h-0 w-full flex-1 overflow-hidden border bg-muted ${showWelcome ? "border-neutral-500" : "border-border"}`}
    >
      {showWelcome ? (
        <div className="absolute inset-0 z-10 flex bg-black/65 px-4 text-white">
          <p className="mx-auto self-center text-center font-heading lg:text-2xl">
            Welcome to your digital book of memories.
          </p>
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-x-6 top-6 z-20 flex flex-col items-start gap-3">
        {editMode && (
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
                      <PlusIcon
                        aria-hidden="true"
                        className="size-6"
                        weight="bold"
                      />
                    </Button>
                  }
                />
                {showWelcome && (
                  <Label htmlFor="add-memory" className="text-white">
                    Create your first entry
                  </Label>
                )}
              </div>
            }
          />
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
