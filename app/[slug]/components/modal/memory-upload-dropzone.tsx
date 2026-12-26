"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { memoryLimits, type EditableAttachment } from "@/lib/memory";

const { photos: maxCount, photoSize: maxSize } = memoryLimits;
const formats = ["image/jpeg", "image/png", "image/webp"];
const jpegExtensions = [".jpg", ".jpeg"];

function isSupportedPhoto(file: File) {
  if (formats.includes(file.type)) return true;
  // Some file pickers return an empty or generic MIME type for JPEGs.
  const name = file.name.toLowerCase();
  return jpegExtensions.some((extension) => name.endsWith(extension));
}

type MemoryUploadDropzoneProps = {
  attachments: EditableAttachment[];
  onAttachmentsChange: (attachments: EditableAttachment[]) => void;
  disabled: boolean;
};

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function LocalPreview({ file }: { file: File }) {
  const preview = useCallback(
    (node: HTMLImageElement | null) => {
      if (!node) return;
      const url = URL.createObjectURL(file);
      node.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );
  // Local files have no server URL to optimize.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={preview} alt="" className="size-full object-cover" />;
}

export default function MemoryUploadDropzone({
  attachments,
  onAttachmentsChange,
  disabled,
}: MemoryUploadDropzoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  function addFiles(files: FileList) {
    if (disabled || !files.length) return;
    const next = [...attachments];
    const errors = new Set<string>();
    for (const file of files) {
      if (next.length >= maxCount) {
        errors.add(`Choose up to ${maxCount} photos.`);
        break;
      }
      if (!isSupportedPhoto(file)) {
        errors.add("Choose JPG, JPEG, PNG or WebP photos.");
        continue;
      }
      if (file.size > maxSize) {
        errors.add("Each photo must be 10 MiB or smaller.");
        continue;
      }
      if (next.some((photo) => photo.name === file.name)) {
        errors.add("A photo with that name is already selected.");
        continue;
      }
      next.push({ id: `local:${file.name}`, name: file.name, file });
    }
    if (next.length !== attachments.length) onAttachmentsChange(next);
    setError([...errors].join(" "));
  }

  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-3 border border-border p-4"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        addFiles(event.dataTransfer.files);
      }}
    >
      <legend className="px-1 text-xs font-semibold uppercase">
        Photos ({attachments.length}/{maxCount})
      </legend>
      <input
        ref={input}
        type="file"
        accept={[...formats, ...jpegExtensions].join(",")}
        multiple
        hidden
        onChange={(event) => {
          if (event.target.files) addFiles(event.target.files);
          event.target.value = "";
        }}
      />
      {attachments.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {attachments.map((photo) => (
            <li key={photo.id} className="min-w-0 border border-black p-1">
              <div className="relative aspect-square">
                {"file" in photo ? (
                  <LocalPreview file={photo.file} />
                ) : (
                  <Image
                    src={photo.thumbnailUrl}
                    alt=""
                    fill
                    unoptimized
                    className="object-cover"
                  />
                )}
              </div>
              <p className="truncate text-sm">{photo.name}</p>
              {"file" in photo && (
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(photo.file.size)}
                </p>
              )}
              <Button
                variant="ghost"
                className="flex p-0 hover:border-0 hover:text-gray-600 font-medium"
                aria-label={`Remove ${photo.name}`}
                onClick={() => {
                  onAttachmentsChange(
                    attachments.filter(({ id }) => id !== photo.id),
                  );
                  setError("");
                }}
              >
                Remove <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {attachments.length < maxCount && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => input.current?.click()}>
            {attachments.length ? "Add more photos" : "Browse photos"}
          </Button>
          <span className="text-sm text-muted-foreground">
            or drop them here
          </span>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        JPG, JPEG, PNG or WebP up to 10 MiB each. Only optimized copies are
        saved.
      </p>
      <p role="status" className="text-xs text-destructive empty:hidden">
        {error}
      </p>
    </fieldset>
  );
}
