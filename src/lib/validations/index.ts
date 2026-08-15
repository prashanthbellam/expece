import { z } from "zod";

/** Positive money amount with at most 2 decimal places, max 12 digits. */
export const amountSchema = z
  .string()
  .trim()
  .min(1, "Amount is required")
  .regex(/^\d{1,10}(\.\d{1,2})?$/, "Enter a valid positive amount (max 2 decimals)")
  .refine((v) => Number(v) > 0, "Amount must be greater than zero");

export const dateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date")
  .refine((v) => !isNaN(new Date(v).getTime()), "Enter a valid date");

const optionalNotes = z
  .string()
  .trim()
  .max(500, "Notes must be under 500 characters")
  .optional()
  .transform((v) => (v === "" ? undefined : v));

export const incomeSchema = z.object({
  amount: amountSchema,
  source: z.string().trim().min(1, "Source is required").max(100),
  date: dateSchema,
  notes: optionalNotes,
});

export const CHUNK_TYPES = [
  "EXPENSE",
  "INVESTMENT",
  "SAVINGS",
  "LIQUID_FUND",
  "OTHER",
] as const;

export const chunkSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50),
  description: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
  type: z.enum(CHUNK_TYPES),
});

export const expenseSchema = z.object({
  chunkId: z.string().trim().min(1, "Chunk is required"),
  amount: amountSchema,
  date: dateSchema,
  description: z.string().trim().min(1, "Reason is required").max(200),
  notes: optionalNotes,
});

export const transferSchema = z
  .object({
    fromChunkId: z.string().trim().min(1, "Source chunk is required"),
    toChunkId: z.string().trim().min(1, "Destination chunk is required"),
    amount: amountSchema,
    date: dateSchema,
    description: z.string().trim().min(1, "Reason is required").max(200),
    notes: optionalNotes,
  })
  .refine((data) => data.fromChunkId !== data.toChunkId, {
    message: "Source and destination must be different chunks",
    path: ["toChunkId"],
  });

export const allocationSchema = z.object({
  date: dateSchema,
  description: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
  lines: z
    .array(
      z.object({
        chunkId: z.string().trim().min(1),
        amount: amountSchema,
      })
    )
    .min(1, "Allocate to at least one chunk"),
});

export const registerSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
