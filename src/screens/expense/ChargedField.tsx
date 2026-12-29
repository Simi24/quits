import { TextField } from "../../components";
import { useDevice } from "../../device";
import { chargedOf } from "../../expense-draft";
import type { DraftContext, ExpenseDraft } from "../../expense-draft";
import { amountToInput, parseAmount, longDate } from "../../format";

interface ChargedFieldProps {
  draft: ExpenseDraft;
  ctx: DraftContext;
  /** The day of the proposed rate, when it was just fetched. */
  rateDate: string | null;
  onChange: (changes: Partial<ExpenseDraft>) => void;
}

/** What it comes to in the trip currency: proposed from the rate, or typed as the bank charged it (SPEC.md §3.22). */
export const ChargedField = ({ draft, ctx, rateDate, onChange }: ChargedFieldProps) => {
  const { t, lang } = useDevice();
  const converted = chargedOf(draft, ctx, parseAmount(draft.amount, draft.currency) ?? 0);
  const value = draft.charged || (converted > 0 ? amountToInput(converted, ctx.currency, ctx.locale) : "");
  const hint = draft.charged ? t.expenses.chargedTyped : draft.rate === null ? t.expenses.noRate : rateDate ? t.expenses.rateOf(longDate(rateDate, lang)) : t.expenses.chargedHelp;
  return (
    <TextField id="expense-charged" label={t.expenses.charged(ctx.currency)} hint={hint} inputMode="decimal" autoComplete="off" placeholder="0" value={value} onChange={(event) => onChange({ charged: event.target.value })} />
  );
};
