import { resolveCategory, wrapUp } from "../../../domain";
import type { Trip } from "../../../domain";
import type { Dictionary, Lang } from "../../i18n";
import { dateRange } from "../../format";
import { categoryName } from "../../trip";

/** What the screen, the picture and the text all say, worded once. */
export interface WrapUpFacts {
  name: string;
  dates: string;
  totalLabel: string;
  total: string;
  count: string;
  rows: { label: string; value: string; detail: string }[];
}

interface FactsInput {
  trip: Trip;
  lang: Lang;
  t: Dictionary["wrapup"];
  money: (minor: number) => string;
  nameOf: (id: string) => string;
}

export function wrapUpFacts({ trip, lang, t, money, nameOf }: FactsInput): WrapUpFacts {
  const facts = wrapUp(trip);
  const rows: WrapUpFacts["rows"] = [];
  if (facts.biggest) rows.push({ label: t.biggest, value: facts.biggest.snapshot.description, detail: money(facts.biggest.snapshot.amount) });
  if (facts.topPayer) rows.push({ label: t.topPayer, value: nameOf(facts.topPayer.participantId), detail: money(facts.topPayer.paid) });
  if (facts.topCategory) {
    const category = resolveCategory(trip, facts.topCategory.categoryId);
    rows.push({ label: t.topCategory, value: categoryName(category, lang), detail: money(facts.topCategory.amount) });
  }
  if (facts.perPersonPerDay > 0) rows.push({ label: t.perDay, value: money(facts.perPersonPerDay), detail: "" });
  return {
    name: trip.name,
    dates: dateRange(trip.from, trip.to, lang),
    totalLabel: t.spent,
    total: money(facts.total),
    count: t.count(facts.count, facts.days),
    rows,
  };
}

export const wrapUpText = (facts: WrapUpFacts): string =>
  [
    `Quits · ${facts.name}`,
    `${facts.totalLabel}: ${facts.total} (${facts.count})`,
    ...facts.rows.map((row) => `${row.label}: ${row.value}${row.detail ? `, ${row.detail}` : ""}`),
  ].join("\n");
