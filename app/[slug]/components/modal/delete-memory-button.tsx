"use client";

import { useRef, useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDeleteMemory } from "../../hooks/use-memory-mutations";
import { type SavedMemory } from "@/lib/memory";

type DeleteMemoryButtonProps = {
  memory: SavedMemory;
  disabled?: boolean;
  onDeleted: () => void;
};

export default function DeleteMemoryButton({
  memory,
  disabled,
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
            className="text-destructive"
            disabled={disabled}
          />
        }
      >
        Delete
      </AlertDialog.Trigger>
      <DialogContent
        initialFocus={cancelButtonRef}
        showCloseButton={false}
        className="border"
      >
        <DialogTitle>Delete memory?</DialogTitle>
        <AlertDialog.Description className="wrap-break-word text-sm text-muted-foreground">
          This will permanently delete the memory for{" "}
          {memory.place ?? memory.memoryDate}
          {memory.attachments.length > 0 && " and its photos"}.
        </AlertDialog.Description>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
        )}
        <DialogFooter className="flex-wrap">
          <AlertDialog.Close
            render={
              <Button
                ref={cancelButtonRef}
                variant="outline"
                disabled={isDeleting}
              />
            }
          >
            Cancel
          </AlertDialog.Close>
          <Button
            variant="outline"
            className="text-destructive"
            disabled={isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? "Deleting…" : "Delete memory"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </AlertDialog.Root>
  );
}
