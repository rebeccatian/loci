export const memoryLimits = {
  descriptionLength: 250,
  photos: 6,
  photoSize: 10 * 1024 * 1024,
} as const;

export type SerializedAttachment = {
  id: string;
  name: string;
  type: string;
  size: number;
  lastModified: number;
  dataUrl: string;
};

export function attachmentId({
  name,
  lastModified,
  size,
}: Pick<File, "name" | "lastModified" | "size">) {
  return `${name}-${lastModified}-${size}`;
}

export type EditableAttachment = SerializedAttachment & { file?: File };

export type MemoryLocation = {
  label: string;
  placeId: string;
  lat: number;
  lng: number;
};

export type MemoryDraft = {
  memoryDate: string;
  description: string;
  location: MemoryLocation | null;
  attachments: EditableAttachment[];
};

export type MemoryRequest = Pick<MemoryDraft, "memoryDate" | "description"> & {
  variant: "create" | "edit";
  place: string;
  location: MemoryLocation;
  attachments: SerializedAttachment[];
};

export type SavedMemory = MemoryRequest & {
  id: string;
  createdAt: string;
  updatedAt?: string;
};
