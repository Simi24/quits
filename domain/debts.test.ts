import { describe, expect, it } from "vitest";
import { balances, debts, foldTrip } from "./index.ts";
import type { Trip } from "./index.ts";
import { expense, expenseCreated, op, sequence, tripCreated } from "./testing.ts";

/** What the arrows say each person gets back: in minus out. It must be their balance. */
const netOf = (trip: Trip) => {
  const net = Object.fromEntries(trip.participants.map((p) => [p.id, 0]));
  for (const d of debts(trip)) {
    net[d.toParticipantId]! += d.amount;
    net[d.fromParticipantId]! -= d.amount;
  }
  return net;
};

const settled = (from: string, to: string, amount: number) =>
  op({ type: "SettlementRecorded", settlementId: `s-${from}-${amount}`, fromParticipantId: from, toParticipantId: to, amount, date: "2026-06-15" });

describe("debts", () => {
  it("points from who owes to who paid", () => {
    expect(debts(foldTrip(sequence([tripCreated(), expenseCreated("e1")])))).toEqual([
      { fromParticipantId: "p2", toParticipantId: "p1", amount: 3000 },
      { fromParticipantId: "p3", toParticipantId: "p1", amount: 3000 },
    ]);
  });

  it("keeps both directions between two people: that is the tangle", () => {
    const back = expense({ amount: 600, payers: [{ participantId: "p2", amount: 600 }] });
    const trip = foldTrip(sequence([tripCreated(), expenseCreated("e1"), expenseCreated("e2", back)]));
    expect(debts(trip)).toContainEqual({ fromParticipantId: "p1", toParticipantId: "p2", amount: 200 });
    expect(debts(trip)).toContainEqual({ fromParticipantId: "p2", toParticipantId: "p1", amount: 3000 });
  });

  it("adds up to the balances with several payers, odd cents, refunds and settlements", () => {
    const trip = foldTrip(
      sequence([
        tripCreated(),
        expenseCreated("e1", expense({ amount: 10001, payers: [{ participantId: "p1", amount: 3334 }, { participantId: "p2", amount: 6667 }] })),
        expenseCreated("e2", expense({ amount: -700, payers: [{ participantId: "p3", amount: -700 }] })),
        settled("p3", "p2", 1000),
        settled("p1", "p3", 50),
      ]),
    );
    expect(netOf(trip)).toEqual(balances(trip));
    expect(debts(trip).every((d) => d.amount > 0 && d.fromParticipantId !== d.toParticipantId)).toBe(true);
  });

  it("drops a debt that has been paid back", () => {
    const trip = foldTrip(sequence([tripCreated(), expenseCreated("e1"), settled("p2", "p1", 3000)]));
    expect(debts(trip)).toEqual([{ fromParticipantId: "p3", toParticipantId: "p1", amount: 3000 }]);
  });
});
