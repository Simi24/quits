import type { Dictionary } from "../dictionary";

export const wrapup: Dictionary["wrapup"] = {
  open: "Trip in short",
  title: "Trip in short",
  spent: "Spent together",
  count: (n, days) => `${n === 1 ? "1 expense" : `${n} expenses`} over ${days === 1 ? "1 day" : `${days} days`}`,
  biggest: "Biggest expense",
  topPayer: "Paid up front the most",
  topCategory: "Where most of it went",
  perDay: "Per person, per day",
  share: "Share the picture",
  alt: "Trip summary",
};
