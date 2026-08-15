"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { allocateMoney } from "@/lib/actions/allocate";
import { formatAmount } from "@/lib/format";
import type { ChunkOption } from "@/types";

interface AllocationFormProps {
  chunks: ChunkOption[];
  /** Unallocated pool, serialized decimal string. */
  available: string;
}

export function AllocationForm({ chunks, available }: AllocationFormProps) {
  const router = useRouter();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const availableNum = Number(available);

  const total = useMemo(
    () =>
      Object.values(amounts).reduce((acc, v) => {
        const n = Number(v);
        return acc + (isNaN(n) || n < 0 ? 0 : n);
      }, 0),
    [amounts]
  );
  const remaining = availableNum - total;
  const over = remaining < 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const lines = Object.entries(amounts)
      .filter(([, v]) => Number(v) > 0)
      .map(([chunkId, amount]) => ({ chunkId, amount: Number(amount).toFixed(2) }));

    if (lines.length === 0) {
      setError("Enter an amount for at least one chunk.");
      return;
    }
    if (over) {
      setError(`You only have ${formatAmount(available)} available.`);
      return;
    }

    startTransition(async () => {
      const result = await allocateMoney({
        date,
        description: description || undefined,
        lines,
      });
      if (result.ok) {
        toast.success(result.message ?? "Allocation complete.");
        setAmounts({});
        setDescription("");
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle className="text-base">Allocate Money</CardTitle>
        <CardDescription>
          Divide your available money among chunks. You cannot allocate more than you
          have.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-md bg-muted p-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Available Money</span>
              <span className="font-medium">{formatAmount(available)}</span>
            </div>
          </div>

          <div className="space-y-3">
            {chunks.map((chunk) => (
              <div key={chunk.id} className="flex items-center gap-3">
                <Label htmlFor={`alloc-${chunk.id}`} className="w-40 shrink-0 truncate">
                  {chunk.name}
                </Label>
                <Input
                  id={`alloc-${chunk.id}`}
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  placeholder="0"
                  value={amounts[chunk.id] ?? ""}
                  onChange={(e) =>
                    setAmounts((prev) => ({ ...prev, [chunk.id]: e.target.value }))
                  }
                />
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total to allocate</span>
              <span className="font-medium tabular-nums">{formatAmount(total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Remaining to allocate</span>
              <span
                className={`font-medium tabular-nums ${over ? "text-destructive" : ""}`}
              >
                {formatAmount(remaining)}
              </span>
            </div>
          </div>

          {over && (
            <p role="alert" className="text-sm text-destructive">
              You only have {formatAmount(available)} available.
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="alloc-date">Date</Label>
              <Input
                id="alloc-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="alloc-description">Description (optional)</Label>
              <Input
                id="alloc-description"
                maxLength={200}
                placeholder="e.g. August allocation"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" disabled={pending || over || total <= 0}>
            {pending && <Spinner />}
            Allocate {total > 0 ? formatAmount(total) : ""}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
