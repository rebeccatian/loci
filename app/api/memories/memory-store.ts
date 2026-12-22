import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

type MemoryAttachment = {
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
  memoryDate: string;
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
let pendingMutation = Promise.resolve();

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

export function mutateMemories<T>(mutate: (memories: SavedMemory[]) => T | undefined) {
  const mutation = pendingMutation.then(async () => {
    const memories = await readMemories();
    const result = mutate(memories);

    if (result !== undefined) {
      await writeMemories(memories);
    }

    return result;
  });
  pendingMutation = mutation.then(() => {}, () => {});
  return mutation;
}

async function writeMemories(memories: SavedMemory[]) {
  await mkdir(dataDirectory, { recursive: true });
  const temporaryPath = path.join(dataDirectory, `memories-${randomUUID()}.tmp`);

  try {
    await writeFile(temporaryPath, `${JSON.stringify(memories, null, 2)}\n`, "utf-8");
    await rename(temporaryPath, memoriesFilePath);
  } catch (error) {
    await unlink(temporaryPath).catch(() => {});
    throw error;
  }
}

export function validateMemory(body: MemoryRequest) {
  if (!body.place?.trim()) {
    return "Place is required.";
  }

  const date = body.memoryDate;
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  ) {
    return "A valid memory date is required.";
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
