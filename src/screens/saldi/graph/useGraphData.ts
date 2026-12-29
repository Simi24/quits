import { useMemo } from "react";
import { balances, debts, suggestSettlements } from "../../../../domain";
import { useDevice } from "../../../device";
import { useTrip } from "../../../trip";
import type { GraphData } from "./types";

/** Past this the arrows are a hairball and the people overlap: the list alone says it better. */
const MOST_PEOPLE = 12;

/** The trip as the graph needs it, or null when there is nothing to untangle. */
export function useGraphData(): GraphData | null {
  const { t } = useDevice();
  const { trip, money } = useTrip();
  return useMemo(() => {
    const owed = balances(trip);
    const pairs = debts(trip);
    const suggestions = suggestSettlements(trip);
    const ids = trip.participants.map((p) => p.id).filter((id) => owed[id] || pairs.some((d) => d.fromParticipantId === id || d.toParticipantId === id));
    if (suggestions.length === 0 || ids.length > MOST_PEOPLE) return null;
    const edge = (d: (typeof pairs)[number]) => ({ from: ids.indexOf(d.fromParticipantId), to: ids.indexOf(d.toParticipantId), amount: d.amount });
    return {
      people: ids.map((id) => {
        const balance = owed[id] ?? 0;
        const name = trip.participants.find((p) => p.id === id)!.name;
        return { name, balance, words: balance > 0 ? t.graph.receives(money(balance)) : balance < 0 ? t.graph.gives(money(-balance)) : t.graph.even };
      }),
      debts: pairs.map(edge),
      payments: suggestions.map((s) => ({ ...edge(s), label: money(s.amount) })),
    };
  }, [trip, money, t]);
}
