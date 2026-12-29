import { fail, json } from "../http.ts";
import { logError } from "../log.ts";
import { resolveTrip } from "../trip-access.ts";

const SOURCE = "https://api.frankfurter.dev/v2/rates";

/**
 * GET /api/rate?from&to&date: the reference rate of a day (SPEC.md §3.22), asked here so the service never
 * sees who is travelling. Only for someone with a trip link: this is not an open proxy.
 */
export async function rate(request: Request, env: Env): Promise<Response> {
  const resolved = await resolveTrip(request, env);
  if (resolved instanceof Response) return resolved;
  const scope = { tripId: resolved.tripId };
  const query = new URL(request.url).searchParams;
  const [from, to, date] = [query.get("from") ?? "", query.get("to") ?? "", query.get("date") ?? ""];
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, "bad_request", scope);

  // A day that has not come yet has no rate: the latest one stands in.
  const when = date < new Date().toISOString().slice(0, 10) ? `&date=${date}` : "";
  try {
    const response = await fetch(`${SOURCE}?base=${from}&quotes=${to}${when}`, { signal: AbortSignal.timeout(5000) });
    const [found] = response.ok ? ((await response.json()) as { date?: unknown; rate?: unknown }[]) : [];
    if (typeof found?.rate !== "number" || !(found.rate > 0)) return fail(404, "no_rate", scope);
    return json({ ...scope, rate: found.rate, date: String(found.date) });
  } catch (error) {
    logError("/api/rate", error);
    return fail(502, "rate_unreachable", scope);
  }
}
