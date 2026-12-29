import { HandCoins } from "@phosphor-icons/react";
import { nextPayer } from "../../../domain";
import { useDevice } from "../../device";
import { useTrip } from "../../trip";

/** A nudge, in words: whoever is furthest behind pays the next one (SPEC.md §3.18). */
export const NextPayer = () => {
  const { t } = useDevice();
  const { trip, meId, nameOf } = useTrip();
  const id = nextPayer(trip);
  if (!id) return null;
  return (
    <p className="flex items-center gap-2.5 text-[15px]" data-testid="next-payer">
      <HandCoins size={20} weight="fill" className="shrink-0" aria-hidden="true" />
      <b>{id === meId ? t.balances.nextPayerYou : t.balances.nextPayer(nameOf(id))}</b>
    </p>
  );
};
