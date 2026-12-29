import type { Subscription } from "./subscription-schema.ts";

/** A trip has a handful of friends: far above that, someone is filling the table. */
const MAX_SUBSCRIPTIONS = 100;

type Row = { device_id: string; participant_id: string; lang: "it" | "en"; endpoint: string; p256dh: string; auth: string };

export function createSubscriptionTable(sql: SqlStorage) {
  sql.exec(`CREATE TABLE IF NOT EXISTS subscriptions (
    device_id TEXT PRIMARY KEY,
    participant_id TEXT NOT NULL,
    lang TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL
  )`);
}

/** One per device; saying it again replaces it. False when the trip is full. */
export function saveSubscription(sql: SqlStorage, s: Subscription): boolean {
  const { count } = sql.exec<{ count: number }>("SELECT COUNT(*) AS count FROM subscriptions WHERE device_id != ?", s.deviceId).one();
  if (count >= MAX_SUBSCRIPTIONS) return false;
  sql.exec(
    "INSERT OR REPLACE INTO subscriptions (device_id, participant_id, lang, endpoint, p256dh, auth) VALUES (?, ?, ?, ?, ?, ?)",
    s.deviceId, s.participantId, s.lang, s.endpoint, s.p256dh, s.auth,
  );
  return true;
}

export const listSubscriptions = (sql: SqlStorage): Subscription[] =>
  sql
    .exec<Row>("SELECT * FROM subscriptions")
    .toArray()
    .map((r) => ({ deviceId: r.device_id, participantId: r.participant_id, lang: r.lang, endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth }));

export const removeSubscription = (sql: SqlStorage, deviceId: string) => {
  sql.exec("DELETE FROM subscriptions WHERE device_id = ?", deviceId);
};

export const clearSubscriptions = (sql: SqlStorage) => {
  sql.exec("DELETE FROM subscriptions");
};
