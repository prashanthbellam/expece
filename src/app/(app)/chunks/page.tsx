import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArchiveButton } from "@/components/chunks/archive-button";
import { ChunkFormDialog } from "@/components/chunks/chunk-form-dialog";
import { requireUser } from "@/lib/auth";
import { getChunkStats } from "@/lib/calculations";
import { formatAmount } from "@/lib/format";
import { serializeMoney } from "@/lib/money";
import { resolvePeriod } from "@/lib/periods";
import { CHUNK_TYPE_LABELS } from "@/types";

export const metadata: Metadata = { title: "Chunks" };
export const dynamic = "force-dynamic";

export default async function ChunksPage() {
  const user = await requireUser();
  const range = resolvePeriod({ period: "all" });
  const chunks = await getChunkStats(user.id, range, { includeArchived: true });

  const active = chunks.filter((c) => !c.isArchived);
  const archived = chunks.filter((c) => c.isArchived);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Chunks</h1>
          <p className="text-sm text-muted-foreground">
            Your money categories and their balances.
          </p>
        </div>
        <ChunkFormDialog
          mode="create"
          trigger={
            <Button>
              <Plus className="size-4" />
              New Chunk
            </Button>
          }
        />
      </div>

      {active.length === 0 && archived.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="text-sm text-muted-foreground">
            No chunks yet. Create one to start dividing your money.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {active.map((chunk) => (
            <Card key={chunk.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">
                    <Link
                      href={`/chunks/${chunk.id}`}
                      className="hover:underline underline-offset-4"
                    >
                      {chunk.name}
                    </Link>
                  </CardTitle>
                  <Badge variant="secondary">{CHUNK_TYPE_LABELS[chunk.type]}</Badge>
                </div>
                {chunk.description && (
                  <p className="text-xs text-muted-foreground">{chunk.description}</p>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground">Current balance</p>
                  <p className="text-2xl font-semibold tracking-tight">
                    {formatAmount(serializeMoney(chunk.balance))}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <span className="text-muted-foreground">Allocated</span>
                  <span className="text-right">
                    {formatAmount(serializeMoney(chunk.totalAllocated))}
                  </span>
                  <span className="text-muted-foreground">Spent</span>
                  <span className="text-right">
                    {formatAmount(serializeMoney(chunk.totalSpent))}
                  </span>
                  <span className="text-muted-foreground">Transferred in</span>
                  <span className="text-right">
                    {formatAmount(serializeMoney(chunk.totalTransferredIn))}
                  </span>
                  <span className="text-muted-foreground">Transferred out</span>
                  <span className="text-right">
                    {formatAmount(serializeMoney(chunk.totalTransferredOut))}
                  </span>
                </div>
                <div className="flex gap-2 pt-1">
                  <ChunkFormDialog
                    mode="edit"
                    chunk={{
                      id: chunk.id,
                      name: chunk.name,
                      description: chunk.description,
                      type: chunk.type,
                    }}
                    trigger={
                      <Button variant="outline" size="sm">
                        <Pencil className="size-4" />
                        Edit
                      </Button>
                    }
                  />
                  <ArchiveButton
                    chunkId={chunk.id}
                    chunkName={chunk.name}
                    isArchived={false}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-medium">Archived</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {archived.map((chunk) => (
              <Card key={chunk.id} className="opacity-70">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">
                      <Link
                        href={`/chunks/${chunk.id}`}
                        className="hover:underline underline-offset-4"
                      >
                        {chunk.name}
                      </Link>
                    </CardTitle>
                    <Badge variant="outline">Archived</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Current balance</p>
                    <p className="text-xl font-semibold">
                      {formatAmount(serializeMoney(chunk.balance))}
                    </p>
                  </div>
                  <ArchiveButton
                    chunkId={chunk.id}
                    chunkName={chunk.name}
                    isArchived={true}
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
