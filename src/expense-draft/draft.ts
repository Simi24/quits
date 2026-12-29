import { OTHER_CATEGORY_ID, convertAmount, expenseSnapshotSchema, inTripCurrency, minorDigits, splitExpense, validateExpense } from "../../domain";
import type { DefaultSplit, ExpenseIssue, ExpenseSnapshot, Participant, SplitMethod, SplitResult } from "../../domain";
import { amountToInput, parseAmount } from "../format/money";
import type { Locale } from "../format/money";

type Id = string;

/** What the expense sheet edits: text as typed, until it is turned into a snapshot. */
export interface ExpenseDraft {
  kind: "expense" | "refund";
  description: string;
  amount: string;
  date: string;
  categoryId: string;
  note: string;
  /** The currency paid; the trip's unless chosen otherwise. Every amount typed is in it (SPEC.md §3.22). */
  currency: string;
  /** How much one unit of `currency` is worth in the trip's; null until known. */
  rate: number | null;
  /** The trip-currency amount typed by hand, which wins over the rate; empty to follow the rate. */
  charged: string;
  multiPayer: boolean;
  payer: Id;
  payerAmounts: Record<Id, string>;
  method: SplitMethod;
  among: Id[];
  shares: Record<Id, number>;
  exact: Record<Id, string>;
  percent: Record<Id, string>;
  /** Shown as a hint while the split still is the trip's default. */
  fromDefault: boolean;
}

export interface DraftContext {
  currency: string;
  locale: Locale;
  participants: Participant[];
}

/** What the domain finds wrong with an expense, plus what only a half-filled form can get wrong. */
export type DraftIssue = ExpenseIssue | { code: "date_missing" } | { code: "rate_missing" };

export interface Evaluation {
  /** What would be saved, in the trip currency. */
  snapshot: ExpenseSnapshot;
  /** As typed, in the draft's currency. */
  entered: ExpenseSnapshot;
  issues: DraftIssue[];
  /** Each person's share and who got the leftover cent; null while the amount or the split is not valid. */
  result: SplitResult | null;
}

const everyoneOnce = (participants: Participant[]): Record<Id, number> =>
  Object.fromEntries(participants.map((p) => [p.id, 1]));

/** A new expense: the device's person pays, the trip's default split is prefilled (SPEC.md §3.5). */
export function newDraft(ctx: DraftContext, meId: Id, defaultSplit: DefaultSplit, today: string): ExpenseDraft {
  return {
    kind: "expense",
    description: "",
    amount: "",
    date: today,
    categoryId: OTHER_CATEGORY_ID,
    note: "",
    currency: ctx.currency,
    rate: null,
    charged: "",
    multiPayer: false,
    payer: meId,
    payerAmounts: {},
    method: defaultSplit.method === "shares" ? "shares" : "equal",
    among: ctx.participants.map((p) => p.id),
    shares: defaultSplit.method === "shares" ? { ...defaultSplit.shares } : everyoneOnce(ctx.participants),
    exact: {},
    percent: {},
    fromDefault: true,
  };
}

/** The sheet for an existing expense, so editing starts from what was saved. */
export function draftFromSnapshot(snapshot: ExpenseSnapshot, ctx: DraftContext): ExpenseDraft {
  const { original } = snapshot;
  const currency = original?.currency ?? ctx.currency;
  // Start from what was typed. The rate is the one the two amounts imply, so it never moves on its own.
  const split = original?.exact && snapshot.split.method === "exact" ? { method: "exact" as const, amounts: original.exact } : snapshot.split;
  const amount = original?.amount ?? snapshot.amount;
  const payers = original?.payers ?? snapshot.payers;
  const rate = original ? snapshot.amount / original.amount / 10 ** (minorDigits(ctx.currency) - minorDigits(currency)) : null;
  const text = (minor: number) => amountToInput(minor, currency, ctx.locale);
  const mark = (n: number) => String(n).replace(".", ctx.locale === "it" ? "," : ".");
  return {
    kind: snapshot.amount < 0 ? "refund" : "expense",
    description: snapshot.description,
    amount: text(amount),
    currency,
    rate,
    charged: "",
    date: snapshot.date,
    categoryId: snapshot.categoryId,
    note: snapshot.note ?? "",
    multiPayer: payers.length > 1,
    payer: payers[0]?.participantId ?? ctx.participants[0]?.id ?? "",
    payerAmounts: Object.fromEntries(payers.map((p) => [p.participantId, text(p.amount)])),
    method: split.method,
    among: split.method === "equal" ? [...split.among] : ctx.participants.map((p) => p.id),
    shares: split.method === "shares" ? { ...split.shares } : everyoneOnce(ctx.participants),
    exact: split.method === "exact" ? Object.fromEntries(Object.entries(split.amounts).map(([id, v]) => [id, text(v)])) : {},
    percent: split.method === "percentage" ? Object.fromEntries(Object.entries(split.percentages).map(([id, v]) => [id, mark(v)])) : {},
    fromDefault: false,
  };
}

const percentOf = (text: string | undefined): number => {
  const value = Number((text ?? "").replace(",", "."));
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : 0;
};

function splitOf(draft: ExpenseDraft, ctx: DraftContext): ExpenseSnapshot["split"] {
  const ids = ctx.participants.map((p) => p.id);
  const minor = (text: string | undefined) => parseAmount(text ?? "", draft.currency) ?? 0;
  switch (draft.method) {
    case "equal":
      return { method: "equal", among: ids.filter((id) => draft.among.includes(id)) };
    case "shares":
      return { method: "shares", shares: Object.fromEntries(ids.map((id) => [id, draft.shares[id] ?? 0]).filter(([, n]) => (n as number) > 0)) };
    case "exact":
      return { method: "exact", amounts: Object.fromEntries(ids.map((id) => [id, minor(draft.exact[id])]).filter(([, n]) => (n as number) > 0)) };
    case "percentage":
      return { method: "percentage", percentages: Object.fromEntries(ids.map((id) => [id, percentOf(draft.percent[id])]).filter(([, n]) => (n as number) > 0)) };
  }
}

/** Turns the draft into the snapshot an operation carries, with the domain's verdict and live shares. */
export function evaluateDraft(draft: ExpenseDraft, ctx: DraftContext): Evaluation {
  const sign = draft.kind === "refund" ? -1 : 1;
  const typed = parseAmount(draft.amount, draft.currency);
  const amount = typed !== null && typed > 0 ? typed : 0;
  const payers = draft.multiPayer
    ? ctx.participants
        .map((p) => ({ participantId: p.id, amount: parseAmount(draft.payerAmounts[p.id] ?? "", draft.currency) ?? 0 }))
        .filter((p) => p.amount > 0)
        .map((p) => ({ ...p, amount: sign * p.amount }))
    : [{ participantId: draft.payer, amount: sign * amount }];
  const entered: ExpenseSnapshot = {
    description: draft.description.trim(),
    amount: sign * amount,
    date: draft.date,
    categoryId: draft.categoryId,
    payers,
    split: splitOf(draft, ctx),
    ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
  };
  const dated = expenseSnapshotSchema.shape.date.safeParse(entered.date).success;
  const issues: DraftIssue[] = [...validateExpense(entered), ...(dated ? [] : [{ code: "date_missing" as const }])];
  const splitIsValid = !issues.some((i) => i.code.startsWith("split_") || i.code.startsWith("exact_") || i.code.startsWith("percentage_"));

  let snapshot = entered;
  let convertible = true;
  if (draft.currency !== ctx.currency) {
    const total = chargedOf(draft, ctx, sign * amount);
    convertible = total > 0 && issues.length === 0;
    if (amount > 0 && total <= 0) issues.push({ code: "rate_missing" });
    if (total > 0 && amount > 0 && splitIsValid && payers.length > 0) {
      snapshot = inTripCurrency(entered, draft.currency, total, ctx.participants.map((p) => p.id));
      convertible = true;
    }
  }
  const result = amount > 0 && splitIsValid && convertible ? splitExpense(snapshot.amount, snapshot.split, ctx.participants.map((p) => p.id)) : null;
  return { snapshot, entered, issues, result };
}

/** The trip-currency value of what was paid, unsigned: typed by hand, else at the rate, else 0. */
export function chargedOf(draft: ExpenseDraft, ctx: DraftContext, amount: number): number {
  if (draft.charged.trim()) return parseAmount(draft.charged, ctx.currency) ?? 0;
  return draft.rate === null ? 0 : Math.abs(convertAmount(amount, draft.currency, ctx.currency, draft.rate));
}
