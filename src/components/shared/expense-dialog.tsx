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
import { addExpense } from "@/lib/actions/expense";
import type { ActionResult } from "@/lib/errors";
import { formatAmount } from "@/lib/format";
import { SAVINGS_CHUNK_TYPES, type ChunkOption } from "@/types";

interface ExpenseDialogProps {
  chunks: ChunkOption[];
  defaultChunkId?: string;
  trigger?: React.ReactNode;
}

export function ExpenseDialog({ chunks, defaultChunkId, trigger }: ExpenseDialogProps) {
  const [open, setOpen] = useState(false);
  const [chunkId, setChunkId] = useState(defaultChunkId ?? "");
  const [amount, setAmount] = useState("");
  const [state, formAction, pending] = useActionState(
    async (prev: ActionResult | null, formData: FormData) => {
      const result = await addExpense(prev, formData);
      if (result.ok) {
        toast.success(result.message ?? "Expense recorded.");
        setOpen(false);
        setAmount("");
      }
      return result;
    },
    null
  );

  const selected = useMemo(() => chunks.find((c) => c.id === chunkId), [chunks, chunkId]);
  const isSavings = selected ? SAVINGS_CHUNK_TYPES.includes(selected.type) : false;
  const balance = selected ? Number(selected.balance) : null;
  const amountNum = Number(amount);
  const remainingAfter =
    balance !== null && amount && !isNaN(amountNum) ? balance - amountNum : null;

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? <Button>Add Expense</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isSavings ? "Withdraw Money" : "Add Expense"}</DialogTitle>
          <DialogDescription>
            {isSavings
              ? "Withdrawing from a savings-type chunk — a reason is required."
              : "Record spending from a chunk."}
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="expense-chunk">Chunk</Label>
            <Select name="chunkId" value={chunkId} onValueChange={setChunkId} required>
              <SelectTrigger id="expense-chunk" className="w-full">
                <SelectValue placeholder="Select a chunk" />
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
            <Label htmlFor="expense-amount">Amount (₹)</Label>
            <Input
              id="expense-amount"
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
          </div>
          {selected && (
            <div className="rounded-md bg-muted p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{selected.name} balance</span>
                <span>{formatAmount(selected.balance)}</span>
              </div>
              {remainingAfter !== null && (
                <div className="mt-1 flex justify-between">
                  <span className="text-muted-foreground">Remaining after</span>
                  <span className={remainingAfter < 0 ? "text-destructive font-medium" : ""}>
                    {formatAmount(remainingAfter)}
                  </span>
                </div>
              )}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="expense-date">Date</Label>
            <Input id="expense-date" name="date" type="date" required defaultValue={today} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="expense-description">Reason</Label>
            <Input
              id="expense-description"
              name="description"
              required
              maxLength={200}
              placeholder={isSavings ? "Why are you withdrawing?" : "What was this for?"}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="expense-notes">Notes (optional)</Label>
            <Textarea id="expense-notes" name="notes" maxLength={500} rows={2} />
          </div>
          {state && !state.ok && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="submit"
              disabled={pending || !chunkId || (remainingAfter !== null && remainingAfter < 0)}
            >
              {pending && <Spinner />}
              {isSavings ? "Withdraw" : "Add Expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
