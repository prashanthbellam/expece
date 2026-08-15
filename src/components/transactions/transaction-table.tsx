import { format } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Wallet, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatAmount } from "@/lib/format";
import { TRANSACTION_TYPE_LABELS, type TransactionType } from "@/types";
import { cn } from "@/lib/utils";

export interface TransactionRow {
  id: string;
  date: Date;
  type: TransactionType;
  amount: string;
  description: string;
  notes: string | null;
  chunkName: string;
  relatedChunkName: string | null;
}

const TYPE_ICON: Record<TransactionType, React.ComponentType<{ className?: string }>> = {
  ALLOCATION: ArrowDownLeft,
  EXPENSE: ArrowUpRight,
  WITHDRAWAL: Wallet,
  TRANSFER_IN: ArrowLeftRight,
  TRANSFER_OUT: ArrowLeftRight,
  REVERSAL: Undo2,
};

const INFLOW: TransactionType[] = ["ALLOCATION", "TRANSFER_IN"];

function signedAmount(row: TransactionRow): { text: string; positive: boolean } {
  const positive = INFLOW.includes(row.type);
  return {
    text: `${positive ? "+" : "−"}${formatAmount(row.amount)}`,
    positive,
  };
}

function chunkLabel(row: TransactionRow): string {
  if (row.type === "TRANSFER_OUT" && row.relatedChunkName) {
    return `${row.chunkName} → ${row.relatedChunkName}`;
  }
  if (row.type === "TRANSFER_IN" && row.relatedChunkName) {
    return `${row.relatedChunkName} → ${row.chunkName}`;
  }
  return row.chunkName;
}

export function TransactionTable({
  rows,
  showChunk = true,
}: {
  rows: TransactionRow[];
  showChunk?: boolean;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="text-sm text-muted-foreground">No transactions found.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Type</TableHead>
            {showChunk && <TableHead>Chunk</TableHead>}
            <TableHead>Description</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const { text, positive } = signedAmount(row);
            const Icon = TYPE_ICON[row.type];
            return (
              <TableRow key={row.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {format(row.date, "dd MMM yyyy")}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="gap-1 font-normal">
                    <Icon className="size-3" />
                    {TRANSACTION_TYPE_LABELS[row.type]}
                  </Badge>
                </TableCell>
                {showChunk && (
                  <TableCell className="whitespace-nowrap">{chunkLabel(row)}</TableCell>
                )}
                <TableCell className="max-w-64">
                  <p className="truncate">{row.description}</p>
                  {row.notes && (
                    <p className="truncate text-xs text-muted-foreground">{row.notes}</p>
                  )}
                </TableCell>
                <TableCell
                  className={cn(
                    "whitespace-nowrap text-right font-medium tabular-nums",
                    positive ? "text-green-700 dark:text-green-400" : ""
                  )}
                >
                  {text}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
