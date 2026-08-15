import Link from "next/link";
import { Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TransferDialog } from "@/components/shared/transfer-dialog";
import { formatAmount } from "@/lib/format";
import { CHUNK_TYPE_LABELS, type ChunkOption, type ChunkType } from "@/types";

interface ChunkCardProps {
  id: string;
  name: string;
  type: ChunkType;
  balance: string;
  periodAllocated: string;
  periodSpent: string;
  totalSpent: string;
  /** All active chunks, for the transfer dialog. */
  allChunks: ChunkOption[];
}

export function ChunkCard({
  id,
  name,
  type,
  balance,
  periodAllocated,
  periodSpent,
  totalSpent,
  allChunks,
}: ChunkCardProps) {
  const allocatedNum = Number(periodAllocated);
  const spentNum = Number(periodSpent);
  const balanceNum = Number(balance);
  const pct = allocatedNum > 0 ? Math.min(100, Math.round((spentNum / allocatedNum) * 100)) : 0;
  const hasLeftover = balanceNum > 0;

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">
            <Link href={`/chunks/${id}`} className="hover:underline underline-offset-4">
              {name}
            </Link>
          </CardTitle>
          <Badge variant="secondary">{CHUNK_TYPE_LABELS[type]}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <div>
          <p className="text-xs text-muted-foreground">Remaining</p>
          <p className="text-2xl font-semibold tracking-tight">{formatAmount(balance)}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Spent this period</p>
            <p>{formatAmount(periodSpent)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Lifetime spent</p>
            <p>{formatAmount(totalSpent)}</p>
          </div>
        </div>
        {allocatedNum > 0 && (
          <div className="space-y-1">
            <Progress value={pct} aria-label={`${pct}% of period allocation spent`} />
            <p className="text-xs text-muted-foreground">
              {formatAmount(periodSpent)} / {formatAmount(periodAllocated)} spent · {pct}%
            </p>
          </div>
        )}
        {hasLeftover && (
          <div className="mt-auto flex items-center justify-between gap-2 rounded-md bg-muted p-2.5">
            <p className="flex items-center gap-1.5 text-xs">
              <Lightbulb className="size-3.5 shrink-0 text-amber-500" />
              You have {formatAmount(balance)} left.
            </p>
            <TransferDialog
              chunks={allChunks}
              defaultFromChunkId={id}
              trigger={
                <Button size="sm" variant="outline" className="h-7 text-xs">
                  Transfer
                </Button>
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
