import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import {
  TransactionTable,
  type TransactionRow,
} from "@/components/transactions/transaction-table";
import { requireUser } from "@/lib/auth";
import { serializeMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import type { Prisma, TransactionType } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Transactions" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

const VALID_TYPES: TransactionType[] = [
  "ALLOCATION",
  "EXPENSE",
  "WITHDRAWAL",
  "TRANSFER_IN",
  "TRANSFER_OUT",
  "REVERSAL",
];

export default async function TransactionsPage({
  searchParams,
}: PageProps<"/transactions">) {
  const sp = await searchParams;
  const user = await requireUser();

  const q = typeof sp.q === "string" ? sp.q : "";
  const type = typeof sp.type === "string" ? sp.type : "";
  const chunkId = typeof sp.chunk === "string" ? sp.chunk : "";
  const from = typeof sp.from === "string" ? sp.from : "";
  const to = typeof sp.to === "string" ? sp.to : "";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : "1") || 1);

  const where: Prisma.TransactionWhereInput = {
    userId: user.id,
    ...(type && VALID_TYPES.includes(type as TransactionType)
      ? { type: type as TransactionType }
      : {}),
    ...(chunkId ? { chunkId } : {}),
    ...(q
      ? {
          OR: [
            { description: { contains: q, mode: "insensitive" } },
            { notes: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(from || to
      ? {
          date: {
            ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
            ...(to ? { lte: new Date(`${to}T00:00:00.000Z`) } : {}),
          },
        }
      : {}),
  };

  const [transactions, total, chunks] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        chunk: { select: { name: true } },
        relatedChunk: { select: { name: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.transaction.count({ where }),
    prisma.chunk.findMany({
      where: { userId: user.id },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const rows: TransactionRow[] = transactions.map((t) => ({
    id: t.id,
    date: t.date,
    type: t.type,
    amount: serializeMoney(t.amount),
    description: t.description,
    notes: t.notes,
    chunkName: t.chunk.name,
    relatedChunkName: t.relatedChunk?.name ?? null,
  }));

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function pageHref(p: number): string {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (type) params.set("type", type);
    if (chunkId) params.set("chunk", chunkId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/transactions?${qs}` : "/transactions";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Transactions</h1>
        <p className="text-sm text-muted-foreground">
          Every financial movement, in one ledger. {total} record{total === 1 ? "" : "s"}.
        </p>
      </div>

      <TransactionFilters chunks={chunks} />

      <TransactionTable rows={rows} />

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            {page <= 1 ? (
              <Button variant="outline" size="sm" disabled>
                Previous
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link href={pageHref(page - 1)}>Previous</Link>
              </Button>
            )}
            {page >= totalPages ? (
              <Button variant="outline" size="sm" disabled>
                Next
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link href={pageHref(page + 1)}>Next</Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
