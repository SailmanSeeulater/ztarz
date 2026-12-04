import { expect, test } from "@playwright/test";
import { E2E_OWNER } from "./env";

// Uses the fixture deck in e2e/private-cards.json. invites.spec.ts checks that friends can't see any of it.
test("rehearse a project", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(E2E_OWNER.email);
  await page.getByLabel("Password").fill(E2E_OWNER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();

  await page.goto("/account");
  await page.getByRole("link", { name: "Open your projects" }).click();
  await expect(page.getByRole("heading", { name: "Your projects", level: 1 })).toBeVisible();
  await expect(page.getByText("0 of 3 solid · 1 resume claim to reword")).toBeVisible();

  // The project page: claims with their verdicts, and answers hidden until you open them.
  await page.getByRole("link", { name: /^Demo app/ }).click();
  await expect(page.getByRole("heading", { name: "Demo app", level: 1 })).toBeVisible();
  await expect(page.getByText("Not found", { exact: true })).toBeVisible();
  await expect(page.getByText("The database.")).toBeHidden();
  await page.getByText("What would break first?").click();
  await expect(page.getByText("The database.")).toBeVisible();

  // A rehearsal asks the pitch first and the weakest spot last, and saves the ratings.
  await page.getByRole("link", { name: "Rehearse this project" }).click();
  await expect(page.getByRole("timer", { name: "Time speaking" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  for (const title of ["Demo app: the pitch", "Demo app: the weakest spot"]) {
    await expect(page.locator("main h2").first()).toHaveText(title);
    await page.getByRole("button", { name: "Reveal answer" }).click();
    await page.getByRole("button", { name: /^Easy/ }).click();
  }
  await expect(page.getByRole("heading", { name: "Rehearsal complete" })).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByText("2 of 3 solid · 1 resume claim to reword")).toBeVisible();
});
