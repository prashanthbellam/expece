"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAmount } from "@/lib/format";

/** Categorical slots in fixed order — never cycled past 8; extras fold into "Other". */
const SERIES_VARS = [
  "var(--viz-series-1)",
  "var(--viz-series-2)",
  "var(--viz-series-3)",
  "var(--viz-series-4)",
  "var(--viz-series-5)",
  "var(--viz-series-6)",
  "var(--viz-series-7)",
  "var(--viz-series-8)",
] as const;

const MAX_SLICES = 7;

export interface SpendingSlice {
  name: string;
  value: number;
}

function foldSlices(data: SpendingSlice[]): SpendingSlice[] {
  const sorted = [...data].sort((a, b) => b.value - a.value);
  if (sorted.length <= MAX_SLICES + 1) return sorted;
  const kept = sorted.slice(0, MAX_SLICES);
  const other = sorted.slice(MAX_SLICES).reduce((acc, s) => acc + s.value, 0);
  return [...kept, { name: "Other", value: other }];
}

interface TooltipPayload {
  name?: string;
  value?: number | string;
  dataKey?: string | number;
}

function VizTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      {label !== undefined && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((entry, i) => (
        <p key={i} className="text-muted-foreground">
          {entry.name}: <span className="text-foreground">{formatAmount(Number(entry.value))}</span>
        </p>
      ))}
    </div>
  );
}

export function SpendingByChunkChart({ data }: { data: SpendingSlice[] }) {
  const slices = foldSlices(data.filter((d) => d.value > 0));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Spending by Chunk</CardTitle>
      </CardHeader>
      <CardContent>
        {slices.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No spending in this period.
          </p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="55%"
                  outerRadius="85%"
                  stroke="var(--card)"
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {slices.map((_, i) => (
                    <Cell key={i} fill={SERIES_VARS[i % SERIES_VARS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<VizTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={8}
                  formatter={(value: string) => (
                    <span className="text-xs text-muted-foreground">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export interface MonthlyRow {
  month: string; // "2026-08"
  income: number;
  spent: number;
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
  });
}

export function IncomeVsSpendingChart({ data }: { data: MonthlyRow[] }) {
  const rows = data.map((d) => ({ ...d, label: monthLabel(d.month) }));
  const hasData = rows.some((r) => r.income > 0 || r.spent > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Income vs Spending</CardTitle>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Not enough history yet.
          </p>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} barGap={2}>
                <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={{ stroke: "var(--viz-axis)" }}
                  tick={{ fill: "var(--viz-muted-ink)", fontSize: 12 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "var(--viz-muted-ink)", fontSize: 12 }}
                  tickFormatter={(v: number) =>
                    v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
                  }
                  width={52}
                />
                <Tooltip content={<VizTooltip />} cursor={{ fill: "var(--muted)" }} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value: string) => (
                    <span className="text-xs text-muted-foreground">{value}</span>
                  )}
                />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="var(--viz-series-1)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="spent"
                  name="Spent"
                  fill="var(--viz-series-2)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
