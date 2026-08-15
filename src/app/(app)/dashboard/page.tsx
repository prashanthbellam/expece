import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChunkCard } from "@/components/dashboard/chunk-card";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import {
  IncomeVsSpendingChart,
  SpendingByChunkChart,
} from "@/components/dashboard/charts";
import { ExpenseDialog } from "@/components/shared/expense-dialog";
import { PeriodFilter } from "@/components/shared/period-filter";
import { TransferDialog } from "@/components/shared/transfer-dialog";
import { requireUser } from "@/lib/auth";
import {
  getChunkStats,
  getDashboardSummary,
  getMonthlyIncomeVsSpending,
} from "@/lib/calculations";
import { serializeMoney } from "@/lib/money";
import { resolvePeriod } from "@/lib/periods";
import type { ChunkOption } from "@/types";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

async function DashboardContent({
  searchParams,
}: {
  searchParams: { period?: string; from?: string; to?: string };
}) {
  const user = await requireUser();
  const range = resolvePeriod(searchParams);

  const chunkStats = await getChunkStats(user.id, range);
  const [summary, monthly] = await Promise.all([
    getDashboardSummary(user.id, range, chunkStats),
    getMonthlyIncomeVsSpending(user.id, 6),
  ]);

  const chunkOptions: ChunkOption[] = chunkStats.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    balance: serializeMoney(c.balance),
  }));

  const spendingSlices = chunkStats.map((c) => ({
    name: c.name,
    value: Number(serializeMoney(c.periodSpent)),
  }));

  const monthlyRows = monthly.map((m) => ({
    month: m.month,
    income: Number(m.income),
    spent: Number(m.spent),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">{range.label}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PeriodFilter />
          <ExpenseDialog chunks={chunkOptions} />
          <TransferDialog chunks={chunkOptions} />
        </div>
      </div>

      <SummaryCards
        income={serializeMoney(summary.periodIncome)}
        allocated={serializeMoney(summary.periodAllocated)}
        spent={serializeMoney(summary.periodSpent)}
        unallocated={serializeMoney(summary.unallocated)}
        remaining={serializeMoney(summary.totalRemainingAcrossChunks)}
      />

      {Number(serializeMoney(summary.unallocated)) > 0 && (
        <div className="flex items-center justify-between rounded-lg border bg-card p-4">
          <p className="text-sm">
            You have{" "}
            <span className="font-semibold">
              ₹{Number(serializeMoney(summary.unallocated)).toLocaleString("en-IN")}
            </span>{" "}
            waiting to be allocated.
          </p>
          <Button asChild size="sm">
            <Link href="/allocate">Allocate Now</Link>
          </Button>
        </div>
      )}

      {chunkStats.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="text-sm text-muted-foreground">
            No chunks yet. Create your first money chunk to start allocating.
          </p>
          <Button asChild className="mt-4">
            <Link href="/chunks">Create a Chunk</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {chunkStats.map((c) => (
            <ChunkCard
              key={c.id}
              id={c.id}
              name={c.name}
              type={c.type}
              balance={serializeMoney(c.balance)}
              periodAllocated={serializeMoney(c.periodAllocated)}
              periodSpent={serializeMoney(c.periodSpent)}
              totalSpent={serializeMoney(c.totalSpent)}
              allChunks={chunkOptions}
            />
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <SpendingByChunkChart data={spendingSlices} />
        <IncomeVsSpendingChart data={monthlyRows} />
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-48" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-56" />
        ))}
      </div>
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const params = await searchParams;
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent
        searchParams={{
          period: typeof params.period === "string" ? params.period : undefined,
          from: typeof params.from === "string" ? params.from : undefined,
          to: typeof params.to === "string" ? params.to : undefined,
        }}
      />
    </Suspense>
  );
}
