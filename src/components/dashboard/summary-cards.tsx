import { Card, CardContent } from "@/components/ui/card";
import { formatAmount } from "@/lib/format";

interface SummaryCardsProps {
  income: string;
  allocated: string;
  spent: string;
  unallocated: string;
  remaining: string;
}

const ITEMS: { key: keyof SummaryCardsProps; label: string }[] = [
  { key: "income", label: "Total Income" },
  { key: "allocated", label: "Total Allocated" },
  { key: "spent", label: "Total Spent" },
  { key: "unallocated", label: "Available / Unallocated" },
  { key: "remaining", label: "Remaining Across Chunks" },
];

export function SummaryCards(props: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {ITEMS.map(({ key, label }) => (
        <Card key={key}>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-xl font-semibold tracking-tight">
              {formatAmount(props[key])}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
