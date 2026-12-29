import { expect, test } from "@playwright/test";
import { createTrip, sheet, tab } from "./trip-flow";

test("an expense in another currency counts in the trip's, at the rate of the day or as charged", async ({ page }) => {
  await page.route("**/api/rate?*", (route) => route.fulfill({ json: { rate: 0.04, date: "2026-06-14" } }));
  await createTrip(page);
  await page.getByRole("button", { name: "Nuova spesa" }).click();
  const dialog = sheet(page, "Nuova spesa");
  await dialog.getByLabel("Cosa avete pagato?").fill("Birre");
  await dialog.getByLabel("Valuta pagata").selectOption("CZK");
  await dialog.getByLabel("Importo").fill("750");
  await expect(dialog.getByLabel("Nei conti del viaggio (EUR)")).toHaveValue("30,00");
  await dialog.getByRole("button", { name: "Salva la spesa" }).click();
  await expect(dialog).toBeHidden();
  await tab(page, "Spese").click();
  await page.getByTestId("expense-row").click();
  await expect(page.getByTestId("detail-amount")).toHaveText("30,00 €");
  await expect(page.getByTestId("detail-original")).toContainText("750,00");

  await page.getByRole("button", { name: "Modifica" }).click();
  const edit = sheet(page, "Modifica spesa");
  await expect(edit.getByLabel("Importo")).toHaveValue("750,00");
  await edit.getByLabel("Nei conti del viaggio (EUR)").fill("31,20");
  await edit.getByRole("button", { name: "Salva le modifiche" }).click();
  await expect(page.getByTestId("detail-amount")).toHaveText("31,20 €");
});
