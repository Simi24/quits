import { isIos, isStandalone } from "../pwa";
import { notificationSupport } from "./support";

export const currentSupport = () =>
  notificationSupport({
    hasApis: "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
    ios: isIos(navigator.userAgent, navigator.maxTouchPoints),
    standalone: isStandalone(),
  });
