import { minorDigits } from "../../domain/index.ts";
import type { NotificationEvent, Trip } from "../../domain/index.ts";

export type Message = { title: string; body: string; tripId: string; tag: string };

const COPY = {
  it: {
    expense: (who: string, what: string, amount: string, share: string) => `${who} ha aggiunto ${what}, ${amount}. La tua parte: ${share}`,
    expenses: (n: number) => `${n} nuove spese che ti riguardano`,
    settlement: (who: string, amount: string) => `${who} ti ha dato ${amount}`,
    settlements: (n: number) => `${n} pagamenti registrati verso di te`,
    closed: (who: string) => `${who} ha chiuso il viaggio: è ora di saldare`,
  },
  en: {
    expense: (who: string, what: string, amount: string, share: string) => `${who} added ${what}, ${amount}. Your part: ${share}`,
    expenses: (n: number) => `${n} new expenses that involve you`,
    settlement: (who: string, amount: string) => `${who} paid you ${amount}`,
    settlements: (n: number) => `${n} settlements recorded to you`,
    closed: (who: string) => `${who} closed the trip: time to settle up`,
  },
} as const;

/** One message per kind of news, close expenses grouped into one (SPEC.md §3.21). */
export function compose(trip: Trip, tripId: string, lang: "it" | "en", events: NotificationEvent[]): Message[] {
  const copy = COPY[lang];
  const digits = minorDigits(trip.currency);
  const money = (minor: number) =>
    new Intl.NumberFormat(lang === "it" ? "it-IT" : "en-GB", { style: "currency", currency: trip.currency }).format(minor / 10 ** digits);
  const nameOf = (id: string) => trip.roster.find((r) => r.id === id)?.name ?? "?";
  const message = (kind: string, body: string): Message => ({ title: trip.name, body, tripId, tag: `${tripId}:${kind}:${trip.lastSeq}` });

  const out: Message[] = [];
  const expenses = events.filter((e) => e.type === "expense");
  const [expense] = expenses;
  if (expenses.length > 1) out.push(message("expense", copy.expenses(expenses.length)));
  else if (expense) out.push(message("expense", copy.expense(nameOf(expense.by), expense.description, money(expense.amount), money(expense.share))));
  const settlements = events.filter((e) => e.type === "settlement");
  const [settlement] = settlements;
  if (settlements.length > 1) out.push(message("settlement", copy.settlements(settlements.length)));
  else if (settlement) out.push(message("settlement", copy.settlement(nameOf(settlement.from), money(settlement.amount))));
  const closed = events.find((e) => e.type === "closed");
  if (closed) out.push(message("closed", copy.closed(nameOf(closed.by))));
  return out;
}
