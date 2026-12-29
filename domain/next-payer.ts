import { balances } from "./balances.ts";
import type { ParticipantId } from "./ids.ts";
import type { Trip } from "./trip.ts";

/** Who should pay the next shared cost: the most negative balance, ties by order of entry. Null when nobody owes (SPEC.md §3.18). */
export function nextPayer(trip: Trip): ParticipantId | null {
  const owed = balances(trip);
  let next: ParticipantId | null = null;
  let lowest = 0;
  for (const { id } of trip.participants) {
    const balance = owed[id] ?? 0;
    if (balance < lowest) [next, lowest] = [id, balance];
  }
  return next;
}
