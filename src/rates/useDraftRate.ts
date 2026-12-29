import { useEffect, useState } from "react";
import { fetchRate } from "./fetch-rate";

interface DraftRate {
  token: string | null;
  from: string;
  to: string;
  date: string;
  /** False while the draft already has the rate it was saved with: that one stays. */
  wanted: boolean;
  onRate: (rate: number | null) => void;
}

/** Proposes the rate of the expense's day whenever the currency or the day of a draft changes. */
export function useDraftRate({ token, from, to, date, wanted, onRate }: DraftRate) {
  const [rateDate, setRateDate] = useState<string | null>(null);
  useEffect(() => {
    if (!wanted || !token || from === to || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    let current = true;
    void fetchRate(token, from, to, date).then((found) => {
      if (!current) return;
      setRateDate(found?.date ?? null);
      onRate(found?.rate ?? null);
    });
    return () => {
      current = false;
    };
    // `onRate` only sets state: what changes the question is the pair and the day.
  }, [wanted, token, from, to, date]);
  return rateDate;
}
