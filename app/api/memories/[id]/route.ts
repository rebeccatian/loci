import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type MemoryAttachment = {
  id: string;
  name: string;
  type: string;
  size: number;
  lastModified: number;
  dataUrl: string;
};

type MemoryRequest = {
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

type SavedMemory = MemoryRequest & {
  id: string;
  createdAt: string;
  updatedAt?: string;
};

const memoriesFilePath = path.join(process.cwd(), "data", "memories.json");

async function readMemories() {
  const file = await readFile(memoriesFilePath, "utf-8");
  return JSON.parse(file) as SavedMemory[];
}

function validateMemory(body: MemoryRequest) {
  if (!body.place?.trim()) {
    return "Place is required.";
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

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = (await request.json()) as MemoryRequest;
  const validationError = validateMemory(body);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const memories = await readMemories();
  const memoryIndex = memories.findIndex((memory) => memory.id === id);

  if (memoryIndex === -1) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }

  const updatedMemory: SavedMemory = {
    ...memories[memoryIndex],
    variant: "edit",
    place: body.place,
    location: body.location,
    description: body.description,
    attachments: body.attachments,
    updatedAt: new Date().toISOString(),
  };

  memories[memoryIndex] = updatedMemory;
  await writeFile(memoriesFilePath, `${JSON.stringify(memories, null, 2)}\n`, "utf-8");

  return NextResponse.json(updatedMemory);
}
