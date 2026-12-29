import { expect, test } from "@playwright/test";
import { createTrip, sheet, tab } from "./trip-flow";

test("a note is written with the expense, read on its receipt and found by the search", async ({ page }) => {
  await createTrip(page);
  await page.getByRole("button", { name: "Nuova spesa" }).click();
  const dialog = sheet(page, "Nuova spesa");
  await dialog.getByLabel("Cosa avete pagato?").fill("Cena");
  await dialog.getByLabel("Importo").fill("30,00");
  await dialog.getByLabel("Nota (facoltativa)").fill("C'era anche il parcheggio");
  await dialog.getByRole("button", { name: "Salva la spesa" }).click();
  await expect(dialog).toBeHidden();
  await tab(page, "Spese").click();
  await page.getByRole("searchbox").fill("parcheggio");
  await page.getByTestId("expense-row").click();
  await expect(page.getByTestId("detail-note")).toHaveText("C'era anche il parcheggio");
});
