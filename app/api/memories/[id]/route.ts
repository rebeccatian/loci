import { NextResponse } from "next/server";
import type { MemoryRequest, SavedMemory } from "@/lib/memory";
import {
  mutateMemories,
  validateMemory,
} from "../memory-store";

export const runtime = "nodejs";

type MemoryRouteContext = { params: Promise<{ id: string }> };

export async function PUT(
  request: Request,
  { params }: MemoryRouteContext
) {
  const { id } = await params;
  const body = (await request.json()) as MemoryRequest;
  const validationError = validateMemory(body);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const updatedMemory = await mutateMemories((memories) => {
    const memoryIndex = memories.findIndex((memory) => memory.id === id);
    if (memoryIndex === -1) return;

    const updatedMemory: SavedMemory = {
      ...memories[memoryIndex],
      variant: "edit",
      place: body.place,
      memoryDate: body.memoryDate,
      location: body.location,
      description: body.description,
      attachments: body.attachments,
      updatedAt: new Date().toISOString(),
    };
    memories[memoryIndex] = updatedMemory;
    return updatedMemory;
  });

  if (!updatedMemory) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }

  return NextResponse.json(updatedMemory);
}

export async function DELETE(_request: Request, { params }: MemoryRouteContext) {
  const { id } = await params;

  await mutateMemories((memories) => {
    const memoryIndex = memories.findIndex((memory) => memory.id === id);
    if (memoryIndex === -1) return;

    memories.splice(memoryIndex, 1);
    return true;
  });

  return new NextResponse(null, { status: 204 });
}
