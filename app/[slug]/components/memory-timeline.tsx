"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef } from "react";
import { useMemories } from "../hooks/use-memories";

type MemoryTimelineProps = {
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const monthLabel = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function MemoryTimeline({
  selectedId,
  onSelect,
}: MemoryTimelineProps) {
  const { data: memories = [], isPending, error } = useMemories();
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
  if (!entries.length) return <p>{error?.message ?? "No entries yet."}</p>;

  return (
    <ol aria-label="Entries" className="space-y-3 p-1">
      {entries.map(({ id, place, memoryDate, attachments }, index) => (
        <li key={id}>
          {memoryDate.slice(0, 7) !==
            entries[index - 1]?.memoryDate.slice(0, 7) && (
            <h2 className="mb-2 font-semibold">
              {monthLabel.format(new Date(memoryDate))}
            </h2>
          )}
          <button
            type="button"
            ref={selectedId === id ? selectedEntry : null}
            aria-current={selectedId === id}
            className="flex w-full gap-3 text-left aria-current:outline"
            onClick={() => onSelect(id)}
          >
            {attachments[0] && (
              <Image
                src={attachments[0].dataUrl}
                alt=""
                width={56}
                height={56}
                className="size-14 shrink-0 object-cover"
                unoptimized
              />
            )}
            <span className="min-w-0">
              <span className="block truncate">{place}</span>
              <time className="text-sm" dateTime={memoryDate}>
                {memoryDate}
              </time>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
