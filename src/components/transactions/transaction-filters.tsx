"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TRANSACTION_TYPE_LABELS, type TransactionType } from "@/types";

const FILTERABLE_TYPES: TransactionType[] = [
  "ALLOCATION",
  "EXPENSE",
  "WITHDRAWAL",
  "TRANSFER_IN",
  "TRANSFER_OUT",
];

interface TransactionFiltersProps {
  chunks: { id: string; name: string }[];
}

export function TransactionFilters({ chunks }: TransactionFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const type = searchParams.get("type") ?? "all";
  const chunkId = searchParams.get("chunk") ?? "all";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";

  function update(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value && value !== "all") params.set(key, value);
      else params.delete(key);
    }
    params.delete("page"); // reset pagination on any filter change
    router.push(`${pathname}?${params.toString()}`);
  }

  // Debounced search
  useEffect(() => {
    const current = searchParams.get("q") ?? "";
    if (search === current) return;
    const t = setTimeout(() => update({ q: search }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const hasFilters =
    search !== "" || type !== "all" || chunkId !== "all" || from !== "" || to !== "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search description…"
          className="w-56 pl-8"
          aria-label="Search transactions"
        />
      </div>
      <Select value={type} onValueChange={(v) => update({ type: v })}>
        <SelectTrigger className="w-36" aria-label="Transaction type">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All types</SelectItem>
          {FILTERABLE_TYPES.map((t) => (
            <SelectItem key={t} value={t}>
              {TRANSACTION_TYPE_LABELS[t]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={chunkId} onValueChange={(v) => update({ chunk: v })}>
        <SelectTrigger className="w-40" aria-label="Chunk">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All chunks</SelectItem>
          {chunks.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        type="date"
        value={from}
        onChange={(e) => update({ from: e.target.value })}
        className="w-38"
        aria-label="From date"
      />
      <Input
        type="date"
        value={to}
        onChange={(e) => update({ to: e.target.value })}
        className="w-38"
        aria-label="To date"
      />
      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setSearch("");
            router.push(pathname);
          }}
        >
          <X className="size-4" />
          Clear
        </Button>
      )}
    </div>
  );
}
