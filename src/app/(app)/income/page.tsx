import type { Metadata } from "next";
import Link from "next/link";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { IncomeForm } from "@/components/income/income-form";
import { requireUser } from "@/lib/auth";
import { getUnallocatedMoney } from "@/lib/calculations";
import { formatAmount } from "@/lib/format";
import { serializeMoney } from "@/lib/money";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Income" };
export const dynamic = "force-dynamic";

export default async function IncomePage() {
  const user = await requireUser();
  const [incomes, unallocated] = await Promise.all([
    prisma.income.findMany({
      where: { userId: user.id },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 100,
    }),
    getUnallocatedMoney(user.id),
  ]);

  const unallocatedStr = serializeMoney(unallocated);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Income</h1>
          <p className="text-sm text-muted-foreground">
            Record money entering the system, then allocate it into chunks.
          </p>
        </div>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div>
              <p className="text-xs text-muted-foreground">Available / Unallocated</p>
              <p className="text-xl font-semibold tracking-tight">
                {formatAmount(unallocatedStr)}
              </p>
            </div>
            {Number(unallocatedStr) > 0 && (
              <Button asChild size="sm">
                <Link href="/allocate">Allocate</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <IncomeForm />

        <div className="space-y-3">
          <h2 className="text-lg font-medium">Income History</h2>
          {incomes.length === 0 ? (
            <div className="rounded-lg border border-dashed p-10 text-center">
              <p className="text-sm text-muted-foreground">No income recorded yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {incomes.map((income) => (
                    <TableRow key={income.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {format(income.date, "dd MMM yyyy")}
                      </TableCell>
                      <TableCell>{income.source}</TableCell>
                      <TableCell className="max-w-56 truncate text-muted-foreground">
                        {income.notes ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-medium tabular-nums text-green-700 dark:text-green-400">
                        +{formatAmount(serializeMoney(income.amount))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
