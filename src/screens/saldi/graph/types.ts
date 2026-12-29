export interface Edge {
  /** Positions in `GraphData.people`. */
  from: number;
  to: number;
  amount: number;
}

export interface Person {
  name: string;
  balance: number;
  /** "riceve 45 €", "dà 20 €", or "in pari". */
  words: string;
}

export interface GraphData {
  people: Person[];
  debts: Edge[];
  payments: (Edge & { label: string })[];
}

export type Point = { x: number; y: number };
