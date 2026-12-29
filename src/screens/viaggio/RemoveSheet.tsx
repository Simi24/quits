import { useMemo } from "react";
import { Button, Sheet, useSingleFlight } from "../../components";
import { useDevice } from "../../device";
import { useTrip } from "../../trip";
import { isRemovalBlocked, planRemoval } from "../../../domain";
import { RemovalBlockers } from "./RemovalBlockers";
import { RemovalSummary } from "./RemovalSummary";

interface RemoveSheetProps {
  participantId: string;
  onClose: () => void;
  onRemoved: (name: string) => void;
  onOpenExpense: (id: string) => void;
  onOpenSettlement: (id: string) => void;
}

/** Removing someone who is in expenses: what changes, then one tap; or what to sort out first (SPEC.md §3.3). */
export const RemoveSheet = ({ participantId, onClose, onRemoved, onOpenExpense, onOpenSettlement }: RemoveSheetProps) => {
  const { t } = useDevice();
  const { trip, recordMany, nameOf } = useTrip();
  const plan = useMemo(() => planRemoval(trip, participantId), [trip, participantId]);
  const name = nameOf(participantId);
  const blocked = isRemovalBlocked(plan);

  const remove = useSingleFlight(async () => {
    await recordMany([
      ...plan.edits.map((edit) => ({ type: "ExpenseEdited" as const, ...edit })),
      { type: "ParticipantRemoved", participantId },
    ]);
    onRemoved(name);
  });

  return (
    <Sheet
      title={t.removal.title(name)}
      onClose={onClose}
      footer={
        blocked ? undefined : (
          <Button wide disabled={remove.busy} onClick={() => void remove.run()}>
            {t.removal.cta(name)}
          </Button>
        )
      }
    >
      <div className="px-4 pt-1 pb-5">
        {blocked ? (
          <RemovalBlockers name={name} plan={plan} onOpenExpense={onOpenExpense} onOpenSettlement={onOpenSettlement} />
        ) : (
          <RemovalSummary participantId={participantId} plan={plan} />
        )}
      </div>
    </Sheet>
  );
};
