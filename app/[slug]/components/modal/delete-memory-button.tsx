"use client";

import { useRef, useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { useDeleteMemory } from "../../hooks/use-memories";
import { type SavedMemory } from "@/lib/memory";

type DeleteMemoryButtonProps = {
  memory: SavedMemory;
  disabled?: boolean;
  className?: string;
  onDeleted: () => void;
};

export default function DeleteMemoryButton({
  memory,
  disabled,
  className,
  onDeleted,
}: DeleteMemoryButtonProps) {
  const { mutate, isPending: isDeleting, error, reset } = useDeleteMemory();
  const [open, setOpen] = useState(false);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  function handleDelete() {
    if (isDeleting) return;
    mutate(memory.id, { onSuccess: onDeleted });
  }

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (isDeleting) return;
        reset();
        setOpen(nextOpen);
      }}
    >
      <AlertDialog.Trigger
        render={
          <Button
            variant="outline"
            className={
              className ? `${className} text-destructive` : "text-destructive"
            }
            disabled={disabled}
          />
        }
      >
        Delete
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/30" />
        <AlertDialog.Popup
          initialFocus={cancelButtonRef}
          className="border fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 bg-popover p-6 text-popover-foreground shadow-lg"
        >
          <AlertDialog.Title className="font-heading text-2xl">
            Delete memory?
          </AlertDialog.Title>
          <AlertDialog.Description className="wrap-break-word text-sm text-muted-foreground">
            This will permanently delete the memory for {memory.place}
            {memory.attachments.length > 0 && " and its photos"}.
          </AlertDialog.Description>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error.message}
            </p>
          )}
          <DialogFooter className="flex-col sm:flex-row">
            <AlertDialog.Close
              render={
                <Button
                  ref={cancelButtonRef}
                  variant="outline"
                  className="w-full sm:w-auto"
                  disabled={isDeleting}
                />
              }
            >
              Cancel
            </AlertDialog.Close>
            <Button
              variant="outline"
              className="w-full text-destructive sm:w-auto"
              disabled={isDeleting}
              onClick={handleDelete}
            >
              {isDeleting ? "Deleting…" : "Delete memory"}
            </Button>
          </DialogFooter>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
