export type SerializedAttachment = {
  id: string;
  name: string;
  type: string;
  size: number;
  lastModified: number;
  dataUrl: string;
};

export type EditableAttachment = SerializedAttachment & {
  file?: File;
};

export type MemoryLocation = {
  label: string;
  placeId: string;
  lat: number;
  lng: number;
};

export type SavedMemory = {
  id: string;
  createdAt: string;
  updatedAt?: string;
  variant: "create" | "edit";
  place: string;
  memoryDate: string;
  description: string;
  location: MemoryLocation;
  attachments: SerializedAttachment[];
};

export type MemoryMutationInput = {
  variant: "create" | "edit";
  place: string;
  memoryDate: string;
  description: string;
  location: MemoryLocation | null;
  attachments: SerializedAttachment[];
};
