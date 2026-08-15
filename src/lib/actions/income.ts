"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { incomeSchema } from "@/lib/validations";
import { toActionError, type ActionResult } from "@/lib/errors";
import { toDecimal, formatINR } from "@/lib/money";
import { parseDateOnly } from "./helpers";

export async function addIncome(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = incomeSchema.safeParse({
      amount: formData.get("amount"),
      source: formData.get("source"),
      date: formData.get("date"),
      notes: formData.get("notes") ?? "",
    });
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const income = await prisma.income.create({
      data: {
        userId: user.id,
        amount: toDecimal(parsed.data.amount),
        source: parsed.data.source,
        date: parseDateOnly(parsed.data.date),
        notes: parsed.data.notes,
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, message: `Income of ${formatINR(income.amount)} recorded.` };
  } catch (err) {
    return toActionError(err);
  }
}
