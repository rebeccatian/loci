"use client";

import { type ComponentProps, useCallback, useRef, useState } from "react";

import { DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel, FieldDescription } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import PlaceAutocompleteInput from "../inputs/places-autocomplete";
import { Textarea } from "@/components/ui/field";
import MemoryUploadDropzone from "./memory-upload-dropzone";
import MemoryImageGrid from "./memory-image-grid";
import { useMemoriesActions } from "./memories-context";
import {
  type EditableAttachment,
  type MemoryLocation,
  type SavedMemory,
  type SerializedAttachment,
} from "./memory-types";

interface MapModalProps {
  apiKey: string;
  variant: "create" | "edit" | "view";
  memory?: SavedMemory;
  onClose?: () => void;
}

type FormSubmitHandler = NonNullable<ComponentProps<"form">["onSubmit"]>;
const descriptionMaxLength = 250;

async function serializeAttachment(attachment: EditableAttachment) {
  const { file } = attachment;

  if (!file) {
    return attachment;
  }

  return new Promise<SerializedAttachment>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve({
        id: attachment.id,
        name: attachment.name,
        type: attachment.type,
        size: attachment.size,
        lastModified: attachment.lastModified,
        dataUrl: typeof reader.result === "string" ? reader.result : "",
      });
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

const MapModal = ({ apiKey, variant, memory, onClose }: MapModalProps) => {
  const { createMemory, updateMemory, isSavingMemory } = useMemoriesActions();
  const isExistingMemory = Boolean(memory);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const [currentMemory, setCurrentMemory] = useState(memory);
  const [isEditing, setIsEditing] = useState(variant !== "view");
  const [place, setPlace] = useState(currentMemory?.place ?? "");
  const [location, setLocation] = useState<MemoryLocation | null>(currentMemory?.location ?? null);
  const [isPlaceValid, setIsPlaceValid] = useState(Boolean(currentMemory?.location));
  const [attachments, setAttachments] = useState<EditableAttachment[]>(currentMemory?.attachments ?? []);
  const [descriptionLength, setDescriptionLength] = useState(currentMemory?.description.length ?? 0);
  const [submitError, setSubmitError] = useState("");
  const [uploadResetKey, setUploadResetKey] = useState(0);
  const [formResetKey, setFormResetKey] = useState(0);

  const handlePlaceSelect = useCallback((selectedPlace: {
    label: string;
    placeId: string;
    location: {
      lat: number;
      lng: number;
    };
  }) => {
    setLocation({
      label: selectedPlace.label,
      placeId: selectedPlace.placeId,
      lat: selectedPlace.location.lat,
      lng: selectedPlace.location.lng,
    });
  }, []);

  const handleSubmit: FormSubmitHandler = async (event) => {
    event.preventDefault();
    if (!isPlaceValid || !location || isSavingMemory) return;

    setSubmitError("");

    try {
      const serializedAttachments = await Promise.all(attachments.map(serializeAttachment));
      const memoryPayload = {
        variant: memory ? "edit" as const : "create" as const,
        place,
        location,
        description: descriptionRef.current?.value ?? "",
        attachments: serializedAttachments,
      };
      const savedMemory = memory
        ? await updateMemory(memory.id, memoryPayload)
        : await createMemory(memoryPayload);

      if (memory) {
        setCurrentMemory(savedMemory);
        setPlace(savedMemory.place);
        setLocation(savedMemory.location);
        setAttachments(savedMemory.attachments);
        setIsEditing(false);
      } else {
        setAttachments([]);
        setPlace("");
        setDescriptionLength(0);
        setUploadResetKey((currentKey) => currentKey + 1);
        setFormResetKey((currentKey) => currentKey + 1);
        setLocation(null);
        setIsPlaceValid(false);
        onClose?.();
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save this memory.");
    }
  };

  if (!isEditing && currentMemory) {
    return (
      <DialogContent className="flex max-h-[calc(100vh-2rem)] min-h-0 flex-col md:max-w-2xl!">
        <DialogHeader className="flex shrink-0 flex-row w-full items-start justify-between gap-4 pe-12">
          <DialogTitle className="block">{currentMemory.place}</DialogTitle>
          <Button variant="outline" className="h-auto shrink-0" onClick={() => setIsEditing(true)}>
            Edit Memory
          </Button>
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
      </DialogContent>
    );
  }

  return(
      <DialogContent className="flex max-h-[calc(100vh-2rem)] min-h-0 flex-col md:max-w-2xl!">
      <DialogHeader className="shrink-0">
        <DialogTitle>{isExistingMemory ? "Edit the entry" : "Create a new memory"}</DialogTitle>
      </DialogHeader>
      <form className="flex min-h-0 flex-1 flex-col gap-6" onSubmit={handleSubmit}>
        <FieldGroup className="-ms-1 min-h-0 flex-1 gap-4 overflow-y-auto py-1 ps-1 pe-2">
          <PlaceAutocompleteInput
            key={formResetKey}
            label="A location, a city, a place"
            apiKey={apiKey}
            onChange={setPlace}
            onPlaceSelect={handlePlaceSelect}
            onValidChange={setIsPlaceValid}
            initialValue={place}
            initiallyValid={isPlaceValid}
            autoFocus
            required
          />
          <Field>
            <div className="flex items-center justify-between gap-4">
              <FieldLabel htmlFor="memory-description">Short description of what, why, when, & how</FieldLabel>
              <span className="text-xs text-muted-foreground">
                {descriptionLength}/{descriptionMaxLength}
              </span>
            </div>
            <Textarea
              id="memory-description"
              key={`description-${formResetKey}-${currentMemory?.id ?? "new"}`}
              ref={descriptionRef}
              className="px-4"
              maxLength={descriptionMaxLength}
              placeholder="Where we saw the most beautiful sunrise.."
              defaultValue={currentMemory?.description ?? ""}
              onInput={(event) => setDescriptionLength(event.currentTarget.value.length)}
            />
          </Field>
          <Field>
            <FieldLabel>Add memories of this place</FieldLabel>
            <MemoryUploadDropzone
              key={uploadResetKey}
              attachments={attachments}
              onAttachmentsChange={setAttachments}
            />
            <FieldDescription>Only 6 max, be selective.</FieldDescription>
          </Field>
        </FieldGroup>
        {submitError ? (
          <p className="text-sm text-destructive">{submitError}</p>
        ) : null}
        <DialogFooter className="shrink-0">
          <DialogClose render={<Button type="button" variant="outline" />}>
            Cancel
          </DialogClose>
          <Button type="submit" disabled={!isPlaceValid || !location || isSavingMemory}>
            {isSavingMemory ? "Saving" : isExistingMemory ? "Save edits" : "Save"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

export default MapModal;
