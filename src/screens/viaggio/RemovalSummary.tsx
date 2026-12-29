import { useDevice } from "../../device";
import { useTrip } from "../../trip";
import { balances } from "../../../domain";
import type { RemovalPlan } from "../../../domain";

interface RemovalSummaryProps {
  participantId: string;
  plan: RemovalPlan;
}

/** The expenses that get split again, and how each balance moves. */
export const RemovalSummary = ({ participantId, plan }: RemovalSummaryProps) => {
  const { t } = useDevice();
  const { trip, money, nameOf } = useTrip();
  const name = nameOf(participantId);
  const edited = new Map(plan.edits.map((e) => [e.expenseId, e.expense]));
  const before = balances(trip);
  const after = balances({
    ...trip,
    participants: trip.participants.filter((p) => p.id !== participantId),
    expenses: trip.expenses.map((e) => ({ ...e, snapshot: edited.get(e.id) ?? e.snapshot })),
  });

  return (
    <div className="grid gap-4 text-[15px]" data-testid="removal-summary">
      <p>{t.removal.intro(plan.edits.length, name)}</p>
      <ul className="[&>li+li]:border-t-[1.5px] [&>li+li]:border-dashed [&>li+li]:border-line">
        {plan.edits.map(({ expenseId, expense }) => (
          <li key={expenseId} className="flex min-h-11 items-center justify-between gap-3">
            <span className="min-w-0 truncate font-semibold">{expense.description}</span>
            <span className="num">{money(expense.amount)}</span>
          </li>
        ))}
      </ul>
      <ul className="grid gap-2">
        {trip.participants
          .filter((p) => p.id !== participantId && before[p.id] !== after[p.id])
          .map((p) => (
            <li key={p.id}>{t.manage.mergeBalance(p.name, money(before[p.id] ?? 0, { signed: true }), money(after[p.id] ?? 0, { signed: true }))}</li>
          ))}
      </ul>
    </div>
  );
};
