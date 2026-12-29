import { useDevice } from "../../device";
import { useTrip } from "../../trip";
import { Notice } from "../../components";
import type { RemovalPlan } from "../../../domain";
import { BlockerGroup } from "./BlockerGroup";

interface RemovalBlockersProps {
  name: string;
  plan: RemovalPlan;
  onOpenExpense: (id: string) => void;
  onOpenSettlement: (id: string) => void;
}

/** What only a person can decide before the removal: each line opens the thing to fix. */
export const RemovalBlockers = ({ name, plan, onOpenExpense, onOpenSettlement }: RemovalBlockersProps) => {
  const { t } = useDevice();
  const { trip, money, nameOf } = useTrip();

  const expenseItems = (ids: string[]) =>
    trip.expenses.filter((e) => ids.includes(e.id)).map((e) => ({ id: e.id, label: e.snapshot.description, amount: money(e.snapshot.amount) }));
  const settlementItems = trip.settlements
    .filter((s) => plan.settlementIds.includes(s.id))
    .map((s) => ({ id: s.id, label: t.expenses.settlementLine(nameOf(s.fromParticipantId), nameOf(s.toParticipantId)), amount: money(s.amount) }));

  return (
    <div className="grid gap-4 text-[15px]" data-testid="removal-blockers">
      <Notice>
        <p>{t.removal.blocked(name)}</p>
      </Notice>
      {plan.merged ? <p>{t.removal.merged}</p> : null}
      <BlockerGroup title={t.removal.paid(name)} items={expenseItems(plan.paidExpenseIds)} onOpen={onOpenExpense} />
      <BlockerGroup title={t.removal.onlyTheirs(name)} items={expenseItems(plan.onlyTheirExpenseIds)} onOpen={onOpenExpense} />
      <BlockerGroup title={t.removal.settlements} items={settlementItems} onOpen={onOpenSettlement} />
    </div>
  );
};
