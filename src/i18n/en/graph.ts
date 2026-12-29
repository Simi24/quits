import type { Dictionary } from "../dictionary";

export const graph: Dictionary["graph"] = {
  title: "Who owes whom",
  magic: "Quits magic",
  back: "Show the tangle again",
  tangled: (n) => (n === 1 ? "1 debt." : `${n} debts between you.`),
  enough: (n) => (n === 1 ? "1 payment is enough." : `${n} payments are enough.`),
  receives: (amount) => `gets ${amount}`,
  gives: (amount) => `gives ${amount}`,
  even: "even",
  owes: (from, to, amount) => `${from} owes ${to} ${amount}`,
};
