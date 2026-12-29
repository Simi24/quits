import { expect, test } from "@playwright/test";
import { addExpense, createTrip, sheet, tab } from "./trip-flow";

test("the trip in short shows its picture and the facts behind it", async ({ page }) => {
  await createTrip(page);
  await addExpense(page, { description: "Barca", amount: "90,00" });
  await tab(page, "Saldi").click();
  await page.getByRole("button", { name: "Il viaggio in breve" }).click();
  const dialog = sheet(page, "Il viaggio in breve");
  await expect(dialog.getByTestId("wrapup-image")).toBeVisible();
  await expect(dialog.getByTestId("wrapup-text")).toContainText("Spesi insieme: 90,00 €");
  await expect(dialog.getByTestId("wrapup-text")).toContainText("Ha anticipato di più: Simone, 90,00 €");
  await dialog.getByTestId("wrapup-image").screenshot({ path: "test-results/wrapup.png" });
});
