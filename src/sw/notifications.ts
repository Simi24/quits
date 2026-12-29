/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope;

type Message = { title: string; body: string; tripId: string; tag: string };

/** Shows what the server sends, and opens the trip it is about on a tap (SPEC.md §3.21). */
export function handleNotifications(): void {
  self.addEventListener("push", (event) => {
    const { title, body, tripId, tag } = event.data?.json() as Message;
    event.waitUntil(self.registration.showNotification(title, { body, tag, icon: "/icon-192.png", data: { tripId } }));
  });

  self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const { tripId } = event.notification.data as { tripId: string };
    event.waitUntil(
      (async () => {
        const [open] = await self.clients.matchAll({ type: "window" });
        if (open) {
          open.postMessage({ type: "OPEN_TRIP", tripId });
          await open.focus();
          return;
        }
        // The trip's id, not its key: the token never goes in a URL (SPEC.md §4).
        await self.clients.openWindow(`/v/?source=pwa&trip=${encodeURIComponent(tripId)}`);
      })(),
    );
  });
}
