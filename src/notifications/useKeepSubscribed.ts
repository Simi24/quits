import { useEffect } from "react";
import { useDevice } from "../device";
import { useTrip } from "../trip";
import { fetchPushKey } from "./api";
import { currentSupport } from "./browser";
import { subscribeDevice } from "./subscribe";

/**
 * Says again who and where this device is, whenever the trip opens, the link changes, or it becomes
 * someone else: the server's copy follows without anyone doing anything.
 */
export function useKeepSubscribed() {
  const { deviceId, lang } = useDevice();
  const { token, meId, notify } = useTrip();
  useEffect(() => {
    if (!notify || !token || !meId || currentSupport() !== "ready" || Notification.permission !== "granted") return;
    void fetchPushKey().then(async (key) => {
      if (key) await subscribeDevice({ token, deviceId, participantId: meId, lang, key });
    });
  }, [notify, token, meId, deviceId, lang]);
}
