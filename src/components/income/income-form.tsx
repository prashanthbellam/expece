"use client";

import { useActionState, useEffect, useRef } from "react";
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
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { addIncome } from "@/lib/actions/income";

export function IncomeForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(addIncome, null);

  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? "Income recorded.");
      formRef.current?.reset();
    }
  }, [state]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Record Income</CardTitle>
        <CardDescription>Money entering the system, ready to allocate.</CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="income-amount">Amount (₹)</Label>
            <Input
              id="income-amount"
              name="amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              required
              placeholder="10000"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="income-source">Source</Label>
            <Input
              id="income-source"
              name="source"
              required
              maxLength={100}
              placeholder="e.g. Salary"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="income-date">Date</Label>
            <Input id="income-date" name="date" type="date" required defaultValue={today} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="income-notes">Notes (optional)</Label>
            <Textarea id="income-notes" name="notes" maxLength={500} rows={2} />
          </div>
          {state && !state.ok && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Add Income
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
