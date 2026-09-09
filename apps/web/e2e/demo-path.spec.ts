import { expect, test } from "@playwright/test";

async function enterDemoWorkspace(page: import("@playwright/test").Page) {
  await page.goto("/sign-in");
  const demoButton = page.getByRole("button", {
    name: /Continue with demo workspace/i,
  });
  await expect(demoButton).toBeVisible({ timeout: 15_000 });
  await demoButton.click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
}

test.describe("demo evaluator path", () => {
  test("demo workspace → supplier inventory → run now", async ({ page }) => {
    test.setTimeout(90_000);
    await enterDemoWorkspace(page);

    await page.getByRole("link", { name: /Supplier Inventory/i }).first().click();
    await expect(page).toHaveURL(/\/flows\/flow_supplier_inventory/);

    await page.getByRole("button", { name: /Run now/i }).click();

    await expect(page).toHaveURL(/\/flows\/flow_supplier_inventory\/runs\//, {
      timeout: 30_000,
    });
    await expect(page.getByRole("heading", { name: "Run detail" })).toBeVisible();

    await expect(page.getByRole("button", { name: /Run again/i })).toBeEnabled({
      timeout: 60_000,
    });
  });

  test("reliability page loads eval suite", async ({ page }) => {
    test.setTimeout(60_000);
    await enterDemoWorkspace(page);

    await page.goto("/reliability");
    await expect(
      page.getByText(/Silent wrong values: 0|Silent wrong rate/i).first(),
    ).toBeVisible({ timeout: 30_000 });
  });
});
