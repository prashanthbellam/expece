/** Client-safe INR formatting (no Prisma dependency). */
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatAmount(value: string | number): string {
  return inr.format(Number(value));
}
