import {
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subMonths,
  format,
} from "date-fns";

export type PeriodKey = "this-month" | "last-month" | "this-year" | "all" | "custom";

export interface PeriodRange {
  key: PeriodKey;
  /** Inclusive start (undefined = beginning of time) */
  from?: Date;
  /** Inclusive end (undefined = end of time) */
  to?: Date;
  label: string;
}

export const PERIOD_OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: "this-month", label: "This Month" },
  { key: "last-month", label: "Last Month" },
  { key: "this-year", label: "This Year" },
  { key: "all", label: "All Time" },
  { key: "custom", label: "Custom Range" },
];

/**
 * Resolve URL search params into a concrete date range.
 * Defaults to the current month.
 */
export function resolvePeriod(params: {
  period?: string;
  from?: string;
  to?: string;
}): PeriodRange {
  const now = new Date();
  const key = (params.period as PeriodKey) || "this-month";

  switch (key) {
    case "last-month": {
      const lastMonth = subMonths(now, 1);
      return {
        key,
        from: startOfMonth(lastMonth),
        to: endOfMonth(lastMonth),
        label: format(lastMonth, "MMMM yyyy"),
      };
    }
    case "this-year":
      return {
        key,
        from: startOfYear(now),
        to: endOfYear(now),
        label: format(now, "yyyy"),
      };
    case "all":
      return { key, label: "All Time" };
    case "custom": {
      const from = params.from ? new Date(params.from) : undefined;
      const to = params.to ? new Date(params.to) : undefined;
      if (from && to && !isNaN(from.getTime()) && !isNaN(to.getTime())) {
        return {
          key,
          from,
          to,
          label: `${format(from, "d MMM yyyy")} – ${format(to, "d MMM yyyy")}`,
        };
      }
      // Fall back to this month on malformed input
      return {
        key: "this-month",
        from: startOfMonth(now),
        to: endOfMonth(now),
        label: format(now, "MMMM yyyy"),
      };
    }
    case "this-month":
    default:
      return {
        key: "this-month",
        from: startOfMonth(now),
        to: endOfMonth(now),
        label: format(now, "MMMM yyyy"),
      };
  }
}

/** Prisma `where` fragment for a date column constrained to a period. */
export function dateFilter(range: PeriodRange): { gte?: Date; lte?: Date } | undefined {
  if (!range.from && !range.to) return undefined;
  return {
    ...(range.from ? { gte: range.from } : {}),
    ...(range.to ? { lte: range.to } : {}),
  };
}
