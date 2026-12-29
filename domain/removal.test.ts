import { describe, expect, it } from "vitest";
import type { ExpenseSnapshot, Operation } from "./index.ts";
import { canRemoveParticipant, foldTrip, planRemoval, validateExpense } from "./index.ts";
import { expense, expenseCreated, op, sequence, tripCreated } from "./testing.ts";

const fold = (...ops: Operation[]) => foldTrip(sequence([tripCreated(), ...ops]));
const spend = (split: ExpenseSnapshot["split"], amount = 9000, payer = "p1") =>
  expenseCreated("e1", expense({ amount, payers: [{ participantId: payer, amount }], split }));
const splitAfter = (split: ExpenseSnapshot["split"], amount = 9000) =>
  planRemoval(fold(spend(split, amount)), "p3").edits[0]?.expense.split;

describe("removing a participant who shares expenses", () => {
  it("drops them from an equal split", () => {
    expect(splitAfter({ method: "equal", among: ["p1", "p2", "p3"] })).toEqual({ method: "equal", among: ["p1", "p2"] });
  });

  it("keeps the others' weights in a split by shares", () => {
    expect(splitAfter({ method: "shares", shares: { p1: 1, p2: 2, p3: 1 } })).toEqual({ method: "shares", shares: { p1: 1, p2: 2 } });
  });

  it("scales the others' percentages back to 100, the spare hundredth going by order of entry", () => {
    expect(splitAfter({ method: "percentage", percentages: { p1: 33.33, p2: 33.33, p3: 33.34 } })).toEqual({
      method: "percentage",
      percentages: { p1: 50, p2: 50 },
    });
  });

  it("shares their exact amount in proportion to the others', to the cent", () => {
    expect(splitAfter({ method: "exact", amounts: { p1: 2000, p2: 1000, p3: 1000 } }, 4000)).toEqual({
      method: "exact",
      amounts: { p1: 2667, p2: 1333 },
    });
  });

  it("stays exact on amounts whose products pass the safe integers", () => {
    const amounts = { p1: 600_000_001, p2: 300_000_000, p3: 100_000_000 };
    const split = splitAfter({ method: "exact", amounts }, 1_000_000_001);
    expect(split).toEqual({ method: "exact", amounts: { p1: 666_666_668, p2: 333_333_333 } });
  });

  it("writes edits after which they can be removed", () => {
    const before = fold(spend({ method: "exact", amounts: { p1: 3000, p2: 3000, p3: 3000 } }));
    const { edits } = planRemoval(before, "p3");
    expect(edits.map((e) => [e.expenseId, e.baseOpId, validateExpense(e.expense)])).toEqual([["e1", "create-e1", []]]);
    const after = fold(
      spend({ method: "exact", amounts: { p1: 3000, p2: 3000, p3: 3000 } }),
      ...edits.map((e) => op({ type: "ExpenseEdited", ...e })),
    );
    expect(canRemoveParticipant(after, "p3")).toBe(true);
  });

  it("leaves alone expenses they are not in, and deleted ones", () => {
    expect(planRemoval(fold(spend({ method: "equal", among: ["p1", "p2"] })), "p3").edits).toEqual([]);
    const deleted = fold(spend({ method: "equal", among: ["p1", "p3"] }), op({ type: "ExpenseDeleted", expenseId: "e1" }));
    expect(planRemoval(deleted, "p3").edits).toEqual([]);
  });

  it("is blocked by an expense they paid", () => {
    const plan = planRemoval(fold(spend({ method: "equal", among: ["p1", "p3"] }, 9000, "p3")), "p3");
    expect(plan).toMatchObject({ paidExpenseIds: ["e1"], edits: [] });
  });

  it("is blocked by an expense that is only theirs", () => {
    const plan = planRemoval(fold(spend({ method: "equal", among: ["p3"] })), "p3");
    expect(plan).toMatchObject({ onlyTheirExpenseIds: ["e1"], edits: [] });
  });

  it("is blocked by a settlement and by a standing merge", () => {
    const settled = fold(
      op({ type: "SettlementRecorded", settlementId: "s1", fromParticipantId: "p3", toParticipantId: "p1", amount: 100, date: "2026-06-15" }),
    );
    expect(planRemoval(settled, "p3").settlementIds).toEqual(["s1"]);
    const merged = fold(op({ type: "ParticipantsMerged", fromParticipantId: "p2", intoParticipantId: "p3" }));
    expect(planRemoval(merged, "p3").merged).toBe(true);
  });

  it("does not bake other people's merges into the edited expense", () => {
    const trip = fold(
      spend({ method: "equal", among: ["p1", "p2", "p3"] }),
      op({ type: "ParticipantsMerged", fromParticipantId: "p2", intoParticipantId: "p1" }),
    );
    expect(planRemoval(trip, "p3").edits[0]?.expense.split).toEqual({ method: "equal", among: ["p1", "p2"] });
  });
});
