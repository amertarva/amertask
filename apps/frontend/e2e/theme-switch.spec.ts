import { expect, test } from "@playwright/test";

test.describe("Theme Switching", () => {
  test("toggles dark and light mode and persists across reload", async ({
    page,
  }) => {
    await page.goto("/auth/login");

    const html = page.locator("html");
    const initiallyDark = await html.evaluate((el) =>
      el.classList.contains("dark"),
    );

    const toggleButton = page.getByRole("button", {
      name: initiallyDark ? "Aktifkan mode terang" : "Aktifkan mode gelap",
    });
    await expect(toggleButton).toBeVisible();
    await toggleButton.click();

    await expect(html).toHaveClass(initiallyDark ? /^(?!.*\bdark\b).*$/ : /\bdark\b/);

    await page.reload();
    await expect(html).toHaveClass(initiallyDark ? /^(?!.*\bdark\b).*$/ : /\bdark\b/);
  });
});
