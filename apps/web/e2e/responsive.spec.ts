import { expect, test } from "@playwright/test";

const publicRoutes = [
  { path: "/", heading: /salary partitions/i },
  { path: "/login", heading: /welcome back/i },
  { path: "/register", heading: /get started with paysplit/i },
  { path: "/verify-email", heading: /send a verification link/i },
  { path: "/forgot-password", heading: /forgot password/i },
];

const viewportWidths = [320, 360, 390, 768, 1024, 1440];

for (const route of publicRoutes) {
  test.describe(`responsive layout: ${route.path}`, () => {
    for (const width of viewportWidths) {
      test(`renders without page-level horizontal overflow at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route.path);
        await expect(page.getByRole("heading", { name: route.heading }).first()).toBeVisible();
        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
        }));
        expect(
          Math.max(dimensions.document, dimensions.body),
          `horizontal overflow at ${width}px: ${JSON.stringify(dimensions)}`,
        ).toBeLessThanOrEqual(dimensions.viewport + 1);
      });
    }
  });
}

test("authentication forms expose labelled required fields", async ({ page }) => {
  for (const path of ["/login", "/register", "/forgot-password"]) {
    await page.goto(path);
    const unlabelled = await page.locator("input").evaluateAll(inputs =>
      inputs.filter(input => {
        const field = input as HTMLInputElement;
        return !field.labels?.length &&
          !field.getAttribute("aria-label") &&
          !field.getAttribute("aria-labelledby");
      }).map(input => input.outerHTML),
    );
    expect(unlabelled, `unlabelled input(s) on ${path}`).toEqual([]);
    await expect(page.locator("main")).toHaveCount(1);
  }
});

test("keyboard focus is visible on public navigation", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toBeVisible();
  await expect.poll(() => focused.evaluate(element => getComputedStyle(element).outlineStyle)).toBe("solid");
});

test("login password visibility control remains keyboard-accessible", async ({ page }) => {
  await page.goto("/login");
  const password = page.getByLabel("Password");
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide" }).click();
  await expect(password).toHaveAttribute("type", "password");
});


test("signup sends the user to email verification without creating a session", async ({ page }) => {
  await page.route("**/api/v1/auth/register", route => route.fulfill({
    status: 201,
    contentType: "application/json",
    body: JSON.stringify({ message: "Account created. Check your email for a verification link." }),
  }));
  await page.goto("/register");
  await page.getByLabel("First name").fill("Ada");
  await page.getByLabel("Last name").fill("Lovelace");
  await page.getByLabel("Email address").fill("ada@example.com");
  await page.getByLabel("Create password").fill("a-very-secure-password");
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/verify-email\?sent=1&email=ada%40example\.com/);
  await expect(page.getByRole("heading", { name: /check your inbox/i })).toBeVisible();
  const token = await page.evaluate(() =>
    sessionStorage.getItem("paysplit_access_token") ?? localStorage.getItem("paysplit_access_token"),
  );
  expect(token).toBeNull();
});

test("verification link confirmation offers sign-in after success", async ({ page }) => {
  await page.route("**/api/v1/auth/email-verification/confirm", route => route.fulfill({ status: 204 }));
  await page.goto("/verify-email?token=one-time-token");
  await page.getByRole("button", { name: /verify email/i }).click();

  await expect(page.getByRole("heading", { name: /email verified/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /continue to sign in/i })).toHaveAttribute("href", "/login?next=%2Fonboarding%2Fprofile");
});

test("verification page can resend a link", async ({ page }) => {
  await page.route("**/api/v1/auth/email-verification/request", route => route.fulfill({ status: 202 }));
  await page.goto("/verify-email?email=ada%40example.com");
  await expect(page.getByLabel("Email address")).toHaveValue("ada@example.com");
  await page.getByRole("button", { name: /send verification link/i }).click();

  await expect(page.getByRole("heading", { name: /check your inbox/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /resend verification link/i })).toBeVisible();
});
