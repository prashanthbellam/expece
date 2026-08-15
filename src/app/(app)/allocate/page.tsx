import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AllocationForm } from "@/components/allocate/allocation-form";
import { requireUser } from "@/lib/auth";
import { getChunkStats, getUnallocatedMoney } from "@/lib/calculations";
import { serializeMoney } from "@/lib/money";
import { resolvePeriod } from "@/lib/periods";
import type { ChunkOption } from "@/types";

export const metadata: Metadata = { title: "Allocate" };
export const dynamic = "force-dynamic";

export default async function AllocatePage() {
  const user = await requireUser();
  const range = resolvePeriod({ period: "all" });
  const [chunks, unallocated] = await Promise.all([
    getChunkStats(user.id, range),
    getUnallocatedMoney(user.id),
  ]);

  const options: ChunkOption[] = chunks.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    balance: serializeMoney(c.balance),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Allocate</h1>
        <p className="text-sm text-muted-foreground">
          Move available income into your money chunks.
        </p>
      </div>

      {options.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="text-sm text-muted-foreground">
            You need at least one chunk before you can allocate money.
          </p>
          <Button asChild className="mt-4">
            <Link href="/chunks">Create a Chunk</Link>
          </Button>
        </div>
      ) : (
        <AllocationForm chunks={options} available={serializeMoney(unallocated)} />
      )}
    </div>
  );
}
