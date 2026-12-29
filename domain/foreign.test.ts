import { describe, expect, it } from "vitest";
import { convertAmount, foldTrip, inTripCurrency, parseOperation, planRemoval, validateExpense } from "./index.ts";
import type { ExpenseSnapshot } from "./index.ts";
import { expense, expenseCreated, sequence, tripCreated } from "./testing.ts";

const ORDER = ["p1", "p2", "p3"];
/** 1000,00 CZK, 600 paid by p1 and 400 by p2, split by exact amounts. */
const czk: ExpenseSnapshot = expense({
  amount: 100000,
  payers: [{ participantId: "p1", amount: 60000 }, { participantId: "p2", amount: 40000 }],
  split: { method: "exact", amounts: { p1: 33333, p2: 33333, p3: 33334 } },
});

describe("an expense in another currency", () => {
  it("converts at a rate between currencies with different minor units", () => {
    expect(convertAmount(100000, "CZK", "EUR", 0.041364)).toBe(4136);
    expect(convertAmount(1000, "JPY", "EUR", 0.0062)).toBe(620);
    expect(convertAmount(-1000, "EUR", "JPY", 160)).toBe(-1600);
  });

  it("keeps what was typed and gives the trip amounts that add up", () => {
    const converted = inTripCurrency(czk, "CZK", 4136, ORDER);
    expect(converted.amount).toBe(4136);
    expect(converted.payers.map((p) => p.amount)).toEqual([2482, 1654]);
    expect(converted.split).toEqual({ method: "exact", amounts: { p1: 1379, p2: 1378, p3: 1379 } });
    expect(converted.original).toEqual({ currency: "CZK", amount: 100000, payers: czk.payers, exact: { p1: 33333, p2: 33333, p3: 33334 } });
    expect(validateExpense(converted)).toEqual([]);
    expect(parseOperation(expenseCreated("e1", converted)).ok).toBe(true);
  });

  it("negates a refund throughout", () => {
    const refund = expense({ amount: -1000, payers: [{ participantId: "p1", amount: -1000 }] });
    const converted = inTripCurrency(refund, "USD", 900, ORDER);
    expect([converted.amount, converted.payers[0]?.amount, converted.original?.amount]).toEqual([-900, -900, -1000]);
    expect(validateExpense(converted)).toEqual([]);
  });

  it("redistributes the typed amounts too when someone is removed", () => {
    const converted = inTripCurrency({ ...czk, payers: [{ participantId: "p1", amount: 100000 }] }, "CZK", 4136, ORDER);
    const trip = foldTrip(sequence([tripCreated(), expenseCreated("e1", converted)]));
    const edited = planRemoval(trip, "p3").edits[0]!.expense;
    expect(edited.original?.exact).toEqual({ p1: 50000, p2: 50000 });
    expect(validateExpense(edited)).toEqual([]);
  });
});
