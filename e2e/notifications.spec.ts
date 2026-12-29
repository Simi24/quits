import { expect, test } from "@playwright/test";
import { createTrip, tab } from "./trip-flow";

// Delivery needs a real push service: it is checked on real phones (SPEC.md §3.21). Here: the server without
// keys offers nothing, and with keys the question is asked only on the tap.
test("without keys on the server there is no notifications setting", async ({ page }) => {
  await createTrip(page);
  await tab(page, "Viaggio").click();
  await expect(page.getByRole("heading", { name: "Partecipanti" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Avvisami" })).toHaveCount(0);
});

test("with keys, a refused permission is explained", async ({ page }) => {
  await page.route("**/api/notifications/key", (route) => route.fulfill({ json: { key: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8" } }));
  await page.addInitScript(() => {
    Notification.requestPermission = () => Promise.resolve("denied");
  });
  await createTrip(page);
  await tab(page, "Viaggio").click();
  await page.getByRole("button", { name: "Avvisami" }).click();
  await expect(page.getByText("Le notifiche sono bloccate.")).toBeVisible();
});

test("the tap on a notification opens its trip", async ({ page }) => {
  await createTrip(page, "Sicilia");
  const tripId = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const open = indexedDB.open("quits");
        open.onsuccess = () => {
          const keys = open.result.transaction("trips").objectStore("trips").getAllKeys();
          keys.onsuccess = () => resolve(String(keys.result[0]));
        };
      }),
  );
  await page.goto(`/v/?source=pwa&trip=${tripId}`);
  await expect(page.getByRole("heading", { level: 1, name: "Sicilia" })).toBeVisible();
});
