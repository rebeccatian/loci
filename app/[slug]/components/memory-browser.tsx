"use client";

import { useCallback, useState, type ReactNode } from "react";
import Image from "next/image";
import hangingStars from "@/public/hanging-stars.png";
import { PlusIcon } from "@phosphor-icons/react";
import { DialogTrigger } from "@/components/ui/dialog";
import PageReveal from "@/app/page-reveal";
import { Button } from "@/components/ui/button";
import { useMemories } from "../hooks/use-memories";
import type { MapSelection } from "../hooks/use-map-camera";
import GoogleMapDisplay from "./google-map-display";
import MemoryTimeline from "./memory-timeline";
import MapModal from "./modal/map-modal";

type MemoryBrowserProps = {
  children: ReactNode;
  apiKey: string;
  mapId: string;
  editMode: boolean;
};

export default function MemoryBrowser({
  children,
  apiKey,
  mapId,
  editMode,
}: MemoryBrowserProps) {
  const collection = useMemories(apiKey);
  const [mapReady, setMapReady] = useState(false);
  const onMapReady = useCallback(() => setMapReady(true), []);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [view, setView] = useState("Map");
  const [selection, setSelection] = useState<MapSelection | null>(null);
  const selectedId = selection?.id ?? null;
  const selectMemory = useCallback((id: string) => setSelection({ id }), []);
  const selectedMemory = collection.memories.find(
    (memory) => memory.id === selectedId,
  );

  const views = (
    <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 gap-4 md:grid-cols-[1fr_2fr]">
      <div
        className={`col-start-1 row-start-1 h-fit max-h-full min-w-0 overflow-y-auto ${view === "Map" ? "max-md:invisible" : ""}`}
      >
        <div className="bg-[url('/blue-plaid.jpg')] bg-size-[250px_auto] bg-center p-4 pb-8 md:bg-size-[368px_auto]">
          <MemoryTimeline
            collection={collection}
            selectedId={selectedId}
            onSelect={selectMemory}
          />
          {editMode && (
            <DialogTrigger
              render={
                <Button
                  variant="link"
                  className="mb-3 w-full md:hidden mt-12 border bg-white"
                />
              }
            >
              <PlusIcon aria-hidden="true" weight="bold" />
              {collection.memories.length
                ? "Add more entries"
                : "Create your first entry"}
            </DialogTrigger>
          )}
        </div>
        <Image
          data-page-image
          className="pointer-events-none relative mx-auto -mt-10 w-[150px] h-auto -z-10"
          src={hangingStars}
          alt=""
          sizes="150px"
        />
      </div>
      <div
        className={`relative col-start-1 row-start-1 flex min-w-0 rounded-md bg-[url('/pink-and-green-plaid.jpg')] bg-size-[368px_auto] bg-center p-4 md:col-start-2 md:p-8 ${view === "Entries" ? "max-md:invisible" : ""}`}
      >
        <GoogleMapDisplay
          onReady={onMapReady}
          collection={collection}
          apiKey={apiKey}
          mapId={mapId}
          editMode={editMode}
          selection={selection}
          onSelect={selectMemory}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 z-1 border-18 border-transparent [border-image:url('/lace-border.png')_114_104_round] md:inset-3"
        />
        <Image
          data-page-image
          className="pointer-events-none absolute -top-5 -left-5 z-20 h-auto w-24 md:w-32"
          src="/dragon-fly.png"
          alt=""
          width={128}
          height={115}
        />
      </div>
    </div>
  );

  return (
    <PageReveal
      ready={mapReady && !collection.isPending && !collection.locationsPending}
    >
      {children}
      <div className="flex gap-2 md:hidden">
        {["Map", "Entries"].map((name) => (
          <Button
            key={name}
            variant={view === name ? "default" : "outline"}
            aria-pressed={view === name}
            onClick={() => setView(name)}
          >
            {name}
          </Button>
        ))}
      </div>
      {editMode ? (
        <MapModal
          apiKey={apiKey}
          variant="create"
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          trigger={views}
        />
      ) : (
        views
      )}
      {selectedMemory && (
        <MapModal
          key={selectedMemory.id}
          apiKey={apiKey}
          variant="view"
          editMode={editMode}
          onEdited={() => setSelection({ id: selectedMemory.id, zoom: 13 })}
          memory={selectedMemory}
          open
          onOpenChange={(open) => {
            if (!open) setSelection(null);
          }}
        />
      )}
    </PageReveal>
  );
}
