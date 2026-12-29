import { describe, expect, it } from "vitest";
import { foldTrip, wrapUp } from "./index.ts";
import { expense, expenseCreated, op, sequence, tripCreated } from "./testing.ts";

const fold = (...ops: ReturnType<typeof op>[]) => foldTrip(sequence([tripCreated(), ...ops]));
const spend = (id: string, amount: number, payer: string, date = "2026-06-14") =>
  expenseCreated(id, expense({ description: id, amount, date, payers: [{ participantId: payer, amount }] }));

describe("trip wrap-up", () => {
  it("says the total, the biggest expense and who advanced the most", () => {
    const facts = wrapUp(fold(spend("cena", 3000, "p1"), spend("barca", 9000, "p2"), spend("spesa", 8000, "p1")));
    expect(facts).toMatchObject({ total: 20000, count: 3, topPayer: { participantId: "p1", paid: 11000 } });
    expect(facts.biggest?.id).toBe("barca");
  });

  it("breaks ties by the earlier date, then the order of entry", () => {
    const facts = wrapUp(fold(spend("b", 5000, "p2", "2026-06-15"), spend("a", 5000, "p1", "2026-06-14")));
    expect(facts.biggest?.id).toBe("a");
    expect(facts.topPayer?.participantId).toBe("p1");
  });

  it("ignores deleted expenses and refunds as the biggest", () => {
    const facts = wrapUp(fold(spend("a", 5000, "p1"), op({ type: "ExpenseDeleted", expenseId: "a" }), spend("r", -100, "p2")));
    expect(facts.biggest).toBeNull();
    expect(facts.topPayer).toBeNull();
    expect(facts.count).toBe(1);
  });
});
