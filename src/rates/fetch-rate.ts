import { readDevice, updateDevice } from "../db";

export interface Rate {
  rate: number;
  /** The day the rate is of. */
  date: string;
}

/**
 * The rate from the server, remembered per pair; with no connection, the last one remembered (SPEC.md §3.22).
 * Null when there is neither.
 */
export async function fetchRate(token: string, from: string, to: string, date: string): Promise<Rate | null> {
  const pair = `${from}>${to}`;
  try {
    const response = await fetch(`/api/rate?from=${from}&to=${to}&date=${date}`, {
      headers: { Authorization: `Bearer ${token}` },
      referrerPolicy: "no-referrer",
    });
    if (response.ok) {
      const body = (await response.json()) as Rate;
      const found = { rate: body.rate, date: body.date };
      await updateDevice({ rates: { ...(await readDevice()).rates, [pair]: found } });
      return found;
    }
  } catch {
    // Offline: fall through to what was remembered.
  }
  return (await readDevice()).rates?.[pair] ?? null;
}
