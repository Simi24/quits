import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { addExpense, createTrip, tab } from "./trip-flow.ts";

test("Saldi draws who owes whom and untangles it into the suggested payments", async ({ page }) => {
  await createTrip(page, "Sardegna 2026", ["Simone", "Sara", "Luca"]);
  await addExpense(page, { description: "Cena", amount: "90,00" });
  await tab(page, "Saldi").click();

  const graph = page.getByTestId("debt-graph");
  await expect(graph).toContainText("2 debiti tra di voi.");
  await graph.getByRole("button", { name: "La magia di Quits" }).click();
  await expect(graph).toContainText("Bastano 2 bonifici.");
  await expect(graph.locator(".dg-tag")).toHaveCount(2);
  await expect(graph.locator(".dg-tag").first()).toHaveCSS("opacity", "1", { timeout: 10_000 });

  const { violations } = await new AxeBuilder({ page }).include("[data-testid=debt-graph]").analyze();
  expect(violations).toEqual([]);

  await graph.getByRole("button", { name: "Rivedi il groviglio" }).click();
  await expect(graph).toContainText("2 debiti tra di voi.");
});

test("a person can be dragged without scrolling the page", async ({ page }) => {
  await createTrip(page, "Sardegna 2026", ["Simone", "Sara", "Luca"]);
  await addExpense(page, { description: "Cena", amount: "90,00" });
  await tab(page, "Saldi").click();
  const person = page.getByTestId("debt-graph").locator(".dg-node").first();
  // The people never stand still, so Playwright's own scrolling, which waits for that, would wait for ever.
  await person.evaluate((node) => node.scrollIntoView({ block: "center" }));
  const from = (await person.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 60, from.y + 80, { steps: 8 });
  await expect.poll(async () => (await person.boundingBox())!.y - from.y).toBeGreaterThan(40);
  await page.mouse.up();
  // Let go, it springs back home.
  await expect.poll(async () => Math.abs((await person.boundingBox())!.y - from.y), { timeout: 10_000 }).toBeLessThan(10);
});
