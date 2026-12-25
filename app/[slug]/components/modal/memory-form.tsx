"use client";

import { type ComponentProps, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Textarea,
} from "@/components/ui/field";
import MemoryUploadDropzone from "./memory-upload-dropzone";
import DeleteMemoryButton from "./delete-memory-button";
import PlaceAutocompleteInput from "./places-autocomplete";
import { useSaveMemory } from "../../hooks/use-memories";
import { memoryLimits, type MemoryDraft, type SavedMemory } from "@/lib/memory";

type MemoryFormProps = {
  apiKey: string;
  memory?: SavedMemory;
  onSave: () => void;
  onCancelEdit: () => void;
  onDeleted: () => void;
};

type FormSubmitHandler = NonNullable<ComponentProps<"form">["onSubmit"]>;
const { descriptionLength: descriptionMaxLength } = memoryLimits;

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

function createDraft(memory?: SavedMemory): MemoryDraft {
  return {
    memoryDate: memory?.memoryDate ?? today(),
    location: memory?.location ?? null,
    description: memory?.description ?? "",
  };
}

export default function MemoryForm({
  apiKey,
  memory,
  onSave,
  onCancelEdit,
  onDeleted,
}: MemoryFormProps) {
  const { mutate, isPending: isSaving, error, reset } = useSaveMemory();
  const dateId = useId();
  const descriptionId = useId();
  const [draft, setDraft] = useState(() => createDraft(memory));
  const [resetKey, setResetKey] = useState(0);
  const { memoryDate, description, location } = draft;

  function updateDraft(patch: Partial<MemoryDraft>) {
    if (error) reset();
    setDraft((current) => ({ ...current, ...patch }));
  }

  const handleSubmit: FormSubmitHandler = (event) => {
    event.preventDefault();
    if (!location || isSaving) return;

    mutate(
      { id: memory?.id, draft },
      {
        onSuccess: () => {
          if (!memory) {
            reset();
            setDraft(createDraft());
            setResetKey((key) => key + 1);
          }
          onSave();
        },
      },
    );
  };

  const saveLabel = memory ? "Save edits" : "Save";

  return (
    <>
      <DialogHeader className="shrink-0">
        <DialogTitle>
          {memory ? "Edit the entry" : "Create a new memory"}
        </DialogTitle>
      </DialogHeader>
      <form
        className="flex min-h-0 min-w-0 flex-1 flex-col gap-6"
        onSubmit={handleSubmit}
      >
        <FieldGroup className="-ms-1 min-h-0 flex-1 overflow-y-auto px-2 py-1">
          <PlaceAutocompleteInput
            key={resetKey}
            label="A location, a city, a place"
            apiKey={apiKey}
            value={location}
            onChange={(location) => updateDraft({ location })}
            autoFocus
            required
          />
          <Field>
            <FieldLabel htmlFor={dateId}>Date</FieldLabel>
            <Input
              id={dateId}
              type="date"
              className="block w-full min-w-0 max-w-full overflow-hidden"
              value={memoryDate}
              onChange={(event) =>
                updateDraft({ memoryDate: event.currentTarget.value })
              }
              required
            />
          </Field>
          <Field>
            <div className="flex items-center justify-between gap-4">
              <FieldLabel htmlFor={descriptionId}>
                Short description of what, why, when, & how
              </FieldLabel>
              <span className="text-xs text-muted-foreground">
                {description.length}/{descriptionMaxLength}
              </span>
            </div>
            <Textarea
              id={descriptionId}
              className="w-full px-4"
              maxLength={descriptionMaxLength}
              placeholder="Where we saw the most beautiful sunrise.."
              value={description}
              onChange={(event) =>
                updateDraft({ description: event.currentTarget.value })
              }
            />
          </Field>
          <MemoryUploadDropzone
            key={`photos-${resetKey}`}
            disabled={isSaving}
            attachments={draft.attachments ?? memory?.attachments ?? []}
            onAttachmentsChange={(attachments) => updateDraft({ attachments })}
          />
        </FieldGroup>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
        ) : null}
        <DialogFooter className="w-full shrink-0 flex-col sm:flex-row sm:justify-end">
          {memory ? (
            <>
              <Button
                variant="outline"
                disabled={isSaving}
                className="min-w-0 w-full sm:w-auto"
                onClick={onCancelEdit}
              >
                Cancel
              </Button>
              <DeleteMemoryButton
                memory={memory}
                disabled={isSaving}
                className="w-full sm:w-auto"
                onDeleted={onDeleted}
              />
            </>
          ) : (
            <DialogClose
              render={
                <Button
                  variant="outline"
                  className="w-full sm:w-auto"
                  disabled={isSaving}
                />
              }
            >
              Cancel
            </DialogClose>
          )}
          <Button
            type="submit"
            className="min-w-0 w-full sm:w-auto"
            disabled={!location || isSaving}
          >
            {isSaving ? "Saving" : saveLabel}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
