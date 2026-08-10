"use client";

import { ChangeEvent, DragEvent, KeyboardEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ImagesIcon, XIcon } from "@phosphor-icons/react";

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { type EditableAttachment } from "./memory-types";

const maxFileCount = 6;
const maxFileSize = 10 * 1024 * 1024;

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
        previewUrl: attachment.file ? URL.createObjectURL(attachment.file) : attachment.dataUrl,
        isObjectUrl: Boolean(attachment.file),
      })),
    [attachments]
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

  const addFiles = useCallback((selectedFiles: FileList | File[]) => {
    const incomingFiles = Array.from(selectedFiles);
    const imageFiles = incomingFiles.filter((file) => file.type.startsWith("image/"));
    const validFiles = imageFiles.filter((file) => file.size <= maxFileSize);
    const existingFileNames = new Set(attachments.map((attachment) => attachment.name));
    const duplicateFileNames = new Set<string>();
    const uniqueFiles = validFiles.filter((file) => {
      if (existingFileNames.has(file.name) || duplicateFileNames.has(file.name)) {
        duplicateFileNames.add(file.name);
        return false;
      }

      return true;
    });
    const filesToAdd = uniqueFiles.slice(0, maxFileCount - attachments.length).map((file) => ({
      id: `${file.name}-${file.lastModified}-${file.size}`,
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
      setFileError("Some images were larger than 10MB and were not added.");
      return;
    }

    if (duplicateFileNames.size) {
      setFileError("Duplicate images cannot be added.");
      return;
    }

    if (attachments.length + validFiles.length > maxFileCount) {
      setFileError("Max limit reached. Only the first 6 files were uploaded.");
      return;
    }

    setFileError("");
  }, [attachments, onAttachmentsChange]);

  const removeAttachment = useCallback((attachmentToRemove: EditableAttachment) => {
    onAttachmentsChange(attachments.filter((attachment) => attachment.id !== attachmentToRemove.id));
    setFileError("");
  }, [attachments, onAttachmentsChange]);

  const handleFileChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    if (event.currentTarget.files) {
      addFiles(event.currentTarget.files);
    }

    event.currentTarget.value = "";
  }, [addFiles]);

  const handleDrop = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  }, [addFiles]);

  const handleUploadKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openFilePicker();
    }
  }, [openFilePicker]);

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={handleFileChange}
      />
      {attachments.length ? (
        <div className="border px-3 py-4">
          <Carousel opts={{ align: "start" }} className="px-10">
            <CarouselContent>
              {previewFiles.map(({ attachment, previewUrl }) => (
                <CarouselItem key={attachment.id} basis="basis-1/2 sm:basis-1/3 md:basis-1/4">
                  <Attachment orientation="vertical" className="w-full">
                    <AttachmentMedia variant="image">
                      <Image
                        src={previewUrl}
                        alt=""
                        width={200}
                        height={200}
                        unoptimized
                      />
                    </AttachmentMedia>
                    <AttachmentContent>
                      <AttachmentTitle className="text-xs">{attachment.name}</AttachmentTitle>
                      <AttachmentDescription>{formatFileSize(attachment.size)}</AttachmentDescription>
                    </AttachmentContent>
                    <AttachmentActions>
                      <AttachmentAction
                        type="button"
                        aria-label={`Remove ${attachment.name}`}
                        onClick={() => removeAttachment(attachment)}
                      >
                        <XIcon />
                      </AttachmentAction>
                    </AttachmentActions>
                  </Attachment>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="inset-s-0" />
            <CarouselNext className="inset-e-0" />
          </Carousel>
          {fileError ? (
            <p className="mt-3 text-xs text-destructive">{fileError}</p>
          ) : null}
          {!hasReachedFileLimit ? (
            <Button type="button" variant="link" className="mt-3 h-auto p-0" onClick={openFilePicker}>
              Add more
            </Button>
          ) : null}
        </div>
      ) : (
        <Empty
          role="button"
          tabIndex={0}
          aria-label="Upload files or photos"
          onClick={openFilePicker}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          onKeyDown={handleUploadKeyDown}
          className="w-full min-w-0 flex-1 flex-col items-center justify-center text-center text-balance border transition-colors hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
        >
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ImagesIcon />
            </EmptyMedia>
            <EmptyTitle>Upload files</EmptyTitle>
            <EmptyDescription>Images up to 10MB</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button type="button">Browse files/photos</Button>
            {fileError ? (
              <p className="text-xs text-destructive">{fileError}</p>
            ) : null}
          </EmptyContent>
        </Empty>
      )}
    </div>
  );
}

export default memo(MemoryUploadDropzone);
