"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { allocationSchema } from "@/lib/validations";
import {
  InsufficientUnallocatedError,
  NotFoundError,
  toActionError,
  type ActionResult,
} from "@/lib/errors";
import { toDecimal, formatINR, ZERO } from "@/lib/money";
import { serializableTxn, unallocatedInTxn, parseDateOnly } from "./helpers";

export interface AllocationInput {
  date: string;
  description?: string;
  lines: { chunkId: string; amount: string }[];
}

export async function allocateMoney(input: AllocationInput): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = allocationSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const { date, description, lines } = parsed.data;
    const total = lines.reduce((acc, l) => acc.add(toDecimal(l.amount)), ZERO);

    await serializableTxn(async (tx) => {
      // All target chunks must belong to the user and be active.
      const chunkIds = lines.map((l) => l.chunkId);
      const chunks = await tx.chunk.findMany({
        where: { id: { in: chunkIds }, userId: user.id, isArchived: false },
      });
      if (chunks.length !== new Set(chunkIds).size) {
        throw new NotFoundError("Chunk");
      }

      const available = await unallocatedInTxn(tx, user.id);
      if (total.greaterThan(available)) {
        throw new InsufficientUnallocatedError(formatINR(available), formatINR(total));
      }

      const chunkById = new Map(chunks.map((c) => [c.id, c]));
      await tx.transaction.createMany({
        data: lines.map((line) => ({
          userId: user.id,
          chunkId: line.chunkId,
          type: "ALLOCATION" as const,
          amount: toDecimal(line.amount),
          date: parseDateOnly(date),
          description:
            description ?? `Allocation to ${chunkById.get(line.chunkId)?.name ?? "chunk"}`,
        })),
      });
    });

    revalidatePath("/", "layout");
    return { ok: true, message: `Allocated ${formatINR(total)} across ${lines.length} chunk(s).` };
  } catch (err) {
    return toActionError(err);
  }
}
