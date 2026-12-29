import { describe, expect, it } from "vitest";
import { foldTrip, nextPayer } from "./index.ts";
import { expense, expenseCreated, op, sequence, tripCreated } from "./testing.ts";

const fold = (...ops: ReturnType<typeof op>[]) => foldTrip(sequence([tripCreated(), ...ops]));
const paid = (payer: string, amount: number, among: string[]) =>
  expenseCreated(`e-${payer}`, expense({ amount, payers: [{ participantId: payer, amount }], split: { method: "equal", among } }));

describe("who pays next", () => {
  it("is the participant with the most negative balance", () => {
    expect(nextPayer(fold(paid("p1", 3000, ["p1", "p3"]), paid("p2", 600, ["p1", "p2", "p3"])))).toBe("p3");
  });

  it("breaks ties by order of entry", () => {
    expect(nextPayer(fold(paid("p1", 3000, ["p1", "p2", "p3"])))).toBe("p2");
  });

  it("is nobody when everyone is even", () => {
    expect(nextPayer(fold())).toBeNull();
  });
});
