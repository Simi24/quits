export type NotificationSupport = "ready" | "needs_install" | "unsupported";

interface Browser {
  /** Service worker, Push API and Notification are all there. */
  hasApis: boolean;
  ios: boolean;
  standalone: boolean;
}

/** On iOS web push exists only for the app on the Home Screen: in Safari the APIs are simply missing (SPEC.md §3.21). */
export const notificationSupport = ({ hasApis, ios, standalone }: Browser): NotificationSupport => {
  if (ios && !standalone) return "needs_install";
  return hasApis ? "ready" : "unsupported";
};
