import { clearAccessToken, getAccessToken } from "./auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

function redirectToLogin(): void {
  if (typeof window === "undefined") return;
  clearAccessToken();
  if (window.location.pathname === "/login") return;
  const next = encodeURIComponent(`${window.location.pathname}${window.location.search}`);
  window.location.replace(`/login?next=${next}`);
}

export type AllocationRuleType = "FIXED" | "PERCENTAGE";

export interface AllocationRule {
  id: string;
  name: string;
  type: AllocationRuleType;
  value: number;
  currency: string;
  priority: number;
  enabled: boolean;
  destinationType: string;
  destinationReference: string | null;
  createdAt: string;
  allocatedThisMonthMinor: number;
}

export interface AllocationLine {
  ruleId: string;
  name: string;
  amountMinor: number;
  destinationType: string;
  destinationReference: string | null;
}

export interface AllocationSkippedRule {
  ruleId: string;
  name: string;
  requestedAmountMinor: number;
  reason: string;
}

export interface AllocationPreview {
  depositAmountMinor: number;
  totalAllocatedMinor: number;
  remainingMinor: number;
  allocations: AllocationLine[];
  skippedRules: AllocationSkippedRule[];
}

export interface Deposit {
  id: string;
  amountMinor: number;
  currency: string;
  source: string;
  status: string;
  receivedAt: string;
  totalAllocatedMinor: number;
  remainingMinor: number;
  allocations: {
    ruleId: string | null;
    destinationName: string;
    amountMinor: number;
    currency: string;
    status: string;
    destinationType: string;
    destinationReference: string | null;
  }[];
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface RegistrationResponse {
  message: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  authenticated = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  if (authenticated) {
    const token = getAccessToken();
    if (!token) {
      redirectToLogin();
      throw new ApiError("Your session is unavailable. Please sign in again.", 401);
    }
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    let code: string | undefined;
    let requestId: string | undefined;
    try {
      const body = await response.json();
      message = body.message ?? body.detail ?? body.error ?? message;
      code = body.code;
      requestId = body.requestId;
    } catch {
      // Keep the generic message when the server does not return JSON.
    }
    if (authenticated && response.status === 401) redirectToLogin();
    throw new ApiError(message, response.status, code, requestId);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function registerAccount(input: {
  fullName: string;
  email: string;
  password: string;
}) {
  return request<RegistrationResponse>(
    "/auth/register",
    { method: "POST", body: JSON.stringify(input) },
    false,
  );
}

export function loginAccount(input: { email: string; password: string; rememberMe?: boolean }) {
  return request<AuthResponse>(
    "/auth/login",
    { method: "POST", body: JSON.stringify(input) },
    false,
  );
}

export function getRules() {
  return request<AllocationRule[]>("/rules");
}

export function createRule(input: {
  name: string;
  type: AllocationRuleType;
  value: number;
  priority: number;
  enabled: boolean;
  destinationType: string;
  destinationReference: string | null;
}) {
  return request<AllocationRule>("/rules", {
    method: "POST",
    body: JSON.stringify(input),
  });
}


export interface UserProfile {
  id: string;
  accountId: string;
  fullName: string;
  email: string;
  phone: string | null;
  countryCode: string;
  currency: string;
  employerName: string | null;
  emailVerified: boolean;
  createdAt: string;
}
export function getUserDataExport() {
  return request<Record<string, unknown>>("/profile/export");
}

export function getProfile() {
  return request<UserProfile>("/profile");
}
export function updateProfile(input: {
  fullName: string; phone: string | null; countryCode: string;
  currency: string; employerName: string | null;
}) {
  return request<UserProfile>("/profile", { method: "PUT", body: JSON.stringify(input) });
}
export interface NotificationPreferences {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  updatedAt: string;
}
export function getNotificationPreferences() {
  return request<NotificationPreferences>("/notification-preferences");
}
export function updateNotificationPreferences(input: Omit<NotificationPreferences, "updatedAt">) {
  return request<NotificationPreferences>("/notification-preferences", {
    method: "PUT", body: JSON.stringify(input),
  });
}
export function changePassword(input: { currentPassword: string; newPassword: string }) {
  return request<void>("/auth/change-password", { method: "POST", body: JSON.stringify(input) });
}
export function requestPasswordReset(email: string) {
  return request<void>("/auth/password-reset/request", { method: "POST", body: JSON.stringify({ email }) }, false);
}
export function confirmPasswordReset(token: string, newPassword: string) {
  return request<void>("/auth/password-reset/confirm", { method: "POST", body: JSON.stringify({ token, newPassword }) }, false);
}
export function requestEmailVerification(email: string) {
  return request<void>("/auth/email-verification/request", { method: "POST", body: JSON.stringify({ email }) }, false);
}
export function confirmEmailVerification(token: string) {
  return request<void>("/auth/email-verification/confirm", { method: "POST", body: JSON.stringify({ token }) }, false);
}
export function updateRule(id: string, input: {
  name: string; type: AllocationRuleType; value: number; priority: number;
  enabled: boolean; destinationType: string; destinationReference: string | null;
}) {
  return request<AllocationRule>(`/rules/${encodeURIComponent(id)}`, {
    method: "PUT", body: JSON.stringify(input),
  });
}

export function deleteRule(id: string) {
  return request<void>(`/rules/${id}`, { method: "DELETE" });
}

export function previewAllocation(depositAmountMinor: number) {
  return request<AllocationPreview>("/allocations/preview", {
    method: "POST",
    body: JSON.stringify({ depositAmountMinor }),
  });
}

export interface ApiPage<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export function getDepositsPage(input: { from?: string; to?: string; query?: string; status?: string; page: number; size: number }) {
  const params = new URLSearchParams({ page: String(input.page), size: String(input.size) });
  if (input.from) params.set("from", input.from);
  if (input.to) params.set("to", input.to);
  if (input.query) params.set("query", input.query);
  if (input.status) params.set("status", input.status);
  return request<ApiPage<Deposit>>(`/deposits/page?${params.toString()}`);
}

export function getDeposits() {
  return request<Deposit[]>("/deposits");
}

export function simulateDeposit(depositAmountMinor: number, idempotencyKey: string) {
  return request<Deposit>("/deposits/simulate", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ amountMinor: depositAmountMinor, currency: "NGN" }),
  });
}

export interface PaymentIntent {
  id: string;
  txRef: string;
  amountMinor: number;
  currency: string;
  status: string;
  checkoutUrl: string | null;
  createdAt: string;
}

export function createFlutterwaveCheckout(amountMinor: number, idempotencyKey: string) {
  return request<PaymentIntent>("/payments/flutterwave/checkout", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ amountMinor }),
  });
}

export function verifyFlutterwavePayment(txRef: string, transactionId: number) {
  const params = new URLSearchParams({ txRef, transactionId: String(transactionId) });
  return request<PaymentIntent>(`/payments/flutterwave/verify?${params.toString()}`);
}

export interface KycSession {
  id: string;
  referenceId: string;
  status: "IN_PROGRESS" | "PENDING" | "APPROVED" | "NEEDS_REVIEW" | "REJECTED" | "FAILED" | "ABANDONED";
  createdAt: string;
  widgetId: string;
  appId: string;
  publicKey: string;
  identityCaptured: boolean;
  identityType: "NIN" | "BVN" | null;
}

export function startKycSession(identityType: "NIN" | "BVN", identityNumber: string, consent: boolean) {
  return request<KycSession>("/kyc/sessions", {
    method: "POST",
    body: JSON.stringify({ identityType, identityNumber, consent }),
  });
}

export function getCurrentKycSession() {
  return request<KycSession>("/kyc/sessions/current");
}

export interface VirtualAccount {
  id: string;
  txRef: string;
  amountMinor: number;
  currency: string;
  accountType: "DYNAMIC" | "STATIC";
  accountNumber: string;
  bankName: string;
  status: string;
  expiryDate: string | null;
  note: string | null;
  createdAt: string;
}

export function createVirtualAccount(amountMinor: number, idempotencyKey: string) {
  return request<VirtualAccount>("/virtual-accounts", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ amountMinor }),
  });
}

export function getVirtualAccounts() {
  return request<VirtualAccount[]>("/virtual-accounts");
}

export function createPermanentVirtualAccount(idempotencyKey: string) {
  return request<VirtualAccount>("/virtual-accounts/permanent", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
  });
}
export interface Bank { code: string; name: string }
export interface Beneficiary {
  id: string;
  providerId: string;
  bankCode: string;
  bankName: string;
  accountName: string;
  maskedAccountNumber: string;
  category: string;
  narration: string | null;
  archived: boolean;
  createdAt: string;
}
export interface BeneficiaryDetail {
  beneficiary: Beneficiary;
  linkedRule: { id: string; name: string; type: string; value: number; currency: string; priority: number; enabled: boolean } | null;
}
export interface ResolvedBeneficiary {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}
export function getBanks() {
  return request<Bank[]>("/beneficiaries/banks");
}
export function resolveBeneficiary(bankCode: string, accountNumber: string) {
  return request<ResolvedBeneficiary>("/beneficiaries/resolve", {
    method: "POST", body: JSON.stringify({ bankCode, accountNumber }),
  });
}
export function createBeneficiary(bankCode: string, accountNumber: string, category = "OTHER", narration = "") {
  return request<Beneficiary>("/beneficiaries", {
    method: "POST", body: JSON.stringify({ bankCode, accountNumber, category, narration }),
  });
}
export function getBeneficiaries() {
  return request<Beneficiary[]>("/beneficiaries");
}
export function getBeneficiary(id: string) {
  return request<BeneficiaryDetail>(`/beneficiaries/${encodeURIComponent(id)}`);
}
export function updateBeneficiary(id: string, category: string, narration: string) {
  return request<Beneficiary>(`/beneficiaries/${encodeURIComponent(id)}`, {
    method: "PUT", body: JSON.stringify({ category, narration }),
  });
}
export function archiveBeneficiary(id: string) {
  return request<void>(`/beneficiaries/${id}`, { method: "DELETE" });
}
