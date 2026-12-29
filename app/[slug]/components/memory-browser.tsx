"use client";

import { useCallback, useState, type ReactNode } from "react";
import MemoryLayout from "./memory-layout";
import PageReveal from "@/app/page-reveal";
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
  const [mapReady, setMapReady] = useState(false);
  const onMapReady = useCallback(() => setMapReady(true), []);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selection, setSelection] = useState<MapSelection | null>(null);
  const selectedId = selection?.id ?? null;
  const collection = useMemories(apiKey, editMode);
  const selectMemory = useCallback((id: string) => setSelection({ id }), []);
  const selectedMemory = collection.memories.find(
    (memory) => memory.id === selectedId,
  );

  const views = (
    <MemoryLayout
      editMode={editMode}
      hasEntries={collection.memories.length > 0}
      timeline={
        <MemoryTimeline
          collection={collection}
          selectedId={selectedId}
          onSelect={selectMemory}
        />
      }
      map={
        <GoogleMapDisplay
          onReady={onMapReady}
          collection={collection}
          apiKey={apiKey}
          mapId={mapId}
          editMode={editMode}
          selection={selection}
          onSelect={selectMemory}
        />
      }
    />
  );

  return (
    <PageReveal
      ready={mapReady && !collection.isPending && !collection.locationsPending}
    >
      {children}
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
