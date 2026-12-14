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


test("permanent collection account is provisioned only after approved KYC", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("paysplit_access_token", "e2e-admin-approved-token"));
  await page.route("**/api/v1/virtual-accounts", route => route.fulfill({
    status: 200, contentType: "application/json", body: JSON.stringify([]),
  }));
  await page.route("**/api/v1/kyc/sessions/current", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ id: "kyc-1", status: "APPROVED", identityType: "NIN" }),
  }));

  let idempotencyKey = "";
  await page.route("**/api/v1/virtual-accounts/permanent", async route => {
    idempotencyKey = route.request().headers()["idempotency-key"] ?? "";
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        id: "static-account-1", txRef: "STATIC-REF-1", amountMinor: 0,
        currency: "NGN", accountType: "STATIC", accountNumber: "0123456789",
        bankName: "Flutterwave MFB", status: "ACTIVE", expiryDate: null,
        note: "Permanent collection account", createdAt: "2026-12-14T10:00:00Z",
      }),
    });
  });

  await page.goto("/collection-account");
  await page.getByRole("button", { name: /generate account/i }).click();

  await expect(page.getByText("0123456789")).toBeVisible();
  await expect(page.getByRole("status")).toContainText(/permanent collection account has been created/i);
  expect(idempotencyKey).toBeTruthy();
});

test("deposit page creates a temporary bank-transfer account with the exact amount", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("paysplit_access_token", "e2e-user-token"));
  await page.route("**/api/v1/deposits", route => route.fulfill({
    status: 200, contentType: "application/json", body: JSON.stringify([]),
  }));

  let accountRequest: unknown;
  await page.route("**/api/v1/virtual-accounts", async route => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
      return;
    }
    accountRequest = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        id: "dynamic-account-1", txRef: "DYNAMIC-REF-1", amountMinor: 5_000_000,
        currency: "NGN", accountType: "DYNAMIC", accountNumber: "1234567890",
        bankName: "Flutterwave MFB", status: "PENDING",
        expiryDate: "2026-12-14T11:00:00Z", note: "Transfer the exact amount.",
        createdAt: "2026-12-14T10:00:00Z",
      }),
    });
  });

  await page.goto("/deposits");
  await page.getByRole("button", { name: /get bank transfer details/i }).click();

  await expect(page.getByText("1234567890")).toBeVisible();
  await expect(page.getByRole("status")).toContainText(/temporary flutterwave bank-transfer account has been created/i);
  expect(accountRequest).toEqual({ amountMinor: 5_000_000 });
});

test("transfer submission sends the selected beneficiary, wallet and whole-naira amount", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("paysplit_access_token", "e2e-user-token"));
  await page.route("**/api/v1/beneficiaries", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify([{
      id: "beneficiary-1", providerId: "77", bankCode: "044", bankName: "Access Bank",
      accountName: "Ada Lovelace", maskedAccountNumber: "******1234",
      category: "OTHER", narration: null, archived: false, createdAt: "2026-12-14T10:00:00Z",
    }]),
  }));
  await page.route("**/api/v1/wallets", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify([{
      id: "wallet-available", name: "Available", type: "AVAILABLE",
      currency: "NGN", balanceMinor: 1_000_000, createdAt: "2026-12-14T10:00:00Z",
    }]),
  }));
  await page.route("**/api/v1/transfers", async route => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
      return;
    }
    const body = route.request().postDataJSON();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        id: "transfer-1", beneficiaryId: body.beneficiaryId, walletAccountId: body.walletAccountId,
        amountMinor: body.amountMinor, currency: "NGN", reference: "PST-E2E-1",
        status: "PENDING_REVIEW", providerTransferId: null, narration: body.narration,
        createdAt: "2026-12-14T10:00:00Z",
      }),
    });
  });

  let transferBody: unknown;
  await page.route("**/api/v1/transfers", async route => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
      return;
    }
    transferBody = route.request().postDataJSON();
    await route.fulfill({
      status: 201, contentType: "application/json",
      body: JSON.stringify({
        id: "transfer-1", beneficiaryId: "beneficiary-1", walletAccountId: "wallet-available",
        amountMinor: 25_000, currency: "NGN", reference: "PST-E2E-1",
        status: "PENDING_REVIEW", providerTransferId: null, narration: "PaySplit transfer",
        createdAt: "2026-12-14T10:00:00Z",
      }),
    });
  });

  await page.goto("/transfers");
  await page.getByLabel("Amount (NGN)").fill("250");
  await page.getByRole("button", { name: /initiate bank transfer/i }).click();

  await expect(page.getByRole("status")).toContainText(/awaiting reconciliation/i);
  expect(transferBody).toEqual(expect.objectContaining({
    beneficiaryId: "beneficiary-1",
    walletAccountId: "wallet-available",
    amountMinor: 25_000,
  }));
});

test("admin can approve a reviewable KYC session with a recorded reason", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("paysplit_access_token", "e2e-admin-token"));
  const review = {
    sessionId: "kyc-review-1", userId: "user-1", fullName: "Ada Lovelace",
    email: "ada@example.com", referenceId: "DOJAH-REF-1", status: "NEEDS_REVIEW",
    createdAt: "2026-12-14T09:00:00Z", completedAt: "2026-12-14T09:30:00Z",
    providerStatus: "success", idType: "NIN", providerOverallStatus: true,
    identityChecksPassed: true, livenessPassed: true, identityMatchesDojah: null,
  };
  await page.route("**/api/v1/admin/kyc/reviews**", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ content: [review], page: 0, size: 20, totalElements: 1, totalPages: 1 }),
  }));

  let decisionBody: unknown;
  await page.route("**/api/v1/admin/kyc/reviews/kyc-review-1/decision", async route => {
    decisionBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        sessionId: "kyc-review-1", userId: "user-1", status: "APPROVED",
        reviewedBy: "admin@example.com", reviewedAt: "2026-12-14T10:00:00Z",
        reason: "Provider evidence manually reviewed against the recorded case reference.",
      }),
    });
  });

  await page.goto("/admin/kyc");
  await page.getByRole("button", { name: "Review" }).click();
  await page.getByLabel("Review reason (required)").fill(
    "Provider evidence manually reviewed against the recorded case reference.",
  );
  await page.getByRole("button", { name: /approve verification/i }).click();

  await expect(page.getByRole("status")).toContainText(/kyc review recorded: approved/i);
  expect(decisionBody).toEqual({
    decision: "APPROVE",
    reason: "Provider evidence manually reviewed against the recorded case reference.",
  });
});
