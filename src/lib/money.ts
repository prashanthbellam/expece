import { Prisma } from "@/generated/prisma/client";

export type Money = Prisma.Decimal;
export const Decimal = Prisma.Decimal;

export const ZERO = new Prisma.Decimal(0);

/** Parse user input into a Decimal, throwing on invalid values. */
export function toDecimal(value: string | number | Prisma.Decimal): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Format a monetary value for display: ₹10,000 or ₹1,234.50 */
export function formatINR(value: Prisma.Decimal | string | number): string {
  const n = typeof value === "number" ? value : Number(value.toString());
  return inrFormatter.format(n);
}

/** Serialize a Decimal for crossing the Server → Client Component boundary. */
export function serializeMoney(value: Prisma.Decimal): string {
  return value.toFixed(2);
}

/** Sum an array of Decimals safely. */
export function sumDecimals(values: Prisma.Decimal[]): Prisma.Decimal {
  return values.reduce<Prisma.Decimal>((acc, v) => acc.add(v), ZERO);
}
