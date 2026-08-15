"use client";

import { useActionState, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { transferMoney } from "@/lib/actions/transfer";
import type { ActionResult } from "@/lib/errors";
import { formatAmount } from "@/lib/format";
import type { ChunkOption } from "@/types";

interface TransferDialogProps {
  chunks: ChunkOption[];
  defaultFromChunkId?: string;
  trigger?: React.ReactNode;
}

export function TransferDialog({ chunks, defaultFromChunkId, trigger }: TransferDialogProps) {
  const [open, setOpen] = useState(false);
  const [fromChunkId, setFromChunkId] = useState(defaultFromChunkId ?? "");
  const [toChunkId, setToChunkId] = useState("");
  const [amount, setAmount] = useState("");
  const [state, formAction, pending] = useActionState(
    async (prev: ActionResult | null, formData: FormData) => {
      const result = await transferMoney(prev, formData);
      if (result.ok) {
        toast.success(result.message ?? "Transfer complete.");
        setOpen(false);
        setAmount("");
      }
      return result;
    },
    null
  );

  const from = useMemo(
    () => chunks.find((c) => c.id === fromChunkId),
    [chunks, fromChunkId]
  );
  const fromBalance = from ? Number(from.balance) : null;
  const amountNum = Number(amount);
  const overdrawn =
    fromBalance !== null && amount !== "" && !isNaN(amountNum) && amountNum > fromBalance;
  const sameChunk = fromChunkId !== "" && fromChunkId === toChunkId;

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? <Button variant="outline">Transfer</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer Money</DialogTitle>
          <DialogDescription>
            Move money between chunks. Transfers never change your total.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="transfer-from">From</Label>
              <Select name="fromChunkId" value={fromChunkId} onValueChange={setFromChunkId} required>
                <SelectTrigger id="transfer-from" className="w-full">
                  <SelectValue placeholder="Source" />
                </SelectTrigger>
                <SelectContent>
                  {chunks.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} — {formatAmount(c.balance)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="transfer-to">To</Label>
              <Select name="toChunkId" value={toChunkId} onValueChange={setToChunkId} required>
                <SelectTrigger id="transfer-to" className="w-full">
                  <SelectValue placeholder="Destination" />
                </SelectTrigger>
                <SelectContent>
                  {chunks
                    .filter((c) => c.id !== fromChunkId)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="transfer-amount">Amount (₹)</Label>
            <Input
              id="transfer-amount"
              name="amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
            {from && (
              <p className="text-xs text-muted-foreground">
                Available in {from.name}: {formatAmount(from.balance)}
              </p>
            )}
            {overdrawn && (
              <p className="text-xs text-destructive">
                Cannot transfer more than the available balance.
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="transfer-date">Date</Label>
            <Input id="transfer-date" name="date" type="date" required defaultValue={today} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="transfer-description">Reason</Label>
            <Input
              id="transfer-description"
              name="description"
              required
              maxLength={200}
              placeholder="e.g. August leftover"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="transfer-notes">Notes (optional)</Label>
            <Textarea id="transfer-notes" name="notes" maxLength={500} rows={2} />
          </div>
          {state && !state.ok && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="submit"
              disabled={pending || !fromChunkId || !toChunkId || sameChunk || overdrawn}
            >
              {pending && <Spinner />}
              Transfer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
