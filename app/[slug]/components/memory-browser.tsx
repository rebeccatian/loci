"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { useMemories } from "../hooks/use-memories";
import type { MapSelection } from "../hooks/use-map-camera";
import GoogleMapDisplay from "./google-map-display";
import MemoryTimeline from "./memory-timeline";
import MapModal from "./modal/map-modal";

type MemoryBrowserProps = {
  apiKey: string;
  mapId: string;
  editMode: boolean;
};

export default function MemoryBrowser({
  apiKey,
  mapId,
  editMode,
}: MemoryBrowserProps) {
  const { data: memories = [] } = useMemories();
  const [view, setView] = useState("Map");
  const [selection, setSelection] = useState<MapSelection | null>(null);
  const selectedId = selection?.id ?? null;
  const selectMemory = useCallback((id: string) => setSelection({ id }), []);
  const selectedMemory = memories.find((memory) => memory.id === selectedId);

  return (
    <>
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
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 gap-4 md:grid-cols-[1fr_2fr]">
        <div
          className={`col-start-1 row-start-1 overflow-y-auto ${view === "Map" ? "max-md:invisible" : ""}`}
        >
          <MemoryTimeline selectedId={selectedId} onSelect={selectMemory} />
        </div>
        <div
          className={`col-start-1 row-start-1 flex min-w-0 md:col-start-2 ${view === "Entries" ? "max-md:invisible" : ""}`}
        >
          <GoogleMapDisplay
            apiKey={apiKey}
            mapId={mapId}
            editMode={editMode}
            selection={selection}
            onSelect={selectMemory}
          />
        </div>
      </div>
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
    </>
  );
}
