import { expenseShares } from "./balances.ts";
import type { ParticipantId } from "./ids.ts";
import { resolveParticipant } from "./merge.ts";
import type { Operation } from "./operations.ts";
import { participantsOf } from "./references.ts";
import type { Trip } from "./trip.ts";
import { effectiveExpense } from "./merge.ts";

export type NotificationEvent =
  | { type: "expense"; by: ParticipantId; description: string; amount: number; share: number }
  | { type: "settlement"; from: ParticipantId; amount: number }
  | { type: "closed"; by: ParticipantId };

export type Recipient = { participantId: ParticipantId; device: string };

/**
 * What in a batch of new operations is worth telling one device (SPEC.md §3.21): an expense that involves
 * its participant, a settlement towards them, the trip being closed. Never what that device did itself.
 */
export function eventsFor(trip: Trip, added: Operation[], recipient: Recipient): NotificationEvent[] {
  const me = resolveParticipant(trip, recipient.participantId);
  const events: NotificationEvent[] = [];
  for (const op of added) {
    if (op.device === recipient.device) continue;
    if (op.type === "ExpenseCreated") {
      const record = trip.expenses.find((e) => e.id === op.expenseId);
      if (!record || record.deleted) continue;
      const { payers, split } = effectiveExpense(trip, record.snapshot);
      if (!participantsOf({ ...record.snapshot, payers, split }).includes(me)) continue;
      const { description, amount } = record.snapshot;
      events.push({ type: "expense", by: op.by, description, amount, share: expenseShares(trip, record).shares[me] ?? 0 });
    }
    if (op.type === "SettlementRecorded") {
      const record = trip.settlements.find((s) => s.id === op.settlementId);
      if (!record || record.deleted || resolveParticipant(trip, record.toParticipantId) !== me) continue;
      events.push({ type: "settlement", from: record.fromParticipantId, amount: record.amount });
    }
    if (op.type === "TripClosed" && trip.status === "closed") events.push({ type: "closed", by: op.by });
  }
  return events;
}
