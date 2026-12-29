import { sendSubscription } from "./api";

export interface Subscriber {
  token: string;
  deviceId: string;
  participantId: string;
  lang: "it" | "en";
  key: string;
}

const bytesOf = (base64url: string) =>
  Uint8Array.from(atob(base64url.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));

/** Gets this browser's push subscription (one for all trips) and registers it for one trip. */
export async function subscribeDevice({ token, deviceId, participantId, lang, key }: Subscriber): Promise<boolean> {
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription =
      (await registration.pushManager.getSubscription()) ??
      (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesOf(key) }));
    const { endpoint, keys } = subscription.toJSON();
    return await sendSubscription(token, { deviceId, participantId, lang, endpoint, p256dh: keys?.p256dh, auth: keys?.auth });
  } catch {
    return false;
  }
}
