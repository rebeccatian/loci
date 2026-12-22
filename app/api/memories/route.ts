import { NextResponse } from "next/server";
import type { MemoryRequest, SavedMemory } from "@/lib/memory";
import {
  mutateMemories,
  readMemories,
  validateMemory,
} from "./memory-store";

export const runtime = "nodejs";

export async function GET() {
  const memories = await readMemories();

  return NextResponse.json(memories);
}

export async function POST(request: Request) {
  const body = (await request.json()) as MemoryRequest;
  const validationError = validateMemory(body);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const nextMemory: SavedMemory = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    variant: body.variant,
    place: body.place,
    memoryDate: body.memoryDate,
    location: body.location,
    description: body.description,
    attachments: body.attachments,
  };

  await mutateMemories((memories) => memories.push(nextMemory));

  return NextResponse.json(nextMemory, { status: 201 });
}
