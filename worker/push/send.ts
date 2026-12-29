import type { Message } from "./compose.ts";
import { fromBase64Url } from "./base64url.ts";
import { encryptPush } from "./encrypt.ts";
import type { Subscription } from "./subscription-schema.ts";
import { vapidAuthorization } from "./vapid.ts";
import type { VapidKeys } from "./vapid.ts";

/** A day: news of an expense is stale after that. */
const TTL_SECONDS = 24 * 60 * 60;

/** Sends one message to one browser. "gone" means the subscription is dead and must be forgotten. */
export async function sendPush(subscription: Subscription, message: Message, keys: VapidKeys): Promise<"sent" | "gone" | "failed"> {
  const body = await encryptPush(new TextEncoder().encode(JSON.stringify(message)), {
    p256dh: fromBase64Url(subscription.p256dh),
    auth: fromBase64Url(subscription.auth),
  });
  const response = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidAuthorization(subscription.endpoint, keys),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(TTL_SECONDS),
      Urgency: "normal",
    },
    body,
    redirect: "error",
  });
  if (response.status === 404 || response.status === 410) return "gone";
  return response.ok ? "sent" : "failed";
}
