import { describe, expect, it } from "vitest";
import { foldTrip, parseOperation, planRemoval } from "./index.ts";
import { expense, expenseCreated, sequence, tripCreated } from "./testing.ts";

describe("expense notes", () => {
  it("are part of the snapshot, and optional", () => {
    const noted = expenseCreated("e1", expense({ note: "C'era anche il parcheggio" }));
    expect(parseOperation(noted).ok).toBe(true);
    expect(parseOperation(expenseCreated("e2")).ok).toBe(true);
    expect(foldTrip(sequence([tripCreated(), noted])).expenses[0]?.snapshot.note).toBe("C'era anche il parcheggio");
  });

  it("refuse an empty or overlong text", () => {
    expect(parseOperation(expenseCreated("e1", expense({ note: "" }))).ok).toBe(false);
    expect(parseOperation(expenseCreated("e1", expense({ note: "x".repeat(501) }))).ok).toBe(false);
  });

  it("survive the removal of a participant", () => {
    const trip = foldTrip(sequence([tripCreated(), expenseCreated("e1", expense({ note: "parcheggio" }))]));
    expect(planRemoval(trip, "p3").edits[0]?.expense.note).toBe("parcheggio");
  });
});
