"use client";

import Image from "next/image";
import { memo } from "react";

import { memoryLimits, type SerializedAttachment } from "@/lib/memory";

type MemoryImageGridProps = {
  attachments: SerializedAttachment[];
};

function MemoryImageGrid({ attachments }: MemoryImageGridProps) {
  if (!attachments.length) {
    return <p className="text-sm text-muted-foreground">No images added.</p>;
  }

  return (
    <div className="grid grid-cols-3 gap-1.5 p-1.5">
      {attachments.slice(0, memoryLimits.photos).map((attachment) => (
        <div
          key={attachment.id}
          className="group relative aspect-square overflow-hidden bg-muted"
        >
          <Image
            src={attachment.dataUrl}
            alt=""
            fill
            sizes="(min-width: 768px) 200px, 30vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            unoptimized
          />
        </div>
      ))}
    </div>
  );
}

export default memo(MemoryImageGrid);
