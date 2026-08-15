"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { chunkSchema } from "@/lib/validations";
import { NotFoundError, toActionError, type ActionResult } from "@/lib/errors";

export async function createChunk(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = chunkSchema.safeParse({
      name: formData.get("name"),
      description: formData.get("description") ?? "",
      type: formData.get("type"),
    });
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const existing = await prisma.chunk.findUnique({
      where: { userId_name: { userId: user.id, name: parsed.data.name } },
    });
    if (existing) {
      return { ok: false, error: `A chunk named "${parsed.data.name}" already exists.` };
    }

    await prisma.chunk.create({
      data: { userId: user.id, ...parsed.data },
    });

    revalidatePath("/", "layout");
    return { ok: true, message: `Chunk "${parsed.data.name}" created.` };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateChunk(
  chunkId: string,
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = chunkSchema.safeParse({
      name: formData.get("name"),
      description: formData.get("description") ?? "",
      type: formData.get("type"),
    });
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const chunk = await prisma.chunk.findFirst({
      where: { id: chunkId, userId: user.id },
    });
    if (!chunk) throw new NotFoundError("Chunk");

    const duplicate = await prisma.chunk.findFirst({
      where: { userId: user.id, name: parsed.data.name, id: { not: chunkId } },
    });
    if (duplicate) {
      return { ok: false, error: `A chunk named "${parsed.data.name}" already exists.` };
    }

    await prisma.chunk.update({
      where: { id: chunkId },
      data: parsed.data,
    });

    revalidatePath("/", "layout");
    return { ok: true, message: "Chunk updated." };
  } catch (err) {
    return toActionError(err);
  }
}

export async function setChunkArchived(
  chunkId: string,
  archived: boolean
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const chunk = await prisma.chunk.findFirst({
      where: { id: chunkId, userId: user.id },
    });
    if (!chunk) throw new NotFoundError("Chunk");

    await prisma.chunk.update({
      where: { id: chunkId },
      data: { isArchived: archived },
    });

    revalidatePath("/", "layout");
    return {
      ok: true,
      message: archived ? `"${chunk.name}" archived.` : `"${chunk.name}" restored.`,
    };
  } catch (err) {
    return toActionError(err);
  }
}
