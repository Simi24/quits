import type { Dictionary } from "../dictionary";

export const removal: Dictionary["removal"] = {
  title: (n) => `Remove ${n}`,
  cta: (n) => `Remove ${n}`,
  intro: (count, n) =>
    `${count === 1 ? "1 expense is split again" : `${count} expenses are split again`} without ${n}. The others share their part in proportion to what they already had.`,
  blocked: (n) => `To remove ${n}, something has to be sorted out first.`,
  paid: (n) => `Expenses paid by ${n}: change who paid`,
  onlyTheirs: (n) => `Expenses only for ${n}: split them with others or delete them`,
  settlements: "Recorded settlements: delete them",
  merged: "Another name was merged into this one: undo the merge from the history first.",
};
