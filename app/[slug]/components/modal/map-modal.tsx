"use client";

import { type ReactNode, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import DeleteMemoryButton from "./delete-memory-button";
import MemoryForm from "./memory-form";
import MemoryImageGrid from "./memory-image-grid";
import { type SavedMemory } from "./memory-types";

interface MapModalProps {
  apiKey: string;
  variant: "create" | "view";
  memory?: SavedMemory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactNode;
}

const MapModal = ({ apiKey, variant, memory, open, onOpenChange, trigger }: MapModalProps) => {
  const [currentMemory, setCurrentMemory] = useState(memory);
  const [isEditing, setIsEditing] = useState(variant !== "view");
  const restoreEditFocus = useRef(false);

  function returnToView() {
    restoreEditFocus.current = true;
    setIsEditing(false);
  }

  function closeModal() {
    onOpenChange(false);
  }

  function handleSave(savedMemory: SavedMemory) {
    if (!currentMemory) {
      closeModal();
      return;
    }

    setCurrentMemory(savedMemory);
    returnToView();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger}
      <DialogContent
        keepMounted={variant === "create"}
        className="flex max-h-[calc(100vh-2rem)] min-h-0 flex-col md:max-w-2xl!"
      >
        {!isEditing && currentMemory ? (
          <>
            <DialogHeader className="flex w-full shrink-0 flex-col items-start justify-between gap-4 pe-12 sm:flex-row">
              <div className="min-w-0">
                <DialogTitle className="wrap-break-word">{currentMemory.place}</DialogTitle>
                <time dateTime={currentMemory.memoryDate}>{currentMemory.memoryDate}</time>
              </div>
              <div className="flex flex-wrap gap-2 sm:shrink-0">
                <Button
                  ref={(button) => {
                    if (button && restoreEditFocus.current) {
                      restoreEditFocus.current = false;
                      button.focus();
                    }
                  }}
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                >
                  Edit Memory
                </Button>
                <DeleteMemoryButton memory={currentMemory} onDeleted={closeModal} />
              </div>
            </DialogHeader>
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pe-2">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase">Description</p>
                <p className="whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">
                  {currentMemory.description || "No description added."}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase">Images</p>
                <MemoryImageGrid attachments={currentMemory.attachments} />
              </div>
            </div>
          </>
        ) : (
          <MemoryForm
            apiKey={apiKey}
            memory={currentMemory}
            onSave={handleSave}
            onCancelEdit={returnToView}
            onDeleted={closeModal}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default MapModal;
