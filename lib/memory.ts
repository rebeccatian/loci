export const memoryLimits = {
  descriptionLength: 250,
  photos: 6,
  photoSize: 10 * 1024 * 1024,
} as const;

export type SavedPhoto = {
  id: string;
  name: string;
  imageUrl: string;
  thumbnailUrl: string;
};

export type EditableAttachment =
  SavedPhoto | { id: string; name: string; file: File };

export type Coordinates = {
  lat: number;
  lng: number;
};

export type MemoryLocation = Coordinates & {
  label: string;
  placeId: string;
};

export type MemoryDraft = {
  memoryDate: string;
  description: string;
  location: MemoryLocation | null;
  // Omitted until the user changes the photo selection. An empty list removes all.
  attachments?: EditableAttachment[];
};

export type SavedMemory = Omit<MemoryDraft, "attachments"> & {
  attachments: SavedPhoto[];
  id: string;
  place: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MappedMemory = SavedMemory & { location: MemoryLocation };
