import type { ExpenseSnapshot } from "./expense.ts";
import type { ParticipantId } from "./ids.ts";
import { participantsOf } from "./references.ts";
import { splitWithout } from "./split-without.ts";
import type { Trip } from "./trip.ts";

export type RemovalEdit = { expenseId: string; baseOpId: string; expense: ExpenseSnapshot };

export type RemovalPlan = {
  /** The expenses to rewrite before the participant can go. */
  edits: RemovalEdit[];
  /** What no redistribution can settle: it has to be sorted out by hand first. */
  paidExpenseIds: string[];
  onlyTheirExpenseIds: string[];
  settlementIds: string[];
  /** Someone was merged into them: the merge has to be undone first. */
  merged: boolean;
};

export const isRemovalBlocked = (plan: RemovalPlan): boolean =>
  plan.merged || plan.paidExpenseIds.length > 0 || plan.onlyTheirExpenseIds.length > 0 || plan.settlementIds.length > 0;

/**
 * What it takes to remove a participant who is in the trip's expenses (SPEC.md §3.3).
 * Edits start from the snapshot as written, so other people's merges stay reversible.
 */
export function planRemoval(trip: Trip, id: ParticipantId): RemovalPlan {
  const order = trip.roster.map((r) => r.id);
  const plan: RemovalPlan = {
    edits: [],
    paidExpenseIds: [],
    onlyTheirExpenseIds: [],
    settlementIds: trip.settlements.filter((s) => !s.deleted && (s.fromParticipantId === id || s.toParticipantId === id)).map((s) => s.id),
    merged: trip.merges.some((m) => !m.undone && m.intoParticipantId === id),
  };
  for (const record of trip.expenses) {
    const { snapshot } = record;
    if (record.deleted || !participantsOf(snapshot).includes(id)) continue;
    if (snapshot.payers.some((p) => p.participantId === id && p.amount !== 0)) {
      plan.paidExpenseIds.push(record.id);
      continue;
    }
    const split = splitWithout(snapshot.split, id, snapshot.amount, order);
    if (!split) {
      plan.onlyTheirExpenseIds.push(record.id);
      continue;
    }
    const payers = snapshot.payers.filter((p) => p.participantId !== id);
    plan.edits.push({ expenseId: record.id, baseOpId: record.versions.at(-1)!.opId, expense: { ...snapshot, payers, split } });
  }
  return plan;
}
