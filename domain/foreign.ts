import type { ExpenseSnapshot } from "./expense.ts";
import type { ParticipantId } from "./ids.ts";
import { minorDigits } from "./money.ts";
import { proportional } from "./proportional.ts";

/** `minor` units of one currency in minor units of another; `rate` is how much one unit of `from` is worth in `to`. */
export function convertAmount(minor: number, from: string, to: string, rate: number): number {
  const converted = Math.round(Math.abs(minor) * rate * 10 ** (minorDigits(to) - minorDigits(from)));
  return minor < 0 ? -converted : converted;
}

/** `total` shared out in proportion to `parts`, ties by order of entry; whoever comes to nothing is left out. */
function shareOut(total: number, parts: { id: ParticipantId; weight: number }[], order: ParticipantId[]) {
  const sorted = [...parts].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const amounts = proportional(total, sorted.map((p) => p.weight));
  return sorted.map((p, i) => ({ id: p.id, amount: amounts[i]! })).filter((p) => p.amount > 0);
}

/**
 * The expense as the trip counts it (SPEC.md §3.22): `entered` is what was typed in `currency`, `total` its
 * trip-currency value. Payers and exact amounts keep their proportions and add up to it; what was typed is kept.
 */
export function inTripCurrency(entered: ExpenseSnapshot, currency: string, total: number, order: ParticipantId[]): ExpenseSnapshot {
  const sign = entered.amount < 0 ? -1 : 1;
  const payers = shareOut(
    Math.abs(total),
    entered.payers.map((p) => ({ id: p.participantId, weight: Math.abs(p.amount) })),
    order,
  ).map((p) => ({ participantId: p.id, amount: sign * p.amount }));
  const { split } = entered;
  const exact = split.method === "exact" ? split.amounts : undefined;
  const converted =
    split.method === "exact"
      ? {
          method: "exact" as const,
          amounts: Object.fromEntries(
            shareOut(Math.abs(total), Object.entries(split.amounts).map(([id, weight]) => ({ id, weight })), order).map((p) => [p.id, p.amount]),
          ),
        }
      : split;
  return {
    ...entered,
    amount: sign * Math.abs(total),
    payers,
    split: converted,
    original: { currency, amount: entered.amount, payers: entered.payers, ...(exact ? { exact } : {}) },
  };
}
