import { expect, test, type Page } from "@playwright/test";
import { E2E_OWNER } from "./env";

// Test-only account, made through an invite and deleted again by the end of the test.
const FRIEND = { name: "Sam Friend", email: "sam@ztarz.test", password: "friend-e2e-password", next: "friend-e2e-password-2" };

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
}

test("invite a friend: sign up, reset, export, delete", async ({ page: owner, browser }) => {
  test.setTimeout(120_000);
  await signIn(owner, E2E_OWNER.email, E2E_OWNER.password);

  // The owner makes an invite.
  await owner.goto("/account");
  await expect(owner.getByText("Owner", { exact: true })).toBeVisible();
  await owner.getByLabel("Who it's for").fill("Sam");
  await owner.getByRole("button", { name: "New invite" }).click();
  const link = await owner.getByLabel("Link").inputValue();
  expect(link).toMatch(/\/sign-up\?invite=[A-Za-z0-9_-]{16}$/);

  // Without an invite, sign-up explains itself instead of showing a form.
  const ctx = await browser.newContext();
  const friend = await ctx.newPage();
  await friend.goto("/sign-up");
  await expect(friend.getByText(/invite-only/)).toBeVisible();

  // The friend signs up with it and lands on Today.
  await friend.goto(link);
  await expect(friend.getByRole("heading", { name: "You're invited" })).toBeVisible();
  await friend.getByLabel("Name").fill(FRIEND.name);
  await friend.getByLabel("Email").fill(FRIEND.email);
  await friend.getByLabel("Password").fill(FRIEND.password);
  await friend.getByRole("button", { name: "Create account" }).click();
  await expect(friend.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();

  // A member's account page has no invites or people.
  await friend.goto("/account");
  await expect(friend.getByText("Member", { exact: true })).toBeVisible();
  await expect(friend.getByRole("heading", { name: "Invite a friend" })).toHaveCount(0);

  // The owner's projects and private cards never reach them: not on the page, not in its data.
  await friend.goto("/admin");
  await expect(friend.getByText("This page could not be found.")).toBeVisible();
  const secret = "E2E-PRIVATE-MARKER";
  for (const path of ["/admin", "/admin/projects/demo", "/admin/rehearse?p=demo", "/drill?m=interview"]) {
    expect(await (await friend.request.get(path)).text(), path).not.toContain(secret);
  }
  // The same check does find it for the owner.
  expect(await (await owner.request.get("/admin/projects/demo")).text()).toContain(secret);

  // Their data downloads as JSON.
  const data = await friend.request.get("/account/export");
  expect(data.status()).toBe(200);
  expect((await data.json()).account.email).toBe(FRIEND.email);

  // The link works once.
  const other = await (await browser.newContext()).newPage();
  await other.goto(link);
  await expect(other.getByText(/already been used/)).toBeVisible();

  // The owner sees who used it and makes them a reset link.
  await owner.reload();
  await expect(owner.getByText(`Used by ${FRIEND.name}`, { exact: false })).toBeVisible();
  const row = owner.getByRole("listitem").filter({ hasText: FRIEND.email });
  await row.getByRole("button", { name: "Make a password reset link" }).click();
  const reset = await row.getByLabel("Link").inputValue();
  expect(reset).toMatch(/\/reset-password\?token=/);

  // Resetting signs the friend out everywhere; the new password works.
  await friend.goto(reset);
  await friend.getByLabel("New password").fill(FRIEND.next);
  await friend.getByRole("button", { name: "Set new password" }).click();
  await expect(friend.getByText("Password changed. Sign in with your new one.")).toBeVisible();
  await signIn(friend, FRIEND.email, FRIEND.next);

  // And they can leave, taking their data with them.
  await friend.goto("/account");
  await friend.getByLabel("Password", { exact: true }).fill(FRIEND.next);
  await friend.getByLabel("Type delete").fill("delete");
  await friend.getByRole("button", { name: "Delete my account" }).click();
  await expect(friend.getByText("Your account and its data are deleted.")).toBeVisible();

  await owner.reload();
  await expect(owner.getByText(FRIEND.email)).toHaveCount(0);
  await ctx.close();
});
