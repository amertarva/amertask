import { expect, test } from "@playwright/test";

const PROJECT_CARD_SELECTOR =
  'main a[href^="/projects/"]:not([href="/projects/inbox"])';

test.describe("Auth + Teams Stability", () => {
  test.setTimeout(180000);

  test("home team state stays consistent after refresh and relogin cycles", async ({
    page,
    context,
  }) => {
    const email =
      process.env.E2E_EMAIL ?? "alvinferinaputra2023@student.unas.ac.id";
    const password = process.env.E2E_PASSWORD ?? "12345678";

    const getHomeSnapshot = async () => {
      await page.goto("/home");
      await expect(page.getByText("Beranda Workspace")).toBeVisible({
        timeout: 15000,
      });

      const emptyCount = await page
        .getByText("Belum ada proyek di akun Anda")
        .count();
      const projectCards = page.locator(PROJECT_CARD_SELECTOR);
      const projectCount = await projectCards.count();

      let firstProjectText = "";
      if (projectCount > 0) {
        firstProjectText = (await projectCards.first().innerText()).trim();
      }

      return {
        empty: emptyCount > 0,
        projectCount,
        firstProjectText,
      };
    };

    const doLogin = async () => {
      await page.goto("/auth/login");
      await page.fill("#login-email", email);
      await page.fill("#login-password", password);
      await page.getByRole("button", { name: "Masuk" }).click();
      await page.waitForURL("**/home", { timeout: 30000 });
    };

    const doLogout = async () => {
      await page.goto("/home/settings");
      const sessionTab = page
        .getByRole("button", { name: "Sesi & Keamanan" })
        .or(page.getByRole("tab", { name: "Akun" }));
      await sessionTab.first().click();
      await page.getByRole("button", { name: "Keluar dari Akun" }).click();
      await Promise.race([
        page.waitForURL("**/", { timeout: 20000 }),
        page.waitForURL("**/auth/login", { timeout: 20000 }),
      ]);
    };

    // Scenario 1: login
    await doLogin();
    const baseline = await getHomeSnapshot();

    // Scenario 2: refresh while logged in
    await page.reload();
    const afterRefresh = await getHomeSnapshot();
    expect(afterRefresh.empty).toBe(baseline.empty);
    expect(afterRefresh.projectCount).toBe(baseline.projectCount);
    if (baseline.projectCount > 0) {
      expect(afterRefresh.firstProjectText).toContain(
        baseline.firstProjectText.split("\n")[0],
      );
    }

    // Scenario 3: open new tab while logged in
    const secondTab = await context.newPage();
    await secondTab.goto("/home");
    await expect(secondTab.getByText("Beranda Workspace")).toBeVisible({
      timeout: 15000,
    });
    const secondTabProjects = await secondTab
      .locator(PROJECT_CARD_SELECTOR)
      .count();
    expect(secondTabProjects).toBe(baseline.projectCount);
    await secondTab.close();

    // Scenario 4: login -> logout -> login cycle x3
    for (let i = 0; i < 3; i += 1) {
      await doLogout();
      await doLogin();
      const cycleSnapshot = await getHomeSnapshot();
      expect(cycleSnapshot.empty).toBe(baseline.empty);
      expect(cycleSnapshot.projectCount).toBe(baseline.projectCount);
      if (baseline.projectCount > 0) {
        expect(cycleSnapshot.firstProjectText).toContain(
          baseline.firstProjectText.split("\n")[0],
        );
      }
    }
  });
});
