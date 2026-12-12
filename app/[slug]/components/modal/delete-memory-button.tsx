"use client";

import { useRef, useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { useMemoriesActions } from "../../memories-context";
import { type SavedMemory } from "./memory-types";

type DeleteMemoryButtonProps = {
  memory: SavedMemory;
  disabled?: boolean;
  onDeleted: () => void;
};

export default function DeleteMemoryButton({ memory, disabled, onDeleted }: DeleteMemoryButtonProps) {
  const { deleteMemory } = useMemoriesActions();
  const [open, setOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  async function handleDelete() {
    if (isDeleting) return;

    setIsDeleting(true);
    setError("");
    try {
      await deleteMemory(memory.id);
      setOpen(false);
      onDeleted();
    } catch {
      setError("Unable to delete this memory. Try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (isDeleting) return;
        setError("");
        setOpen(nextOpen);
      }}
    >
      <AlertDialog.Trigger
        render={<Button variant="outline" className="text-destructive" disabled={disabled} />}
      >
        Delete
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/30" />
        <AlertDialog.Popup
          initialFocus={cancelButtonRef}
          className="border fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 bg-popover p-6 text-popover-foreground shadow-lg"
        >
          <AlertDialog.Title className="font-heading text-2xl">Delete memory?</AlertDialog.Title>
          <AlertDialog.Description className="wrap-break-word text-sm text-muted-foreground">
            This will permanently delete the memory for {memory.place} and its photos.
          </AlertDialog.Description>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="flex-wrap">
            <AlertDialog.Close render={<Button ref={cancelButtonRef} variant="outline" disabled={isDeleting} />}>
              Cancel
            </AlertDialog.Close>
            <Button variant="outline" className="text-destructive" disabled={isDeleting} onClick={handleDelete}>
              {isDeleting ? "Deleting…" : "Delete memory"}
            </Button>
          </DialogFooter>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
