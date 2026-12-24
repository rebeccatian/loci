"use client";

import {
  ChangeEvent,
  DragEvent,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { XIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import {
  attachmentId,
  memoryLimits,
  type EditableAttachment,
} from "@/lib/memory";

const { photos: maxFileCount, photoSize: maxFileSize } = memoryLimits;
const sizeLabel = `${maxFileSize / 1024 ** 2}MB`;

type PreviewFile = {
  attachment: EditableAttachment;
  previewUrl: string;
  isObjectUrl: boolean;
};

type MemoryUploadDropzoneProps = {
  attachments: EditableAttachment[];
  onAttachmentsChange: (attachments: EditableAttachment[]) => void;
};

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function MemoryUploadDropzone({
  attachments,
  onAttachmentsChange,
}: MemoryUploadDropzoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState("");
  const hasReachedFileLimit = attachments.length >= maxFileCount;

  const previewFiles = useMemo<PreviewFile[]>(
    () =>
      attachments.map((attachment) => ({
        attachment,
        previewUrl: attachment.file
          ? URL.createObjectURL(attachment.file)
          : attachment.dataUrl,
        isObjectUrl: Boolean(attachment.file),
      })),
    [attachments],
  );

  useEffect(() => {
    return () => {
      previewFiles.forEach(({ previewUrl, isObjectUrl }) => {
        if (isObjectUrl) {
          URL.revokeObjectURL(previewUrl);
        }
      });
    };
  }, [previewFiles]);

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const addFiles = useCallback(
    (selectedFiles: FileList | File[]) => {
      const incomingFiles = Array.from(selectedFiles);
      const imageFiles = incomingFiles.filter((file) =>
        file.type.startsWith("image/"),
      );
      const validFiles = imageFiles.filter((file) => file.size <= maxFileSize);
      const existingFileNames = new Set(
        attachments.map((attachment) => attachment.name),
      );
      const duplicateFileNames = new Set<string>();
      const uniqueFiles = validFiles.filter((file) => {
        if (
          existingFileNames.has(file.name) ||
          duplicateFileNames.has(file.name)
        ) {
          duplicateFileNames.add(file.name);
          return false;
        }

        existingFileNames.add(file.name);
        return true;
      });
      const filesToAdd = uniqueFiles
        .slice(0, maxFileCount - attachments.length)
        .map((file) => ({
          id: attachmentId(file),
          name: file.name,
          type: file.type,
          size: file.size,
          lastModified: file.lastModified,
          dataUrl: "",
          file,
        }));

      onAttachmentsChange([...attachments, ...filesToAdd]);

      if (imageFiles.length < incomingFiles.length) {
        setFileError("Only image files can be added.");
        return;
      }

      if (validFiles.length < imageFiles.length) {
        setFileError(
          `Some images were larger than ${sizeLabel} and were not added.`,
        );
        return;
      }

      if (duplicateFileNames.size) {
        setFileError("Duplicate images cannot be added.");
        return;
      }

      if (attachments.length + validFiles.length > maxFileCount) {
        setFileError(
          `Max limit reached. Only ${maxFileCount} photos can be uploaded.`,
        );
        return;
      }

      setFileError("");
    },
    [attachments, onAttachmentsChange],
  );

  const removeAttachment = useCallback(
    (attachmentToRemove: EditableAttachment) => {
      onAttachmentsChange(
        attachments.filter(
          (attachment) => attachment.id !== attachmentToRemove.id,
        ),
      );
      setFileError("");
    },
    [attachments, onAttachmentsChange],
  );

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (event.currentTarget.files) {
        addFiles(event.currentTarget.files);
      }

      event.currentTarget.value = "";
    },
    [addFiles],
  );

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      addFiles(event.dataTransfer.files);
    },
    [addFiles],
  );

  return (
    <div
      className="space-y-3 border border-border p-4"
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={handleFileChange}
      />
      {attachments.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {previewFiles.map(({ attachment, previewUrl }) => (
            <li key={attachment.id} className="min-w-0 border p-1">
              <div className="relative aspect-square">
                <Image
                  src={previewUrl}
                  alt=""
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
              <p className="truncate text-sm">{attachment.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(attachment.size)}
              </p>
              <Button
                variant="ghost"
                className="flex p-0 hover:border-0 hover:text-gray-600 font-medium"
                onClick={() => removeAttachment(attachment)}
              >
                <p>Remove</p>
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {!hasReachedFileLimit && (
        <Button variant="outline" onClick={openFilePicker}>
          {attachments.length ? "Add more photos" : "Browse photos"}
        </Button>
      )}
      <p className="text-xs">Images up to {sizeLabel} each</p>
      <p role="status" className="text-xs text-destructive empty:hidden">
        {fileError}
      </p>
    </div>
  );
}

export default memo(MemoryUploadDropzone);
