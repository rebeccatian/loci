"use client";

import { type ComponentProps, useCallback, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel, Input, Textarea } from "@/components/ui/field";
import DeleteMemoryButton from "./delete-memory-button";
import PlaceAutocompleteInput from "./places-autocomplete";
import { useMemoriesActions } from "../../memories-context";
import MemoryUploadDropzone from "./memory-upload-dropzone";
import {
  type EditableAttachment,
  type MemoryLocation,
  type MemoryMutationInput,
  type SavedMemory,
  type SerializedAttachment,
} from "./memory-types";

type MemoryFormProps = {
  apiKey: string;
  memory?: SavedMemory;
  onSave: (memory: SavedMemory) => void;
  onCancelEdit: () => void;
  onDeleted: () => void;
};

type FormSubmitHandler = NonNullable<ComponentProps<"form">["onSubmit"]>;
const descriptionMaxLength = 250;

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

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

export default function MemoryForm({ apiKey, memory, onSave, onCancelEdit, onDeleted }: MemoryFormProps) {
  const { createMemory, updateMemory, isSavingMemory } = useMemoriesActions();
  const isExistingMemory = Boolean(memory);
  const dateId = useId();
  const [memoryDate, setMemoryDate] = useState(() => memory?.memoryDate ?? today());
  const descriptionId = useId();
  const [place, setPlace] = useState(memory?.place ?? "");
  const [location, setLocation] = useState<MemoryLocation | null>(memory?.location ?? null);
  const [isPlaceValid, setIsPlaceValid] = useState(Boolean(memory?.location));
  const [description, setDescription] = useState(memory?.description ?? "");
  const [attachments, setAttachments] = useState<EditableAttachment[]>(memory?.attachments ?? []);
  const [submitError, setSubmitError] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSaving = isSubmitting || isSavingMemory;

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
    if (!isPlaceValid || !location || isSaving) return;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const serializedAttachments = await Promise.all(attachments.map(serializeAttachment));
      const memoryPayload: MemoryMutationInput = {
        variant: memory ? "edit" : "create",
        place,
        memoryDate,
        location,
        description,
        attachments: serializedAttachments,
      };
      const savedMemory = memory
        ? await updateMemory(memory.id, memoryPayload)
        : await createMemory(memoryPayload);

      if (!memory) {
        setPlace("");
        setMemoryDate(today());
        setLocation(null);
        setIsPlaceValid(false);
        setDescription("");
        setAttachments([]);
        setResetKey((key) => key + 1);
      }

      onSave(savedMemory);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to save this memory.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <DialogHeader className="shrink-0">
        <DialogTitle>{isExistingMemory ? "Edit the entry" : "Create a new memory"}</DialogTitle>
      </DialogHeader>
      <form className="flex min-h-0 flex-1 flex-col gap-6" onSubmit={handleSubmit}>
        <FieldGroup className="-ms-1 min-h-0 flex-1 gap-4 overflow-y-auto py-1 ps-2 pe-2">
          <PlaceAutocompleteInput
            key={resetKey}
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
            <FieldLabel htmlFor={dateId}>Date</FieldLabel>
            <Input
              id={dateId}
              type="date"
              value={memoryDate}
              onChange={(event) => setMemoryDate(event.currentTarget.value)}
              required
            />
          </Field>
          <Field>
            <div className="flex items-center justify-between gap-4">
              <FieldLabel htmlFor={descriptionId}>Short description of what, why, when, & how</FieldLabel>
              <span className="text-xs text-muted-foreground">
                {description.length}/{descriptionMaxLength}
              </span>
            </div>
            <Textarea
              id={descriptionId}
              className="px-4"
              maxLength={descriptionMaxLength}
              placeholder="Where we saw the most beautiful sunrise.."
              value={description}
              onChange={(event) => setDescription(event.currentTarget.value)}
            />
          </Field>
          <Field>
            <FieldLabel>Add memories of this place</FieldLabel>
            <MemoryUploadDropzone
              key={resetKey}
              attachments={attachments}
              onAttachmentsChange={setAttachments}
            />
            <FieldDescription>Only 6 max, be selective.</FieldDescription>
          </Field>
        </FieldGroup>
        {submitError ? (
          <p className="text-sm text-destructive">{submitError}</p>
        ) : null}
        <DialogFooter className="shrink-0 flex-wrap">
          {memory ? (
            <>
              <Button variant="outline" disabled={isSaving} onClick={onCancelEdit}>Cancel</Button>
              <DeleteMemoryButton memory={memory} disabled={isSaving} onDeleted={onDeleted} />
            </>
          ) : (
            <DialogClose render={<Button variant="outline" disabled={isSaving} />}>
              Cancel
            </DialogClose>
          )}
          <Button type="submit" disabled={!isPlaceValid || !location || isSaving}>
            {isSaving ? "Saving" : isExistingMemory ? "Save edits" : "Save"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
