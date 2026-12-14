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
  await expect.poll(() => new URL(page.url()).pathname).toBe("/login");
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


test("registration sends the user to email verification after account creation", async ({ page }) => {
  let registration: unknown;
  await page.route("**/api/v1/auth/register", async route => {
    registration = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ message: "Verification email sent." }),
    });
  });

  await page.goto("/register");
  await page.getByLabel("First name").fill("Ada");
  await page.getByLabel("Last name").fill("Lovelace");
  await page.getByLabel("Email address").fill("ada@example.com");
  await page.getByLabel("Create password").fill("A-secure-test-password-123");
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/verify-email\?sent=1&email=ada%40example\.com$/);
  expect(registration).toEqual(expect.objectContaining({
    fullName: "Ada Lovelace",
    email: "ada@example.com",
    password: "A-secure-test-password-123",
  }));
});

test("registration displays a server-side duplicate-email error", async ({ page }) => {
  await page.route("**/api/v1/auth/register", route => route.fulfill({
    status: 409,
    contentType: "application/json",
    body: JSON.stringify({ message: "An account with this email already exists." }),
  }));

  await page.goto("/register");
  await page.getByLabel("First name").fill("Ada");
  await page.getByLabel("Last name").fill("Lovelace");
  await page.getByLabel("Email address").fill("ada@example.com");
  await page.getByLabel("Create password").fill("A-secure-test-password-123");
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page.locator("p.error")).toContainText(/already exists/i);
  await expect(page).toHaveURL(/\/register$/);
});

test("salary and KYC workspaces redirect unauthenticated visitors to sign in", async ({ page }) => {
  await page.goto("/salary");
  await expect.poll(() => new URL(page.url()).pathname).toBe("/login");

  await page.goto("/kyc");
  await expect.poll(() => new URL(page.url()).pathname).toBe("/login");
});
