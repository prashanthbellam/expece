import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExpenseDialog } from "@/components/shared/expense-dialog";
import { TransferDialog } from "@/components/shared/transfer-dialog";
import {
  TransactionTable,
  type TransactionRow,
} from "@/components/transactions/transaction-table";
import { requireUser } from "@/lib/auth";
import { getChunkStats, getMonthlySpending } from "@/lib/calculations";
import { formatAmount } from "@/lib/format";
import { serializeMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { resolvePeriod } from "@/lib/periods";
import { CHUNK_TYPE_LABELS, type ChunkOption, type TransactionType } from "@/types";

export const metadata: Metadata = { title: "Chunk Details" };
export const dynamic = "force-dynamic";

const TYPE_FILTERS = [
  { key: "all", label: "All" },
  { key: "ALLOCATION", label: "Allocation" },
  { key: "EXPENSE", label: "Expense" },
  { key: "WITHDRAWAL", label: "Withdrawal" },
  { key: "TRANSFER_IN", label: "Transfer In" },
  { key: "TRANSFER_OUT", label: "Transfer Out" },
] as const;

export default async function ChunkDetailPage({
  params,
  searchParams,
}: PageProps<"/chunks/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const typeFilter = typeof sp.type === "string" ? sp.type : "all";

  const user = await requireUser();
  const range = resolvePeriod({ period: "all" });
  const allStats = await getChunkStats(user.id, range, { includeArchived: true });
  const chunk = allStats.find((c) => c.id === id);
  if (!chunk) notFound();

  const [transactions, monthly] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        userId: user.id,
        chunkId: id,
        ...(typeFilter !== "all" ? { type: typeFilter as TransactionType } : {}),
      },
      include: { relatedChunk: { select: { name: true } } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 200,
    }),
    getMonthlySpending(user.id, id),
  ]);

  const rows: TransactionRow[] = transactions.map((t) => ({
    id: t.id,
    date: t.date,
    type: t.type,
    amount: serializeMoney(t.amount),
    description: t.description,
    notes: t.notes,
    chunkName: chunk.name,
    relatedChunkName: t.relatedChunk?.name ?? null,
  }));

  const activeOptions: ChunkOption[] = allStats
    .filter((c) => !c.isArchived)
    .map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      balance: serializeMoney(c.balance),
    }));

  const lifetimeSpent = monthly.reduce((acc, m) => acc + Number(serializeMoney(m.spent)), 0);

  const stats = [
    { label: "Current Balance", value: chunk.balance },
    { label: "Total Allocated", value: chunk.totalAllocated },
    { label: "Total Spent", value: chunk.totalSpent },
    { label: "Transferred In", value: chunk.totalTransferredIn },
    { label: "Transferred Out", value: chunk.totalTransferredOut },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" aria-label="Back to chunks">
            <Link href="/chunks">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{chunk.name}</h1>
              <Badge variant="secondary">{CHUNK_TYPE_LABELS[chunk.type]}</Badge>
              {chunk.isArchived && <Badge variant="outline">Archived</Badge>}
            </div>
            {chunk.description && (
              <p className="text-sm text-muted-foreground">{chunk.description}</p>
            )}
          </div>
        </div>
        {!chunk.isArchived && (
          <div className="flex gap-2">
            <ExpenseDialog chunks={activeOptions} defaultChunkId={chunk.id} />
            <TransferDialog chunks={activeOptions} defaultFromChunkId={chunk.id} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="mt-1 text-lg font-semibold tracking-tight">
                {formatAmount(serializeMoney(s.value))}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1">
            {TYPE_FILTERS.map((f) => (
              <Button
                key={f.key}
                asChild
                size="sm"
                variant={typeFilter === f.key ? "default" : "ghost"}
              >
                <Link
                  href={
                    f.key === "all"
                      ? `/chunks/${chunk.id}`
                      : `/chunks/${chunk.id}?type=${f.key}`
                  }
                >
                  {f.label}
                </Link>
              </Button>
            ))}
          </div>
          <TransactionTable rows={rows} showChunk={false} />
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Monthly Spending</CardTitle>
          </CardHeader>
          <CardContent>
            {monthly.length === 0 ? (
              <p className="text-sm text-muted-foreground">No spending yet.</p>
            ) : (
              <div className="space-y-2 text-sm">
                {monthly.map((m) => {
                  const [y, mo] = m.month.split("-").map(Number);
                  const label = new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString(
                    "en-IN",
                    { month: "long", year: "numeric" }
                  );
                  return (
                    <div key={m.month} className="flex justify-between">
                      <span className="text-muted-foreground">{label}</span>
                      <span className="tabular-nums">
                        {formatAmount(serializeMoney(m.spent))}
                      </span>
                    </div>
                  );
                })}
                <div className="flex justify-between border-t pt-2 font-medium">
                  <span>Lifetime Total</span>
                  <span className="tabular-nums">{formatAmount(lifetimeSpent)}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
