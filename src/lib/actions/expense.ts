"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { expenseSchema } from "@/lib/validations";
import {
  InsufficientBalanceError,
  NotFoundError,
  toActionError,
  type ActionResult,
} from "@/lib/errors";
import { toDecimal, formatINR } from "@/lib/money";
import { serializableTxn, chunkBalanceInTxn, parseDateOnly } from "./helpers";

/**
 * Record spending from a chunk. For savings-type chunks (SAVINGS,
 * INVESTMENT, LIQUID_FUND) the transaction is recorded as a WITHDRAWAL —
 * same ledger math, distinct type in history.
 */
export async function addExpense(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = expenseSchema.safeParse({
      chunkId: formData.get("chunkId"),
      amount: formData.get("amount"),
      date: formData.get("date"),
      description: formData.get("description"),
      notes: formData.get("notes") ?? "",
    });
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const { chunkId, amount, date, description, notes } = parsed.data;
    const expenseAmount = toDecimal(amount);

    await serializableTxn(async (tx) => {
      const chunk = await tx.chunk.findFirst({
        where: { id: chunkId, userId: user.id, isArchived: false },
      });
      if (!chunk) throw new NotFoundError("Chunk");

      const balance = await chunkBalanceInTxn(tx, user.id, chunkId);
      if (expenseAmount.greaterThan(balance)) {
        throw new InsufficientBalanceError(
          chunk.name,
          formatINR(balance),
          formatINR(expenseAmount)
        );
      }

      const isSavingsType = ["SAVINGS", "INVESTMENT", "LIQUID_FUND"].includes(chunk.type);
      await tx.transaction.create({
        data: {
          userId: user.id,
          chunkId,
          type: isSavingsType ? "WITHDRAWAL" : "EXPENSE",
          amount: expenseAmount,
          date: parseDateOnly(date),
          description,
          notes,
        },
      });
    });

    revalidatePath("/", "layout");
    return { ok: true, message: `Expense of ${formatINR(expenseAmount)} recorded.` };
  } catch (err) {
    return toActionError(err);
  }
}
