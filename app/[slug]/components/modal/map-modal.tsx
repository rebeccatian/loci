"use client";

import { type ReactNode, useRef, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { SavedMemory } from "@/lib/memory";
import MemoryDetails from "./memory-details";
import MemoryForm from "./memory-form";

type MapModalProps = {
  apiKey: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
} & (
  | { variant: "create"; trigger: ReactNode; memory?: never }
  | { variant: "view"; memory: SavedMemory; onEdited: () => void }
);

export default function MapModal(props: MapModalProps) {
  const { apiKey, memory, open, onOpenChange } = props;
  const [isEditing, setIsEditing] = useState(false);
  const restoreEditFocus = useRef(false);

  function returnToView() {
    restoreEditFocus.current = true;
    setIsEditing(false);
  }

  function closeModal() {
    onOpenChange(false);
  }

  function handleSave() {
    if (props.variant === "create") return closeModal();
    props.onEdited();
    returnToView();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {props.variant === "create" && props.trigger}
      <DialogContent
        keepMounted={props.variant === "create"}
        className="flex max-h-[calc(100vh-2rem)] min-h-0 flex-col md:max-w-2xl!"
      >
        {memory && !isEditing ? (
          <MemoryDetails
            memory={memory}
            onEdit={() => setIsEditing(true)}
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
            memory={memory}
            onSave={handleSave}
            onCancelEdit={returnToView}
            onDeleted={closeModal}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
