import "server-only";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

type TxnClient = Prisma.TransactionClient;

/**
 * Run a function inside a SERIALIZABLE database transaction, retrying on
 * serialization conflicts (P2034). This closes the check-then-write race on
 * balance validations: two concurrent operations cannot both pass a balance
 * check and overdraw a chunk.
 */
export async function serializableTxn<T>(
  fn: (tx: TxnClient) => Promise<T>,
  maxRetries = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await prisma.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (err) {
      lastError = err;
      const isConflict =
        err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2034";
      if (!isConflict) throw err;
    }
  }
  throw lastError;
}

/** Ledger-derived balance of a chunk, computed inside a transaction. */
export async function chunkBalanceInTxn(
  tx: TxnClient,
  userId: string,
  chunkId: string
): Promise<Prisma.Decimal> {
  const grouped = await tx.transaction.groupBy({
    by: ["type"],
    where: { userId, chunkId, type: { not: "REVERSAL" } },
    _sum: { amount: true },
  });
  let balance = new Prisma.Decimal(0);
  for (const row of grouped) {
    const amount = row._sum.amount ?? new Prisma.Decimal(0);
    if (row.type === "ALLOCATION" || row.type === "TRANSFER_IN") {
      balance = balance.add(amount);
    } else {
      balance = balance.sub(amount);
    }
  }
  return balance;
}

/** Unallocated pool computed inside a transaction. */
export async function unallocatedInTxn(
  tx: TxnClient,
  userId: string
): Promise<Prisma.Decimal> {
  const [incomeAgg, allocationAgg] = await Promise.all([
    tx.income.aggregate({ where: { userId }, _sum: { amount: true } }),
    tx.transaction.aggregate({
      where: { userId, type: "ALLOCATION" },
      _sum: { amount: true },
    }),
  ]);
  const zero = new Prisma.Decimal(0);
  return (incomeAgg._sum.amount ?? zero).sub(allocationAgg._sum.amount ?? zero);
}

/** Parse a YYYY-MM-DD string as a UTC date (matches @db.Date storage). */
export function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}
