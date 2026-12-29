import type { ParticipantId } from "./ids.ts";
import { proportional } from "./proportional.ts";
import { percentageWeight } from "./split.ts";
import type { Split } from "./split.ts";

const without = <T>(record: Record<ParticipantId, T>, id: ParticipantId): Record<ParticipantId, T> =>
  Object.fromEntries(Object.entries(record).filter(([key]) => key !== id));

/** `total` redistributed over `weights`, keyed as they are, ties by order of entry. Null when nobody weighs anything. */
function redistribute(total: number, weights: Record<ParticipantId, number>, order: ParticipantId[]): Record<ParticipantId, number> | null {
  const ids = order.filter((id) => (weights[id] ?? 0) > 0);
  if (ids.length === 0) return null;
  const parts = proportional(total, ids.map((id) => weights[id]!));
  return Object.fromEntries(ids.map((id, i) => [id, parts[i]!]));
}

/**
 * The split once `id` is out of it: the others take over their part in proportion to what they already had.
 * Null when nobody else is left to take it.
 */
export function splitWithout(split: Split, id: ParticipantId, amount: number, order: ParticipantId[]): Split | null {
  switch (split.method) {
    case "equal": {
      const among = split.among.filter((other) => other !== id);
      return among.length > 0 ? { method: "equal", among } : null;
    }
    case "shares": {
      const shares = without(split.shares, id);
      return Object.values(shares).some((s) => s > 0) ? { method: "shares", shares } : null;
    }
    case "exact": {
      const amounts = redistribute(Math.abs(amount), without(split.amounts, id), order);
      return amounts ? { method: "exact", amounts } : null;
    }
    case "percentage": {
      const weights = Object.fromEntries(Object.entries(without(split.percentages, id)).map(([key, p]) => [key, percentageWeight(p)]));
      const hundredths = redistribute(10_000, weights, order);
      if (!hundredths) return null;
      return { method: "percentage", percentages: Object.fromEntries(Object.entries(hundredths).map(([key, h]) => [key, h / 100])) };
    }
  }
}
