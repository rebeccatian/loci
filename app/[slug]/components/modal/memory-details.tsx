import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { SavedMemory } from "@/lib/memory";
import DeleteMemoryButton from "./delete-memory-button";
import MemoryImageGrid from "./memory-image-grid";

type MemoryDetailsProps = {
  memory: SavedMemory;
  editButtonRef: Ref<HTMLButtonElement>;
  onEdit?: () => void;
  onDeleted: () => void;
};

export default function MemoryDetails({
  memory,
  editButtonRef,
  onEdit,
  onDeleted,
}: MemoryDetailsProps) {
  return (
    <>
      <DialogHeader className="flex w-full shrink-0 flex-col items-start justify-between gap-4 pe-12 sm:flex-row">
        <div className="min-w-0">
          <DialogTitle className="wrap-break-word">{memory.place}</DialogTitle>
          <time dateTime={memory.memoryDate}>{memory.memoryDate}</time>
        </div>
        {onEdit && (
          <div className="flex flex-wrap gap-2 sm:shrink-0">
            <Button ref={editButtonRef} variant="outline" onClick={onEdit}>
              Edit Memory
            </Button>
            <DeleteMemoryButton memory={memory} onDeleted={onDeleted} />
          </div>
        )}
      </DialogHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pe-2">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase">Description</p>
          <p className="whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">
            {memory.description || "No description added."}
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase">Images</p>
          <MemoryImageGrid attachments={memory.attachments} />
        </div>
      </div>
    </>
  );
}
