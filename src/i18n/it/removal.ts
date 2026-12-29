export const removal = {
  title: (n: string) => `Togli ${n}`,
  cta: (n: string) => `Togli ${n}`,
  intro: (count: number, n: string) =>
    `${count === 1 ? "1 spesa viene ridivisa" : `${count} spese vengono ridivise`} senza ${n}. Gli altri si dividono la sua parte in proporzione a quella che avevano.`,
  blocked: (n: string) => `Per togliere ${n} c'è prima qualcosa da sistemare.`,
  paid: (n: string) => `Spese pagate da ${n}: cambia chi ha pagato`,
  onlyTheirs: (n: string) => `Spese solo di ${n}: dividile con altri o eliminale`,
  settlements: "Pagamenti registrati: eliminali",
  merged: "Un altro nome è stato unito a questo: annulla prima l'unione dalla cronologia.",
};
