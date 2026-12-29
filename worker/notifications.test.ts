import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expense, expenseCreated } from "../domain/testing.ts";
import { toBase64Url } from "./push/base64url.ts";
import { api, bearer, newTrip } from "./testing/api.ts";

const ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc";

/** A browser's subscription with real keys, so the Worker can encrypt for it. */
async function subscription(deviceId: string, participantId: string, endpoint = ENDPOINT) {
  const keys = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const p256dh = toBase64Url((await crypto.subtle.exportKey("raw", keys.publicKey)) as ArrayBuffer);
  return { deviceId, participantId, lang: "it", endpoint, p256dh, auth: toBase64Url(crypto.getRandomValues(new Uint8Array(16))) };
}

const withKeys = async () => {
  const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"])) as CryptoKeyPair;
  const jwk = (await crypto.subtle.exportKey("jwk", pair.privateKey)) as JsonWebKey;
  const publicKey = toBase64Url((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer);
  Object.assign(env, { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: jwk.d });
  return publicKey;
};

const pushService = (status = 201) => vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(null, { status }));

const subscribeAs = async (token: string, deviceId: string, participantId: string) =>
  api("POST", "/api/notifications/subscribe", { auth: bearer(token), body: await subscription(deviceId, participantId) });

const addExpense = (token: string, id: string) =>
  api("POST", "/api/push", { auth: bearer(token), body: { operations: [expenseCreated(id, expense())] } });

afterEach(() => {
  vi.restoreAllMocks();
  Object.assign(env, { VAPID_PUBLIC_KEY: undefined, VAPID_PRIVATE_KEY: undefined });
});

describe("notifications", () => {
  it("are off until the keys are set", async () => {
    expect((await api("GET", "/api/notifications/key")).status).toBe(404);
    const publicKey = await withKeys();
    expect((await api("GET", "/api/notifications/key")).body).toEqual({ key: publicKey });
  });

  it("go to the other devices an expense involves, once", async () => {
    await withKeys();
    const { token } = await newTrip();
    expect((await subscribeAs(token, "dev-2", "p2")).status).toBe(200);
    await subscribeAs(token, "dev-1", "p1");
    const sent = pushService();
    await addExpense(token, "n1");
    await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(1));
    const [url, init] = sent.mock.calls[0]!;
    expect(url).toBe(ENDPOINT);
    expect(new Headers(init?.headers).get("Authorization")).toMatch(/^vapid t=.+, k=.+$/);
    await addExpense(token, "n1");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it("forget a subscription the push service says is gone", async () => {
    await withKeys();
    const { token } = await newTrip();
    await subscribeAs(token, "dev-2", "p2");
    const sent = pushService(410);
    await addExpense(token, "g1");
    await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(1));
    await addExpense(token, "g2");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it("stop for everyone when the link is regenerated", async () => {
    await withKeys();
    const { token } = await newTrip();
    await subscribeAs(token, "dev-2", "p2");
    const regenerated = await api("POST", "/api/trip/regenerate-link", {
      auth: bearer(token),
      body: { operation: { id: "regen", v: 2, by: "p1", device: "dev-1", at: "2026-06-01T10:00:00Z", type: "LinkRegenerated" } },
    });
    const sent = pushService();
    await addExpense(regenerated.body.token, "r1");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(sent).not.toHaveBeenCalled();
  });

  it("only post to the browsers' push services", async () => {
    const { token } = await newTrip();
    const body = await subscription("dev-2", "p2", "https://attacker.example/collect");
    expect((await api("POST", "/api/notifications/subscribe", { auth: bearer(token), body })).status).toBe(400);
  });
});
