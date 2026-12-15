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

const genericHttpMessages = new Set([
  "bad request", "unauthorized", "forbidden", "not found", "conflict",
  "unprocessable entity", "too many requests", "internal server error",
]);

function fallbackApiMessage(status: number, fallback: string): string {
  switch (status) {
    case 400: return "Please check the information you entered and try again.";
    case 401: return "Your session has expired or your credentials are incorrect. Please sign in again.";
    case 403: return "You do not have permission to perform this action.";
    case 404: return "The requested information could not be found.";
    case 409: return "This action conflicts with an existing record. Review your entries and try again.";
    case 422: return "Some of the information you entered is invalid. Please review the form.";
    case 429: return "Too many attempts. Please wait a moment and try again.";
    default: return status >= 500 ? "PaySplit is temporarily unavailable. Please try again." : fallback;
  }
}

async function getApiError(response: Response, fallback: string): Promise<ApiError> {
  let message = fallbackApiMessage(response.status, fallback);
  let code: string | undefined;
  let requestId: string | undefined;
  try {
    const body = await response.json();
    code = typeof body.code === "string" ? body.code : undefined;
    requestId = typeof body.requestId === "string" ? body.requestId : undefined;
    const fieldErrors = body.fieldErrors && typeof body.fieldErrors === "object"
      ? Object.values(body.fieldErrors).filter((value): value is string => typeof value === "string")
      : [];
    const candidates = [body.message, body.detail, body.title, body.error];
    const useful = candidates.find(value =>
      typeof value === "string" && value.trim() && !genericHttpMessages.has(value.trim().toLowerCase())
    );
    if (fieldErrors.length) message = [...new Set(fieldErrors)].join(" ");
    else if (typeof useful === "string") message = useful;
  } catch {
    // Use a clear status-specific message when the server returns no JSON body.
  }
  return new ApiError(message, response.status, code, requestId);
}

// Deduplicate concurrent reads and briefly reuse profile/notification responses.
// Cache entries are scoped to the active access token and invalidated by every write.
type ReadEntry = { promise: Promise<unknown>; expiresAt: number | null };
const inFlightReads = new Map<string, ReadEntry>();
const REUSE_MS: Record<string, number> = {
  "/profile": 30_000,
  "/notifications": 15_000,
  "/dashboard/summary": 10_000,
};
let cacheToken: string | null | undefined;

function clearRequestCache(): void {
  inFlightReads.clear();
}

function request<T>(
  path: string,
  options: RequestInit = {},
  authenticated = true,
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  if (method !== "GET") {
    clearRequestCache();
    return rawRequest<T>(path, options, authenticated);
  }
  if (!authenticated || options.body) return rawRequest<T>(path, options, authenticated);

  const token = getAccessToken();
  if (!token) return rawRequest<T>(path, options, authenticated);
  if (cacheToken !== token) {
    clearRequestCache();
    cacheToken = token;
  }

  const key = path;
  const now = Date.now();
  const cached = inFlightReads.get(key);
  if (cached && (cached.expiresAt === null || now < cached.expiresAt)) {
    return cached.promise as Promise<T>;
  }
  if (cached) inFlightReads.delete(key);

  const entry: ReadEntry = { promise: Promise.resolve(undefined), expiresAt: null };
  const promise = rawRequest<T>(path, options, authenticated);
  entry.promise = promise;
  inFlightReads.set(key, entry);

  promise.then(
    () => {
      if (inFlightReads.get(key) !== entry) return;
      const reuseMs = REUSE_MS[path];
      if (reuseMs) entry.expiresAt = Date.now() + reuseMs;
      else inFlightReads.delete(key);
    },
    () => {
      if (inFlightReads.get(key) === entry) inFlightReads.delete(key);
    },
  );
  return promise;
}

async function rawRequest<T>(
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
    const error = await getApiError(response, "Something went wrong. Please try again.");
    if (authenticated && response.status === 401) redirectToLogin();
    throw error;
  }

  if (response.status === 202 || response.status === 204 || response.status === 205) return undefined as T;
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
  role: string;
  createdAt: string;
  profilePhotoUrl: string | null;
}
export function getUserDataExport() {
  return request<Record<string, unknown>>("/profile/export");
}

export function getProfile() {
  return request<UserProfile>("/profile");
}

export async function getProfilePhoto(): Promise<Blob | null> {
  const token = getAccessToken();
  if (!token) {
    redirectToLogin();
    throw new ApiError("Your session is unavailable. Please sign in again.", 401);
  }
  const response = await fetch(`${API_BASE_URL}/profile/photo`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new ApiError("Unable to load your profile photo.", response.status);
  return response.blob();
}

export async function uploadProfilePhoto(file: File): Promise<UserProfile> {
  const token = getAccessToken();
  if (!token) {
    redirectToLogin();
    throw new ApiError("Your session is unavailable. Please sign in again.", 401);
  }
  const form = new FormData();
  form.append("file", file, "profile-photo.jpg");
  const response = await fetch(`${API_BASE_URL}/profile/photo`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    cache: "no-store",
  });
  if (!response.ok) {
    throw await getApiError(response, "Unable to upload your profile photo.");
  }
  clearRequestCache();
  return response.json() as Promise<UserProfile>;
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
export function confirmEmailVerificationOtp(code: string) {
  return request<void>("/auth/email-verification/confirm-otp", { method: "POST", body: JSON.stringify({ code }) }, false);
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
  status: "IN_PROGRESS" | "PENDING" | "APPROVED" | "NEEDS_REVIEW" | "REJECTED" | "FAILED" | "ABANDONED" | "REVOKED";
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
  return request<void>(`/beneficiaries/${encodeURIComponent(id)}`, { method: "DELETE" });
}
export function getBeneficiaryTransfers(id: string, page = 0, size = 10) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  return request<ApiPage<Transfer>>(`/beneficiaries/${encodeURIComponent(id)}/transfers?${params.toString()}`);
}

export interface WalletAccount {
  id: string;
  name: string;
  type: string;
  currency: string;
  balanceMinor: number;
  createdAt: string;
}
export function getWallets() {
  return request<WalletAccount[]>("/wallets");
}

export interface SavingsWallet {
  id: string;
  name: string;
  category: "GENERAL" | "EMERGENCY" | "RENT" | "EDUCATION" | "HEALTH" | "TRAVEL" | "FAMILY" | "OTHER";
  currency: string;
  balanceMinor: number;
  targetMinor: number | null;
  description: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export function getSavingsWallets() {
  return request<SavingsWallet[]>("/savings-wallets");
}

export interface WalletActivity {
  id: string;
  entryType: "CREDIT" | "DEBIT";
  amountMinor: number;
  currency: string;
  referenceType: string;
  referenceId: string;
  description: string;
  createdAt: string;
}

export function getSavingsWalletActivity(walletId: string) {
  return request<WalletActivity[]>(`/savings-wallets/${encodeURIComponent(walletId)}/activity`);
}

export function createSavingsWallet(input: { name: string; category: SavingsWallet["category"]; targetMinor: number | null; description: string | null }) {
  return request<SavingsWallet>("/savings-wallets", { method: "POST", body: JSON.stringify(input) });
}

export function updateSavingsWallet(id: string, input: { name: string; category: SavingsWallet["category"]; targetMinor: number | null; description: string | null }) {
  return request<SavingsWallet>(`/savings-wallets/${id}`, { method: "PUT", body: JSON.stringify(input) });
}

export function archiveSavingsWallet(id: string) {
  return request<void>(`/savings-wallets/${id}`, { method: "DELETE" });
}

export type SalaryFrequency = "MONTHLY" | "BIWEEKLY" | "WEEKLY";
export interface SalarySchedule {
  id: string;
  frequency: SalaryFrequency;
  nextPayDate: string;
  expectedAmountMinor: number | null;
  active: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface SalaryCycle {
  id: string;
  cycleDate: string;
  executionType: "VERIFIED_DEPOSIT" | "MANUAL";
  amountMinor: number;
  allocatedMinor: number;
  remainingMinor: number;
  status: string;
  depositId: string | null;
  manualAllocationRunId: string | null;
  processedAt: string;
}
export function getSalarySchedule() {
  return request<SalarySchedule | null>("/salary-schedule").then(value => value ?? null);
}
export function saveSalarySchedule(input: { frequency: SalaryFrequency; nextPayDate: string; expectedAmountMinor: number | null; active: boolean; notes: string | null }) {
  return request<SalarySchedule>("/salary-schedule", { method: "PUT", body: JSON.stringify(input) });
}
export function getSalaryCycles() {
  return request<SalaryCycle[]>("/salary-cycles");
}
export function runSalaryCycleNow(amountMinor: number, idempotencyKey: string) {
  return request<SalaryCycle>("/salary-cycles/run-now", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ amountMinor }),
  });
}

export interface Transfer {
  id: string;
  beneficiaryId: string;
  walletAccountId: string;
  amountMinor: number;
  currency: string;
  reference: string;
  status: string;
  providerTransferId: string | null;
  narration: string;
  createdAt: string;
}
export function createTransfer(input: { beneficiaryId: string; walletAccountId: string; amountMinor: number; narration: string }, idempotencyKey: string) {
  return request<Transfer>("/transfers", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify(input),
  });
}
export function getTransfersPage(input: { from?: string; to?: string; query?: string; status?: string; page: number; size: number }) {
  const params = new URLSearchParams({ page: String(input.page), size: String(input.size) });
  if (input.from) params.set("from", input.from);
  if (input.to) params.set("to", input.to);
  if (input.query) params.set("query", input.query);
  if (input.status) params.set("status", input.status);
  return request<ApiPage<Transfer>>(`/transfers/page?${params.toString()}`);
}
export function getTransfers() {
  return request<Transfer[]>("/transfers");
}

export interface DashboardMonthlyFlow {
  key: string;
  label: string;
  incoming: number;
  outgoing: number;
}

export interface DashboardSummary {
  profile: UserProfile;
  kyc: KycSession | null;
  rules: AllocationRule[];
  recentDeposits: Deposit[];
  wallets: WalletAccount[];
  recentTransfers: Transfer[];
  salarySchedule: SalarySchedule | null;
  depositedMinor: number;
  allocatedMinor: number;
  monthlyFlow: DashboardMonthlyFlow[];
}

export function getDashboardSummary() {
  return request<DashboardSummary>("/dashboard/summary");
}

export interface ManualAllocation {
  id: string;
  amountMinor: number;
  totalAllocatedMinor: number;
  remainingMinor: number;
  status: string;
  createdAt: string;
  entries: Array<{ id: string; destinationName: string; amountMinor: number; status: string }>;
}
export function executeManualAllocation(amountMinor: number, idempotencyKey: string) {
  return request<ManualAllocation>("/wallets/allocations", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ amountMinor }),
  });
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}
export function getNotifications() {
  return request<AppNotification[]>("/notifications");
}
export function markNotificationRead(id: string) {
  return request<AppNotification>(`/notifications/${id}/read`, { method: "POST" });
}

export async function downloadWalletStatement(from: string, to: string) {
  const token = getAccessToken();
  if (!token) throw new ApiError("Your session has expired. Please sign in again.", 401);
  const params = new URLSearchParams({ from, to });
  const response = await fetch(`${API_BASE_URL}/wallets/statement?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw await getApiError(response, "Unable to download your statement.");
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = `paysplit-statement-${from}-to-${to}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export async function downloadWalletStatementPdf(from: string, to: string) {
  const token = getAccessToken();
  if (!token) throw new ApiError("Your session has expired. Please sign in again.", 401);
  const params = new URLSearchParams({ from, to });
  const response = await fetch(`${API_BASE_URL}/wallets/statement.pdf?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw await getApiError(response, "Unable to download your PDF statement.");
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = `paysplit-statement-${from}-to-${to}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export function getDeposit(id: string) {
  return request<Deposit>(`/deposits/${encodeURIComponent(id)}`);
}

export interface AdminOverview {
  totalUsers: number;
  approvedUsers: number;
  unverifiedUsers: number;
  pendingVerification: number;
  successfulDeposits: number;
  verifiedSalaryTotalMinor: number;
  salaryRecipients: number;
  pendingTransfers: number;
  failedTransfers: number;
}
export interface AdminUserSummary {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  kycStatus: string;
  temporaryFundingAccountRecordExists: boolean;
  eligibleForAdminPayIn: boolean;
  eligibilityReason: string | null;
  salaryAccountBankName: string | null;
  salaryAccountMaskedNumber: string | null;
  salaryAccountStatus: string | null;
  availableBalanceMinor: number;
  savingsBalanceMinor: number;
  totalSalaryPaidMinor: number;
  countryCode: string;
  phone: string | null;
  expectedSalaryDate: string | null;
  expectedSalaryAmountMinor: number | null;
}
export interface AdminUserPage {
  content: AdminUserSummary[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface AdminUserDetail {
  user: AdminUserSummary;
  salaryAccount: { bankName: string; maskedAccountNumber: string; status: string } | null;
  kycReview: { referenceId: string; status: string; completedAt: string | null; reviewedAt: string | null; reviewedBy: string | null; reviewReason: string | null; providerStatus: string | null; idType: string | null; providerOverallStatus: boolean | null; identityChecksPassed: boolean | null; livenessPassed: boolean | null } | null;
  recentDeposits: Array<{ id: string; externalReference: string | null; amountMinor: number; currency: string; source: string; status: string; receivedAt: string }>;
  recentTransfers: Array<{ id: string; amountMinor: number; currency: string; status: string; reference: string; createdAt: string }>;
  wallets: Array<{ id: string; name: string; type: string; currency: string; balanceMinor: number; category: string | null; targetMinor: number | null; description: string | null }>;
  walletActivity: Array<{ id: string; referenceId: string; walletName: string; entryType: string; amountMinor: number; referenceType: string; description: string; createdAt: string }>;
  beneficiaries: Array<{ id: string; accountName: string; bankName: string; maskedAccountNumber: string; category: string; nextSplitDate: string | null; createdAt: string }>;
  rules: Array<{ id: string; name: string; type: string; value: number; currency: string; priority: number; enabled: boolean; destinationType: string; destinationReference: string | null; createdAt: string; allocatedThisMonthMinor: number }>;
  splitRuns: Array<{ depositId: string; salaryAmountMinor: number; allocatedMinor: number; remainingMinor: number; status: string; createdAt: string; allocations: Array<{ ruleId: string | null; destinationName: string; destinationType: string; amountMinor: number; currency: string; status: string; transferId: string | null }>; skippedRules: Array<{ ruleId: string; name: string; requestedAmountMinor: number; reason: string }> }>;
}
export interface AdminRecentSalaryPayment {
  depositId: string;
  userId: string;
  userName: string;
  userEmail: string;
  payId: string | null;
  status: string;
  amountMinor: number;
  currency: string;
  receivedAt: string;
}
export interface AdminRecentSalaryPaymentPage {
  content: AdminRecentSalaryPayment[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface AdminSalaryDepositDetail {
  payment: AdminRecentSalaryPayment;
  allocatedMinor: number;
  remainingMinor: number;
  splitStatus: string;
  allocations: Array<{ ruleId: string | null; destinationName: string; destinationType: string; amountMinor: number; currency: string; status: string; transferId: string | null }>;
  skippedRules: Array<{ ruleId: string; name: string; requestedAmountMinor: number; reason: string }>;
}
export function getAdminSalaryDeposits(page = 0, size = 5, query = "", status = "", from = "", to = "") {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (query.trim()) params.set("query", query.trim());
  if (status) params.set("status", status);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return request<AdminRecentSalaryPaymentPage>(`/admin/salary-deposits?${params.toString()}`);
}
export function getAdminSalaryDeposit(id: string) {
  return request<AdminSalaryDepositDetail>(`/admin/salary-deposits/${encodeURIComponent(id)}`);
}

export function getAdminAccess() {
  return request<{ allowed: boolean }>("/admin/access");
}

export function getAdminOverview() {
  return request<AdminOverview>("/admin/overview");
}
export function getAdminUsers(query = "", page = 0, size = 20, status = "") {
  const params = new URLSearchParams({ query, page: String(page), size: String(size) });
  if (status) params.set("status", status);
  return request<AdminUserPage>(`/admin/users?${params.toString()}`);
}
export function getAdminUser(id: string) {
  return request<AdminUserDetail>(`/admin/users/${encodeURIComponent(id)}`);
}



export interface AdminUserWalletActivityPage {
  content: Array<{ id: string; referenceId: string; walletName: string; entryType: string; amountMinor: number; referenceType: string; description: string; createdAt: string }>;
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export function getAdminUserWalletActivity(userId: string, page = 0, size = 10, query = "", entryType = "") {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (query.trim()) params.set("query", query.trim());
  if (entryType) params.set("entryType", entryType);
  return request<AdminUserWalletActivityPage>(`/admin/users/${encodeURIComponent(userId)}/wallet-activity?${params.toString()}`);
}

export interface AdminKycReviewItem {
  sessionId: string;
  userId: string;
  fullName: string;
  email: string;
  referenceId: string;
  status: string;
  createdAt: string;
  completedAt: string | null;
  providerStatus: string | null;
  idType: string | null;
  providerOverallStatus: boolean | null;
  identityChecksPassed: boolean | null;
  livenessPassed: boolean | null;
  identityMatchesDojah: boolean | null;
}
export interface AdminKycReviewPage {
  content: AdminKycReviewItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface AdminKycReviewDecision {
  sessionId: string;
  userId: string;
  status: "APPROVED" | "REJECTED";
  reviewedBy: string;
  reviewedAt: string;
  reason: string;
}
export function getAdminKycReviews(page = 0, size = 20) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  return request<AdminKycReviewPage>(`/admin/kyc/reviews?${params.toString()}`);
}
export function revokeAdminUserKycApproval(userId: string, reason: string) {
  return request<{ sessionId: string; userId: string; status: "REVOKED"; revokedBy: string; revokedAt: string; reason: string }>(
    `/admin/users/${encodeURIComponent(userId)}/kyc/revoke`,
    { method: "POST", body: JSON.stringify({ reason }) },
  );
}

export function decideAdminKycReview(sessionId: string, decision: "APPROVE" | "REJECT", reason: string) {
  return request<AdminKycReviewDecision>(`/admin/kyc/reviews/${encodeURIComponent(sessionId)}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision, reason }),
  });
}


export interface AdminSalaryPayIn {
  payment: AdminPaymentOperation;
  targetUserName: string;
  targetUserEmail: string;
  initiatedByAdminName: string;
  initiatedByAdminEmail: string;
  runStatus: string;
  totalAllocatedMinor: number;
  remainingMinor: number;
  allocations: Array<{ ruleId: string | null; destinationName: string; destinationType: string; amountMinor: number; currency: string; status: string; transferId: string | null }>;
  skippedRules: Array<{ ruleId: string; name: string; requestedAmountMinor: number; reason: string }>;
}
export interface AdminSalaryPayInPage {
  content: AdminSalaryPayIn[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface FlutterwaveCheckout {
  id: string;
  txRef: string;
  amountMinor: number;
  currency: string;
  status: string;
  checkoutUrl: string | null;
  createdAt: string;
}
export function createAdminSalaryPayIn(userId: string, amountMinor: number, idempotencyKey: string) {
  return request<FlutterwaveCheckout>("/admin/salary-payins", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ userId, amountMinor }),
  });
}
export function verifyAdminSalaryPayIn(txRef: string, transactionId: number) {
  const params = new URLSearchParams({ txRef, transactionId: String(transactionId) });
  return request<FlutterwaveCheckout>(`/admin/salary-payins/verify?${params.toString()}`);
}
export function getAdminSalaryPayIns(page = 0, size = 20) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  return request<AdminSalaryPayInPage>(`/admin/salary-payins?${params.toString()}`);
}

export interface AdminPaymentOperation {
  id: string;
  userId: string;
  txRef: string;
  amountMinor: number;
  currency: string;
  status: string;
  providerTransactionId: string | null;
  createdAt: string;
  updatedAt: string;
  reconciliationStatus: string;
  linkedDepositId: string | null;
  linkedDepositAmountMinor: number | null;
  linkedDepositStatus: string | null;
  adminInitiatedBy: string | null;
}
export interface AdminPaymentPage {
  content: AdminPaymentOperation[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface AdminPaymentReconciliation {
  totalPaymentIntents: number;
  successfulIntents: number;
  successfulFlutterwaveDeposits: number;
  successfulIntentsMissingDeposit: number;
  initiatedIntents: number;
  failedIntents: number;
}
export function getAdminPayments(status = "", page = 0, size = 20, query = "", from = "", to = "") {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (status) params.set("status", status);
  if (query.trim()) params.set("query", query.trim());
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return request<AdminPaymentPage>(`/admin/payments?${params.toString()}`);
}
export function getAdminPaymentReconciliation() {
  return request<AdminPaymentReconciliation>("/admin/payments/reconciliation");
}
export function reconcileAdminPayment(intentId: string) {
  return request<AdminPaymentOperation>(`/admin/payments/${encodeURIComponent(intentId)}/reconcile`, {
    method: "POST",
  });
}
