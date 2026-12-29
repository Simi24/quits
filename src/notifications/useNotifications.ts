import { useEffect, useState } from "react";
import { setNotify } from "../db";
import { useDevice } from "../device";
import { useTrip } from "../trip";
import { fetchPushKey, sendUnsubscription } from "./api";
import { currentSupport } from "./browser";
import { subscribeDevice } from "./subscribe";

export type EnableResult = "on" | "denied" | "failed";

/** Whether this device can be, and is, told about this trip; and the two taps that change it (SPEC.md §3.21). */
export function useNotifications() {
  const { deviceId, lang } = useDevice();
  const { tripId, token, meId, notify, reload } = useTrip();
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => void fetchPushKey().then(setKey), []);

  const enable = async (): Promise<EnableResult> => {
    // First thing after the tap: browsers only show the question straight from a gesture.
    if ((await Notification.requestPermission()) !== "granted") return "denied";
    if (!key || !token || !(await subscribeDevice({ token, deviceId, participantId: meId, lang, key }))) return "failed";
    await setNotify(tripId, true);
    await reload();
    return "on";
  };

  const disable = async (): Promise<boolean> => {
    if (!token || !(await sendUnsubscription(token, deviceId))) return false;
    await setNotify(tripId, false);
    await reload();
    return true;
  };

  const support = currentSupport();
  // Offline there is no key to fetch, but a device that asked for notifications can still see that it did.
  const available = support !== "unsupported" && token !== null && (key !== null || notify);
  return { available, support, on: notify && support === "ready" && Notification.permission === "granted", enable, disable };
}
