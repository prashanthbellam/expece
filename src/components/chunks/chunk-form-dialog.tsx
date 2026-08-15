"use client";

import { useActionState, useState } from "react";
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
import { createChunk, updateChunk } from "@/lib/actions/chunks";
import type { ActionResult } from "@/lib/errors";
import { CHUNK_TYPE_LABELS, type ChunkType } from "@/types";

interface ChunkFormDialogProps {
  mode: "create" | "edit";
  chunk?: { id: string; name: string; description: string | null; type: ChunkType };
  trigger: React.ReactNode;
}

export function ChunkFormDialog({ mode, chunk, trigger }: ChunkFormDialogProps) {
  const [open, setOpen] = useState(false);
  const action =
    mode === "edit" && chunk
      ? updateChunk.bind(null, chunk.id)
      : createChunk;
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(
    async (prev, formData) => {
      const result = await action(prev, formData);
      if (result.ok) {
        toast.success(result.message ?? "Saved.");
        setOpen(false);
      }
      return result;
    },
    null
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Create Chunk" : "Edit Chunk"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "A chunk is a category you allocate money into."
              : "Update this chunk's details. Its history is unaffected."}
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="chunk-name">Name</Label>
            <Input
              id="chunk-name"
              name="name"
              required
              maxLength={50}
              defaultValue={chunk?.name}
              placeholder="e.g. Vegetables"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="chunk-type">Type</Label>
            <Select name="type" defaultValue={chunk?.type ?? "EXPENSE"}>
              <SelectTrigger id="chunk-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(CHUNK_TYPE_LABELS) as ChunkType[]).map((t) => (
                  <SelectItem key={t} value={t}>
                    {CHUNK_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Spending from Savings, Investment, or Liquid Fund chunks is recorded
              as a withdrawal and always asks for a reason.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="chunk-description">Description (optional)</Label>
            <Textarea
              id="chunk-description"
              name="description"
              maxLength={200}
              rows={2}
              defaultValue={chunk?.description ?? ""}
            />
          </div>
          {state && !state.ok && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />}
              {mode === "create" ? "Create" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
