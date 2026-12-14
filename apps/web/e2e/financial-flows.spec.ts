import { expect, test } from "@playwright/test";

test("login reports a controlled authentication failure without creating a session", async ({ page }) => {
  await page.route("**/api/v1/auth/login", route => route.fulfill({
    status: 401,
    contentType: "application/json",
    body: JSON.stringify({ message: "Invalid email or password." }),
  }));

  await page.goto("/login");
  await page.getByLabel("Email address").fill("ada@example.com");
  await page.getByLabel("Password").fill("incorrect-password");
  await page.getByRole("button", { name: /sign in/i }).click();

  await expect(page.locator("p.error")).toContainText(/invalid email or password/i);
  await expect(page).toHaveURL(/\/login$/);
  const token = await page.evaluate(() =>
    Object.keys(localStorage).concat(Object.keys(sessionStorage)).filter(key => /token|auth/i.test(key)),
  );
  expect(token).toEqual([]);
});

test("forgot-password flow displays the privacy-preserving confirmation", async ({ page }) => {
  await page.route("**/api/v1/auth/password-reset/request", route => route.fulfill({ status: 202 }));

  await page.goto("/forgot-password");
  await page.getByLabel("Email address").fill("ada@example.com");
  await page.getByRole("button", { name: /send reset link/i }).click();

  await expect(page.getByRole("status")).toContainText(/if an account matches that address/i);
  await expect(page.getByRole("link", { name: /back to sign in/i })).toBeVisible();
});

test("six-digit email verification accepts a pasted code and confirms success", async ({ page }) => {
  let confirmationBody: unknown;
  await page.route("**/api/v1/auth/email-verification/confirm-otp", async route => {
    confirmationBody = route.request().postDataJSON();
    await route.fulfill({ status: 204 });
  });

  await page.goto("/verify-email?sent=1&email=ada%40example.com");
  const firstDigit = page.getByLabel("Digit 1 of 6");
  await firstDigit.focus();
  await page.keyboard.insertText("482619");
  await page.getByRole("button", { name: /verify email with code/i }).click();

  await expect(page.getByRole("heading", { name: /email verified/i })).toBeVisible();
  expect(confirmationBody).toEqual(expect.objectContaining({ code: "482619" }));
  await expect(page.getByRole("link", { name: /continue to sign in/i })).toBeVisible();
});
