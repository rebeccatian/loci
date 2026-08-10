import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type MemoryAttachment = {
  id: string;
  name: string;
  type: string;
  size: number;
  lastModified: number;
  dataUrl: string;
};

export type MemoryRequest = {
  variant: "create" | "edit";
  place: string;
  location: {
    label: string;
    placeId: string;
    lat: number;
    lng: number;
  } | null;
  description: string;
  attachments: MemoryAttachment[];
};

export type SavedMemory = MemoryRequest & {
  id: string;
  createdAt: string;
  updatedAt?: string;
};

const dataDirectory = path.join(process.cwd(), "data");
const memoriesFilePath = path.join(dataDirectory, "memories.json");
const descriptionMaxLength = 250;

export async function readMemories() {
  try {
    const file = await readFile(memoriesFilePath, "utf-8");
    return JSON.parse(file) as SavedMemory[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

export async function writeMemories(memories: SavedMemory[]) {
  await mkdir(dataDirectory, { recursive: true });
  await writeFile(memoriesFilePath, `${JSON.stringify(memories, null, 2)}\n`, "utf-8");
}

export function validateMemory(body: MemoryRequest) {
  if (!body.place?.trim()) {
    return "Place is required.";
  }

  if (body.description.length > descriptionMaxLength) {
    return `Description must be ${descriptionMaxLength} characters or fewer.`;
  }

  if (
    !body.location ||
    !Number.isFinite(body.location.lat) ||
    !Number.isFinite(body.location.lng)
  ) {
    return "A valid map location is required.";
  }

  if (!Array.isArray(body.attachments)) {
    return "Attachments must be an array.";
  }

  if (body.attachments.length > 6) {
    return "Only 6 images are allowed.";
  }

  if (body.attachments.some((attachment) => !attachment.type.startsWith("image/"))) {
    return "Only image files are allowed.";
  }

  if (body.attachments.some((attachment) => attachment.size > 10 * 1024 * 1024)) {
    return "Images must be 10MB or smaller.";
  }

  return null;
}
