import { z } from "zod";
import { idSchema } from "./ids.ts";
import { splitSchema } from "./split.ts";

export const payerSchema = z.strictObject({
  participantId: idSchema,
  /** Minor units; negative for a refund (money received). */
  amount: z.number().int(),
});

export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const NOTE_MAX_LENGTH = 500;

/** What was typed when it was paid in another currency; the trip counts only the snapshot's own amounts. */
export const originalSchema = z.strictObject({
  currency: z.string().regex(/^[A-Z]{3}$/),
  amount: z.number().int(),
  payers: z.array(payerSchema),
  exact: z.record(idSchema, z.number().int().positive()).optional(),
});

/** Everything an expense says, as carried whole by creation and every edit (SPEC.md §3.13). */
export const expenseSnapshotSchema = z.strictObject({
  description: z.string(),
  /** Minor units, signed: negative is a refund. */
  amount: z.number().int(),
  date: dateSchema,
  categoryId: idSchema,
  payers: z.array(payerSchema),
  split: splitSchema,
  /** Free text; written only when there is one (SPEC.md §3.19). */
  note: z.string().min(1).max(NOTE_MAX_LENGTH).optional(),
  /** Paid in another currency (SPEC.md §3.22). */
  original: originalSchema.optional(),
});

export type Payer = z.infer<typeof payerSchema>;
export type ExpenseSnapshot = z.infer<typeof expenseSnapshotSchema>;
