/** The notification endpoints: online only, like server actions. The token goes only in `Authorization` (SPEC.md §4). */
const post = async (path: string, token: string, body: unknown): Promise<boolean> => {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      referrerPolicy: "no-referrer",
    });
    return response.ok;
  } catch {
    return false;
  }
};

export const sendSubscription = (token: string, body: unknown) => post("/api/notifications/subscribe", token, body);
export const sendUnsubscription = (token: string, deviceId: string) => post("/api/notifications/unsubscribe", token, { deviceId });

/** The server's public key; null when notifications are off there, or it cannot be reached. */
export async function fetchPushKey(): Promise<string | null> {
  try {
    const response = await fetch("/api/notifications/key", { cache: "no-store" });
    if (!response.ok) return null;
    const body = (await response.json()) as { key?: unknown };
    return typeof body.key === "string" ? body.key : null;
  } catch {
    return null;
  }
}
