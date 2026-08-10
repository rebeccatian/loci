import { NextResponse } from "next/server";
import {
  type MemoryRequest,
  type SavedMemory,
  readMemories,
  validateMemory,
  writeMemories,
} from "../memory-store";

export const runtime = "nodejs";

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
  await writeMemories(memories);

  return NextResponse.json(updatedMemory);
}
