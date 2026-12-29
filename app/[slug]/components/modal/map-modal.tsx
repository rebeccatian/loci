"use client";

import { type ReactNode, useRef, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { MemoryDraft, SavedMemory } from "@/lib/memory";
import { useSaveMemory } from "../../hooks/use-memory-mutations";
import MemoryDetails from "./memory-details";
import MemoryForm from "./memory-form";

type MapModalProps = {
  apiKey: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & (
  | { variant: "create"; trigger: ReactNode; memory?: never }
  | {
      variant: "view";
      editMode: boolean;
      memory: SavedMemory;
      onEdited: () => void;
    }
);

export default function MapModal(props: MapModalProps) {
  const { apiKey, memory, open, onOpenChange } = props;
  const [editing, setEditing] = useState<SavedMemory | null>(null);
  const save = useSaveMemory();
  const [formKey, setFormKey] = useState(0);
  const restoreEditFocus = useRef(false);

  function returnToView() {
    restoreEditFocus.current = true;
    save.reset();
    setEditing(null);
  }

  function closeModal() {
    onOpenChange(false);
  }

  function handleSave(draft: MemoryDraft) {
    save.mutate(
      { memory: editing ?? undefined, draft },
      {
        onSuccess: () => {
          if (props.variant === "create") {
            save.reset();
            setFormKey((key) => key + 1);
            closeModal();
          } else {
            props.onEdited();
            returnToView();
          }
        },
      },
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!save.isPending) onOpenChange(next);
      }}
    >
      {props.variant === "create" && props.trigger}
      <DialogContent
        keepMounted={props.variant === "create"}
        className="flex max-h-[calc(100vh-2rem)] min-h-0 flex-col md:max-w-2xl"
      >
        {memory && (!props.editMode || !editing) ? (
          <MemoryDetails
            memory={memory}
            onEdit={props.editMode ? () => setEditing(memory) : undefined}
            onDeleted={closeModal}
            editButtonRef={(button) => {
              if (button && restoreEditFocus.current) {
                restoreEditFocus.current = false;
                button.focus();
              }
            }}
          />
        ) : (
          <MemoryForm
            apiKey={apiKey}
            memory={editing ?? undefined}
            key={formKey}
            isSaving={save.isPending}
            error={save.error}
            onClearError={save.reset}
            onSave={handleSave}
            onCancelEdit={returnToView}
            onDeleted={closeModal}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
