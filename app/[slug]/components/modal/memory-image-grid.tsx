"use client";

import { useState } from "react";
import Image from "next/image";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { SavedPhoto } from "@/lib/memory";

export default function MemoryImageGrid({
  attachments,
}: {
  attachments: SavedPhoto[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const index = attachments.findIndex(({ id }) => id === selectedId);
  const selected = attachments[index];
  const count = attachments.length;

  if (!count) return null;

  function move(offset: number) {
    setSelectedId(attachments[(index + offset + count) % count].id);
  }

  return (
    <section aria-label="Photos" className="space-y-2">
      <h3 className="text-xs font-semibold uppercase">Photos</h3>
      <div className="grid grid-cols-3 gap-2">
        {attachments.map((photo, position) => (
          <button
            type="button"
            key={photo.id}
            onClick={() => setSelectedId(photo.id)}
            aria-label={`View photo ${position + 1} of ${count}`}
            className="group relative aspect-square overflow-hidden bg-muted"
          >
            <Image
              src={photo.thumbnailUrl}
              alt=""
              fill
              unoptimized
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </button>
        ))}
      </div>
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        {selected && (
          <DialogContent
            className="max-w-4xl space-y-3 p-4"
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") move(-1);
              if (event.key === "ArrowRight") move(1);
            }}
          >
            <DialogTitle className="pe-10 text-lg" aria-live="polite">
              Photo {index + 1} of {count}
            </DialogTitle>
            <div className="relative h-[min(65dvh,45rem)]">
              <Image
                key={selected.id}
                src={selected.imageUrl}
                alt={selected.name}
                unoptimized
                fill
                className="object-contain"
              />
            </div>
            {count > 1 && (
              <div className="flex justify-between">
                <Button variant="outline" onClick={() => move(-1)}>
                  <CaretLeftIcon /> Previous
                </Button>
                <Button variant="outline" onClick={() => move(1)}>
                  Next <CaretRightIcon />
                </Button>
              </div>
            )}
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
