"use client";

import { type ComponentProps, useCallback, useRef, useState } from "react";

import { DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel, FieldDescription } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import PlaceAutocompleteInput from "../inputs/place-autocomplete-input";
import { Textarea } from "@/components/ui/textarea";
import MemoryUploadDropzone from "./memory-upload-dropzone";
import MemoryImageGrid from "./memory-image-grid";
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
  onSaved?: (memory: SavedMemory) => void;
}

type FormSubmitHandler = NonNullable<ComponentProps<"form">["onSubmit"]>;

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

const MapModal = ({ apiKey, variant, memory, onSaved }: MapModalProps) => {
  const isExistingMemory = Boolean(memory);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const [currentMemory, setCurrentMemory] = useState(memory);
  const [isEditing, setIsEditing] = useState(variant !== "view");
  const [place, setPlace] = useState(currentMemory?.place ?? "");
  const [location, setLocation] = useState<MemoryLocation | null>(currentMemory?.location ?? null);
  const [isPlaceValid, setIsPlaceValid] = useState(Boolean(currentMemory?.location));
  const [attachments, setAttachments] = useState<EditableAttachment[]>(currentMemory?.attachments ?? []);
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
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
    setSubmitError("");
    setIsSaving(true);

    try {
      const serializedAttachments = await Promise.all(attachments.map(serializeAttachment));
      const endpoint = memory ? `/api/memories/${memory.id}` : "/api/memories";

      const response = await fetch(endpoint, {
        method: memory ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          variant: memory ? "edit" : "create",
          place,
          location,
          description: descriptionRef.current?.value ?? "",
          attachments: serializedAttachments,
        }),
      });

      if (!response.ok) {
        throw new Error("Unable to save this memory.");
      }

      const savedMemory = (await response.json()) as SavedMemory;

      if (memory) {
        setCurrentMemory(savedMemory);
        setPlace(savedMemory.place);
        setLocation(savedMemory.location);
        setAttachments(savedMemory.attachments);
        setIsEditing(false);
      } else {
        setAttachments([]);
        setPlace("");
        setUploadResetKey((currentKey) => currentKey + 1);
        setFormResetKey((currentKey) => currentKey + 1);
        setLocation(null);
        setIsPlaceValid(false);
      }

      onSaved?.(savedMemory);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save this memory.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isEditing && currentMemory) {
    return (
      <DialogContent className="flex max-h-[calc(100vh-2rem)] min-h-0 flex-col md:max-w-2xl!">
        <DialogHeader className="flex shrink-0 flex-row w-full items-start justify-between gap-4 pe-12">
          <DialogTitle className="block">{currentMemory.place}</DialogTitle>
          <Button variant="link" className="h-auto shrink-0 p-0 pt-1" onClick={() => setIsEditing(true)}>
            Edit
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
        <FieldGroup className="min-h-0 flex-1 gap-4 overflow-y-auto pe-2">
          <PlaceAutocompleteInput
            label="A location, a city, a place"
            apiKey={apiKey}
            onChange={setPlace}
            onPlaceSelect={handlePlaceSelect}
            onValidChange={setIsPlaceValid}
            initialValue={place}
            autoFocus
            required
          />
          <Field>
            <FieldLabel>Short description of what, why, when, & how</FieldLabel>
            <Textarea
              key={`description-${formResetKey}-${currentMemory?.id ?? "new"}`}
              ref={descriptionRef}
              className="border border-accent px-4"
              placeholder="Where we saw the most beautiful sunrise.."
              defaultValue={currentMemory?.description ?? ""}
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
          <Button type="submit" disabled={!isPlaceValid || !location || isSaving}>
            {isSaving ? "Saving" : isExistingMemory ? "Save edits" : "Save"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

export default MapModal;
