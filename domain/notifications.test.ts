import { describe, expect, it } from "vitest";
import { eventsFor, foldTrip } from "./index.ts";
import type { Operation } from "./index.ts";
import { expense, expenseCreated, op, sequence, tripCreated } from "./testing.ts";

const events = (added: Operation[], participantId: string, device = "dev-2") =>
  eventsFor(foldTrip(sequence([tripCreated(), ...added])), added, { participantId, device });

describe("what is worth a notification", () => {
  const cena = expenseCreated("e1", expense({ split: { method: "equal", among: ["p1", "p2"] } }));

  it("an expense that involves the recipient, with their part", () => {
    expect(events([cena], "p2")).toEqual([{ type: "expense", by: "p1", description: "Cena", amount: 9000, share: 4500 }]);
  });

  it("not an expense they are out of, nor one their device wrote", () => {
    expect(events([cena], "p3")).toEqual([]);
    expect(events([cena], "p2", "dev-1")).toEqual([]);
  });

  it("a settlement only for who receives it", () => {
    const paid = op({ type: "SettlementRecorded", settlementId: "s1", fromParticipantId: "p2", toParticipantId: "p1", amount: 500, date: "2026-06-15" });
    expect(events([paid], "p1")).toEqual([{ type: "settlement", from: "p2", amount: 500 }]);
    expect(events([paid], "p3")).toEqual([]);
  });

  it("the close, for everyone", () => {
    expect(events([op({ type: "TripClosed" })], "p3")).toEqual([{ type: "closed", by: "p1" }]);
  });
});
