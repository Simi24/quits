import { eventsFor, foldTrip, upcastOperation } from "../../domain/index.ts";
import type { SequencedOperation, StoredOperation } from "../../domain/index.ts";
import { logError } from "../log.ts";
import { compose } from "./compose.ts";
import { sendPush } from "./send.ts";
import { listSubscriptions, removeSubscription } from "./subscriptions.ts";
import type { VapidKeys } from "./vapid.ts";

interface NotifyInput {
  sql: SqlStorage;
  tripId: string;
  log: SequencedOperation[];
  /** The operations this push added to the log: retries add nothing, so they tell nobody anything. */
  added: StoredOperation[];
  keys: VapidKeys;
}

/** Tells every subscribed device what in these operations concerns its participant (SPEC.md §3.21). */
export async function notify({ sql, tripId, log, added, keys }: NotifyInput): Promise<void> {
  const subscriptions = listSubscriptions(sql);
  if (subscriptions.length === 0) return;
  const trip = foldTrip(log);
  const news = added.map(upcastOperation);
  await Promise.all(
    subscriptions.map(async (subscription) => {
      const events = eventsFor(trip, news, { participantId: subscription.participantId, device: subscription.deviceId });
      for (const message of compose(trip, tripId, subscription.lang, events)) {
        try {
          if ((await sendPush(subscription, message, keys)) === "gone") return removeSubscription(sql, subscription.deviceId);
        } catch (error) {
          logError("push", error);
        }
      }
    }),
  );
}
