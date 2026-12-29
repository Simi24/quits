export const graph = {
  title: "Chi deve a chi",
  magic: "La magia di Quits",
  back: "Rivedi il groviglio",
  tangled: (n: number) => (n === 1 ? "1 debito." : `${n} debiti tra di voi.`),
  enough: (n: number) => (n === 1 ? "Basta 1 bonifico." : `Bastano ${n} bonifici.`),
  receives: (amount: string) => `riceve ${amount}`,
  gives: (amount: string) => `dà ${amount}`,
  even: "in pari",
  owes: (from: string, to: string, amount: string) => `${from} deve ${amount} a ${to}`,
};
