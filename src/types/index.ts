import type { ChunkType, TransactionType } from "@/generated/prisma/client";

export type { ChunkType, TransactionType };

/** Serialized chunk data safe to pass to Client Components. */
export interface ChunkOption {
  id: string;
  name: string;
  type: ChunkType;
  /** Current balance, serialized as a fixed-2 decimal string. */
  balance: string;
}

export const CHUNK_TYPE_LABELS: Record<ChunkType, string> = {
  EXPENSE: "Expense",
  INVESTMENT: "Investment",
  SAVINGS: "Savings",
  LIQUID_FUND: "Liquid Fund",
  OTHER: "Other",
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  ALLOCATION: "Allocation",
  EXPENSE: "Expense",
  WITHDRAWAL: "Withdrawal",
  TRANSFER_IN: "Transfer In",
  TRANSFER_OUT: "Transfer Out",
  REVERSAL: "Reversal",
};

export const SAVINGS_CHUNK_TYPES: ChunkType[] = ["SAVINGS", "INVESTMENT", "LIQUID_FUND"];
