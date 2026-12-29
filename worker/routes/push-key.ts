import { fail, json } from "../http.ts";
import { vapidKeys } from "../push/vapid.ts";

/** GET /api/notifications/key: the public half of the signing key, which a browser needs to subscribe. */
export async function pushKey(_request: Request, env: Env): Promise<Response> {
  const keys = vapidKeys(env);
  return keys ? json({ key: keys.publicKey }) : fail(404, "notifications_off");
}
