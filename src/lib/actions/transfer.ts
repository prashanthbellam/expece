"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { transferSchema } from "@/lib/validations";
import {
  DomainError,
  InsufficientBalanceError,
  NotFoundError,
  toActionError,
  type ActionResult,
} from "@/lib/errors";
import { toDecimal, formatINR } from "@/lib/money";
import { serializableTxn, chunkBalanceInTxn, parseDateOnly } from "./helpers";

/**
 * Move money between chunks. Creates a TRANSFER_OUT + TRANSFER_IN pair
 * linked by a shared transferGroupId, atomically. Transfers move money —
 * they never create it.
 */
export async function transferMoney(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = transferSchema.safeParse({
      fromChunkId: formData.get("fromChunkId"),
      toChunkId: formData.get("toChunkId"),
      amount: formData.get("amount"),
      date: formData.get("date"),
      description: formData.get("description"),
      notes: formData.get("notes") ?? "",
    });
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const { fromChunkId, toChunkId, amount, date, description, notes } = parsed.data;
    const transferAmount = toDecimal(amount);

    await serializableTxn(async (tx) => {
      const chunks = await tx.chunk.findMany({
        where: { id: { in: [fromChunkId, toChunkId] }, userId: user.id },
      });
      const from = chunks.find((c) => c.id === fromChunkId);
      const to = chunks.find((c) => c.id === toChunkId);
      if (!from || !to) throw new NotFoundError("Chunk");
      if (to.isArchived) {
        throw new DomainError(`Cannot transfer to archived chunk "${to.name}".`);
      }

      const balance = await chunkBalanceInTxn(tx, user.id, fromChunkId);
      if (transferAmount.greaterThan(balance)) {
        throw new InsufficientBalanceError(
          from.name,
          formatINR(balance),
          formatINR(transferAmount)
        );
      }

      const transferGroupId = randomUUID();
      const shared = {
        userId: user.id,
        amount: transferAmount,
        date: parseDateOnly(date),
        description,
        notes,
        transferGroupId,
      };

      await tx.transaction.create({
        data: {
          ...shared,
          chunkId: fromChunkId,
          relatedChunkId: toChunkId,
          type: "TRANSFER_OUT",
        },
      });
      await tx.transaction.create({
        data: {
          ...shared,
          chunkId: toChunkId,
          relatedChunkId: fromChunkId,
          type: "TRANSFER_IN",
        },
      });
    });

    revalidatePath("/", "layout");
    return { ok: true, message: `Transferred ${formatINR(transferAmount)}.` };
  } catch (err) {
    return toActionError(err);
  }
}
