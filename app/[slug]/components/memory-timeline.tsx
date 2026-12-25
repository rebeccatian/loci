"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Tape } from "@/components/ui/tape";
import type { MemoryList } from "../hooks/use-memories";

type MemoryTimelineProps = {
  collection: MemoryList;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const monthLabel = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function MemoryTimeline({
  collection,
  selectedId,
  onSelect,
}: MemoryTimelineProps) {
  const { memories, isPending, error } = collection;
  const selectedEntry = useRef<HTMLButtonElement>(null);
  const entries = useMemo(
    () =>
      [...memories].sort(
        (a, b) =>
          b.memoryDate.localeCompare(a.memoryDate) ||
          b.createdAt.localeCompare(a.createdAt),
      ),
    [memories],
  );

  useEffect(() => {
    selectedEntry.current?.scrollIntoView({ block: "nearest" });
  }, [selectedId, entries]);

  if (isPending) return <p>Loading entries…</p>;
  if (!entries.length)
    return (
      <Card
        className="border-white"
        contentClassName="border-dotted border bg-white shadow-none"
      >
        {error?.message ?? "Nothing saved yet!"}
      </Card>
    );

  return (
    <ol aria-label="Entries" className="space-y-3 p-1 h-fit">
      {entries.map(
        ({ id, place, memoryDate, description, attachments }, index) => (
          <li key={id}>
            {memoryDate.slice(0, 7) !==
              entries[index - 1]?.memoryDate.slice(0, 7) && (
              <div className="pt-5 pb-3">
                <Card
                  className="relative w-fit border-0 shadow-sm uppercase"
                  contentClassName="bg-amber-50 p-3"
                >
                  <Tape />
                  <h2 className="text-sm">
                    {monthLabel.format(new Date(memoryDate))}
                  </h2>
                </Card>
              </div>
            )}
            <button
              type="button"
              ref={selectedId === id ? selectedEntry : null}
              aria-current={selectedId === id}
              className="block w-full rounded-sm bg-white p-3 text-left shadow-md hover:bg-pink-100 focus-visible:bg-pink-100 aria-current:outline"
              onClick={() => onSelect(id)}
            >
              <span className="flex items-center gap-2 border border-dashed p-3">
                {attachments[0] && (
                  <Image
                    data-page-image
                    src={attachments[0].thumbnailUrl}
                    width={56}
                    height={56}
                    unoptimized
                    alt=""
                    className="size-14 shrink-0 object-cover"
                  />
                )}
                <span className="min-w-0">
                  <span className="block truncate">{place}</span>
                  {description && (
                    <span className="block truncate text-sm text-muted-foreground">
                      {description}
                    </span>
                  )}
                  <time className="text-sm" dateTime={memoryDate}>
                    {memoryDate}
                  </time>
                </span>
              </span>
            </button>
          </li>
        ),
      )}
    </ol>
  );
}
