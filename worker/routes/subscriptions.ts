import { fieldOf } from "../field.ts";
import { fail, json, readJson, tripDeleted } from "../http.ts";
import { subscriptionSchema } from "../push/subscription-schema.ts";
import { resolveTrip } from "../trip-access.ts";

/** POST /api/notifications/subscribe: this device wants news of the trip its token opens. */
export async function subscribe(request: Request, env: Env): Promise<Response> {
  const resolved = await resolveTrip(request, env);
  if (resolved instanceof Response) return resolved;
  const scope = { tripId: resolved.tripId };
  const read = await readJson(request, scope);
  if ("response" in read) return read.response;
  const parsed = subscriptionSchema.safeParse(read.body);
  if (!parsed.success) return fail(400, "bad_request", scope);

  const result = await resolved.trip.subscribe(parsed.data);
  if (result.status === "deleted") return tripDeleted(resolved.tripId, result.deleted);
  return result.value ? json(scope) : fail(413, "too_large", scope);
}

/** POST /api/notifications/unsubscribe `{ deviceId }`. */
export async function unsubscribe(request: Request, env: Env): Promise<Response> {
  const resolved = await resolveTrip(request, env);
  if (resolved instanceof Response) return resolved;
  const scope = { tripId: resolved.tripId };
  const read = await readJson(request, scope);
  if ("response" in read) return read.response;
  const deviceId = fieldOf(read.body, "deviceId");
  if (typeof deviceId !== "string") return fail(400, "bad_request", scope);

  const result = await resolved.trip.unsubscribe(deviceId);
  if (result.status === "deleted") return tripDeleted(resolved.tripId, result.deleted);
  return json(scope);
}
