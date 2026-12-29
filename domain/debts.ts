import { expenseShares } from "./balances.ts";
import type { SuggestedSettlement } from "./balances.ts";
import type { ParticipantId } from "./ids.ts";
import { effectiveExpense, resolveParticipant } from "./merge.ts";
import type { Trip } from "./trip.ts";

/**
 * Who owes whom, pair by pair and both ways, before anything is simplified (SPEC.md §3.10): the starting
 * point of the graph. Never the amounts to pay: those are the suggested settlements.
 */
export function debts(trip: Trip): SuggestedSettlement[] {
  const order = trip.participants.map((p) => p.id);
  const owed = new Map<string, number>();
  const key = (from: ParticipantId, to: ParticipantId) => `${from}>${to}`;
  const add = (from: ParticipantId, to: ParticipantId, amount: number) => owed.set(key(from, to), (owed.get(key(from, to)) ?? 0) + amount);

  for (const expense of trip.expenses) {
    if (expense.deleted) continue;
    // Each expense on its own: what each one paid minus their share, then who is short pays who is ahead.
    const net = new Map<ParticipantId, number>(order.map((id) => [id, 0]));
    for (const p of effectiveExpense(trip, expense.snapshot).payers) net.set(p.participantId, (net.get(p.participantId) ?? 0) + p.amount);
    for (const [id, share] of Object.entries(expenseShares(trip, expense).shares)) net.set(id, (net.get(id) ?? 0) - share);
    const ahead = order.filter((id) => net.get(id)! > 0);
    for (const from of order.filter((id) => net.get(id)! < 0)) {
      for (const to of ahead) {
        const amount = Math.min(-net.get(from)!, net.get(to)!);
        if (amount <= 0) continue;
        add(from, to, amount);
        net.set(from, net.get(from)! + amount);
        net.set(to, net.get(to)! - amount);
      }
    }
  }

  // Money already handed over comes off that debt; anything beyond it is owed back.
  for (const s of trip.settlements) {
    if (s.deleted) continue;
    const from = resolveParticipant(trip, s.fromParticipantId);
    const to = resolveParticipant(trip, s.toParticipantId);
    if (from === to) continue;
    const paidOff = Math.min(s.amount, owed.get(key(from, to)) ?? 0);
    add(from, to, -paidOff);
    add(to, from, s.amount - paidOff);
  }

  return order.flatMap((fromParticipantId) =>
    order.flatMap((toParticipantId) => {
      const amount = owed.get(key(fromParticipantId, toParticipantId)) ?? 0;
      return amount > 0 ? [{ fromParticipantId, toParticipantId, amount }] : [];
    }),
  );
}
