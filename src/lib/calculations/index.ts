import "server-only";
import { prisma } from "@/lib/prisma";
import { Prisma, TransactionType, type ChunkType } from "@/generated/prisma/client";
import { ZERO } from "@/lib/money";
import type { PeriodRange } from "@/lib/periods";
import { dateFilter } from "@/lib/periods";

/**
 * All balances are derived from the transaction ledger — nothing is stored.
 *
 * chunkBalance = ALLOCATION + TRANSFER_IN − EXPENSE − WITHDRAWAL − TRANSFER_OUT
 * unallocated  = Σ incomes − Σ ALLOCATION
 *
 * NOTE: REVERSAL is reserved for future correction support and is not
 * created by v1; it is excluded from all aggregates.
 */

const INFLOW_TYPES: TransactionType[] = ["ALLOCATION", "TRANSFER_IN"];
const OUTFLOW_TYPES: TransactionType[] = ["EXPENSE", "WITHDRAWAL", "TRANSFER_OUT"];
const SPEND_TYPES: TransactionType[] = ["EXPENSE", "WITHDRAWAL"];

type SumsByType = Partial<Record<TransactionType, Prisma.Decimal>>;

function balanceFrom(sums: SumsByType): Prisma.Decimal {
  let balance = ZERO;
  for (const t of INFLOW_TYPES) balance = balance.add(sums[t] ?? ZERO);
  for (const t of OUTFLOW_TYPES) balance = balance.sub(sums[t] ?? ZERO);
  return balance;
}

async function sumsByChunkAndType(
  userId: string,
  range?: PeriodRange
): Promise<Map<string, SumsByType>> {
  const grouped = await prisma.transaction.groupBy({
    by: ["chunkId", "type"],
    where: {
      userId,
      type: { not: "REVERSAL" },
      ...(range && dateFilter(range) ? { date: dateFilter(range) } : {}),
    },
    _sum: { amount: true },
  });

  const map = new Map<string, SumsByType>();
  for (const row of grouped) {
    const entry = map.get(row.chunkId) ?? {};
    entry[row.type] = row._sum.amount ?? ZERO;
    map.set(row.chunkId, entry);
  }
  return map;
}

export interface ChunkStats {
  id: string;
  name: string;
  description: string | null;
  type: ChunkType;
  isArchived: boolean;
  /** All-time current balance */
  balance: Prisma.Decimal;
  /** All-time totals */
  totalAllocated: Prisma.Decimal;
  totalSpent: Prisma.Decimal;
  totalTransferredIn: Prisma.Decimal;
  totalTransferredOut: Prisma.Decimal;
  /** Totals within the selected period */
  periodAllocated: Prisma.Decimal;
  periodSpent: Prisma.Decimal;
}

export async function getChunkStats(
  userId: string,
  range: PeriodRange,
  opts: { includeArchived?: boolean } = {}
): Promise<ChunkStats[]> {
  const [chunks, allTime, inPeriod] = await Promise.all([
    prisma.chunk.findMany({
      where: { userId, ...(opts.includeArchived ? {} : { isArchived: false }) },
      orderBy: { createdAt: "asc" },
    }),
    sumsByChunkAndType(userId),
    sumsByChunkAndType(userId, range),
  ]);

  return chunks.map((chunk) => {
    const all = allTime.get(chunk.id) ?? {};
    const period = inPeriod.get(chunk.id) ?? {};
    return {
      id: chunk.id,
      name: chunk.name,
      description: chunk.description,
      type: chunk.type,
      isArchived: chunk.isArchived,
      balance: balanceFrom(all),
      totalAllocated: all.ALLOCATION ?? ZERO,
      totalSpent: (all.EXPENSE ?? ZERO).add(all.WITHDRAWAL ?? ZERO),
      totalTransferredIn: all.TRANSFER_IN ?? ZERO,
      totalTransferredOut: all.TRANSFER_OUT ?? ZERO,
      periodAllocated: period.ALLOCATION ?? ZERO,
      periodSpent: (period.EXPENSE ?? ZERO).add(period.WITHDRAWAL ?? ZERO),
    };
  });
}

/** Current balance of a single chunk (all-time, ledger-derived). */
export async function getChunkBalance(
  userId: string,
  chunkId: string
): Promise<Prisma.Decimal> {
  const grouped = await prisma.transaction.groupBy({
    by: ["type"],
    where: { userId, chunkId, type: { not: "REVERSAL" } },
    _sum: { amount: true },
  });
  const sums: SumsByType = {};
  for (const row of grouped) sums[row.type] = row._sum.amount ?? ZERO;
  return balanceFrom(sums);
}

/** Income not yet allocated to any chunk (all-time — a pool, not a period figure). */
export async function getUnallocatedMoney(userId: string): Promise<Prisma.Decimal> {
  const [incomeAgg, allocationAgg] = await Promise.all([
    prisma.income.aggregate({ where: { userId }, _sum: { amount: true } }),
    prisma.transaction.aggregate({
      where: { userId, type: "ALLOCATION" },
      _sum: { amount: true },
    }),
  ]);
  return (incomeAgg._sum.amount ?? ZERO).sub(allocationAgg._sum.amount ?? ZERO);
}

export interface DashboardSummary {
  periodIncome: Prisma.Decimal;
  periodAllocated: Prisma.Decimal;
  periodSpent: Prisma.Decimal;
  unallocated: Prisma.Decimal;
  totalRemainingAcrossChunks: Prisma.Decimal;
}

export async function getDashboardSummary(
  userId: string,
  range: PeriodRange,
  chunkStats: ChunkStats[]
): Promise<DashboardSummary> {
  const df = dateFilter(range);
  const [incomeAgg, allocationAgg, spentAgg, unallocated] = await Promise.all([
    prisma.income.aggregate({
      where: { userId, ...(df ? { date: df } : {}) },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId, type: "ALLOCATION", ...(df ? { date: df } : {}) },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId, type: { in: SPEND_TYPES }, ...(df ? { date: df } : {}) },
      _sum: { amount: true },
    }),
    getUnallocatedMoney(userId),
  ]);

  const totalRemainingAcrossChunks = chunkStats.reduce<Prisma.Decimal>(
    (acc, c) => acc.add(c.balance),
    ZERO
  );

  return {
    periodIncome: incomeAgg._sum.amount ?? ZERO,
    periodAllocated: allocationAgg._sum.amount ?? ZERO,
    periodSpent: spentAgg._sum.amount ?? ZERO,
    unallocated,
    totalRemainingAcrossChunks,
  };
}

export interface MonthlyBreakdownRow {
  month: string; // "2026-08"
  spent: Prisma.Decimal;
}

/** Per-month spending for one chunk (for the lifetime breakdown view). */
export async function getMonthlySpending(
  userId: string,
  chunkId?: string
): Promise<MonthlyBreakdownRow[]> {
  const rows = await prisma.$queryRaw<{ month: string; spent: string }[]>`
    SELECT to_char(date_trunc('month', date), 'YYYY-MM') AS month,
           SUM(amount)::text AS spent
    FROM transactions
    WHERE "userId" = ${userId}::uuid
      AND type IN ('EXPENSE', 'WITHDRAWAL')
      ${chunkId ? Prisma.sql`AND "chunkId" = ${chunkId}` : Prisma.empty}
    GROUP BY 1
    ORDER BY 1 DESC
  `;
  return rows.map((r) => ({ month: r.month, spent: new Prisma.Decimal(r.spent) }));
}

/** Monthly income vs spending across the whole account (for charts). */
export async function getMonthlyIncomeVsSpending(
  userId: string,
  monthsBack = 6
): Promise<{ month: string; income: string; spent: string }[]> {
  const rows = await prisma.$queryRaw<{ month: string; income: string; spent: string }[]>`
    WITH months AS (
      SELECT to_char(date_trunc('month', now()) - (interval '1 month' * s), 'YYYY-MM') AS month
      FROM generate_series(0, ${monthsBack - 1}) s
    ),
    inc AS (
      SELECT to_char(date_trunc('month', date), 'YYYY-MM') AS month, SUM(amount) AS total
      FROM incomes WHERE "userId" = ${userId}::uuid GROUP BY 1
    ),
    sp AS (
      SELECT to_char(date_trunc('month', date), 'YYYY-MM') AS month, SUM(amount) AS total
      FROM transactions
      WHERE "userId" = ${userId}::uuid AND type IN ('EXPENSE', 'WITHDRAWAL')
      GROUP BY 1
    )
    SELECT m.month,
           COALESCE(inc.total, 0)::text AS income,
           COALESCE(sp.total, 0)::text AS spent
    FROM months m
    LEFT JOIN inc ON inc.month = m.month
    LEFT JOIN sp ON sp.month = m.month
    ORDER BY m.month ASC
  `;
  return rows;
}
