import { expect, test } from "@playwright/test";
import { addExpense, createTrip, tab } from "./trip-flow";

test("Saldi says who could pay the next one", async ({ page }) => {
  await createTrip(page);
  await addExpense(page, { description: "Cena", amount: "30,00" });
  await tab(page, "Saldi").click();
  await expect(page.getByTestId("next-payer")).toHaveText("La prossima spesa può pagarla Sara");
});
