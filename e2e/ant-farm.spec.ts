import { expect, test } from "@playwright/test";

test.describe("Ant farm key user flows", () => {
  test("shows dashboard with colony stats", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Муравьиная ферма" }),
    ).toBeVisible();
    await expect(page.getByText("Сейчас на ферме")).toBeVisible();
    await expect(page.getByText("всего муравьёв")).toBeVisible();

    await expect(page.getByText("Королева", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Солдаты", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Рабочие", { exact: true }).first()).toBeVisible();

    await expect(page.getByRole("heading", { name: "Колония" })).toBeVisible();
  });

  test("adds a new ant and shows it in the colony list", async ({ page }) => {
    const antName = `E2E Муравей ${Date.now()}`;

    await page.goto("/");
    await page.locator("#ant-name").fill(antName);
    await page.locator("#manage").getByRole("button", { name: "Добавить муравья" }).click();

    await expect(page.getByText("Солдат добавлен")).toBeVisible();
    await expect(page.getByRole("cell", { name: antName })).toBeVisible();
  });

  test("deletes an ant and removes it from the list", async ({ page }) => {
    const antName = `E2E Удалить ${Date.now()}`;

    await page.goto("/");

    // Create an ant to delete (self-contained scenario)
    await page.locator("#ant-name").fill(antName);
    await page.locator("#manage").getByRole("button", { name: "Добавить муравья" }).click();
    await expect(page.getByRole("cell", { name: antName })).toBeVisible();

    const row = page.getByRole("row", { name: new RegExp(antName) });
    await row.getByRole("button", { name: "Удалить" }).click();

    await expect(page.getByRole("alertdialog")).toBeVisible();
    await page.getByRole("alertdialog").getByRole("button", { name: "Удалить" }).click();

    await expect(page.getByText("Муравей удалён")).toBeVisible();
    await expect(page.getByRole("cell", { name: antName })).toHaveCount(0);
  });
});
