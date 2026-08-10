import { mkdir, readFile, writeFile } from "node:fs/promises";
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

const dataDirectory = path.join(process.cwd(), "data");
const memoriesFilePath = path.join(dataDirectory, "memories.json");

async function readMemories() {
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

export async function GET() {
  const memories = await readMemories();

  return NextResponse.json(memories);
}

export async function POST(request: Request) {
  const body = (await request.json()) as MemoryRequest;

  if (!body.place?.trim()) {
    return NextResponse.json({ error: "Place is required." }, { status: 400 });
  }

  if (
    !body.location ||
    !Number.isFinite(body.location.lat) ||
    !Number.isFinite(body.location.lng)
  ) {
    return NextResponse.json({ error: "A valid map location is required." }, { status: 400 });
  }

  if (!Array.isArray(body.attachments)) {
    return NextResponse.json({ error: "Attachments must be an array." }, { status: 400 });
  }

  if (body.attachments.length > 6) {
    return NextResponse.json({ error: "Only 6 images are allowed." }, { status: 400 });
  }

  if (body.attachments.some((attachment) => !attachment.type.startsWith("image/"))) {
    return NextResponse.json({ error: "Only image files are allowed." }, { status: 400 });
  }

  if (body.attachments.some((attachment) => attachment.size > 10 * 1024 * 1024)) {
    return NextResponse.json({ error: "Images must be 10MB or smaller." }, { status: 400 });
  }

  const nextMemory: SavedMemory = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    variant: body.variant,
    place: body.place,
    location: body.location,
    description: body.description,
    attachments: body.attachments,
  };

  const memories = await readMemories();

  await mkdir(dataDirectory, { recursive: true });
  await writeFile(
    memoriesFilePath,
    `${JSON.stringify([...memories, nextMemory], null, 2)}\n`,
    "utf-8"
  );

  return NextResponse.json(nextMemory, { status: 201 });
}
