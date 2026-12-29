import type { ParticipantId } from "./ids.ts";
import { tripTotals } from "./totals.ts";
import type { ExpenseRecord, Trip } from "./trip.ts";

export type WrapUp = {
  total: number;
  /** Live expenses and refunds. */
  count: number;
  days: number;
  perPersonPerDay: number;
  /** The largest expense, ties by the earlier date then order of entry; a refund is never it. */
  biggest: ExpenseRecord | null;
  /** Who advanced the most, ties by order of entry; null when nobody is ahead of zero. */
  topPayer: { participantId: ParticipantId; paid: number } | null;
  topCategory: { categoryId: string; amount: number } | null;
};

/** The trip looked back at (SPEC.md §3.20): the figures of the totals, plus the two that make a story. */
export function wrapUp(trip: Trip): WrapUp {
  const totals = tripTotals(trip);
  const live = trip.expenses.filter((e) => !e.deleted);
  let biggest: ExpenseRecord | null = null;
  for (const e of live) {
    const { amount, date } = e.snapshot;
    if (amount <= 0) continue;
    const best = biggest?.snapshot;
    if (!best || amount > best.amount || (amount === best.amount && date < best.date)) biggest = e;
  }
  let topPayer: WrapUp["topPayer"] = null;
  for (const { participantId, paid } of totals.paidDue) {
    if (paid > (topPayer?.paid ?? 0)) topPayer = { participantId, paid };
  }
  const [first] = totals.byCategory;
  return {
    total: totals.total,
    count: live.length,
    days: totals.days,
    perPersonPerDay: totals.perPersonPerDay,
    biggest,
    topPayer,
    topCategory: first && first.amount > 0 ? first : null,
  };
}
