# PaySplit — Complete Figma Product Specification & Gap Audit

**Status:** Historical design-to-code baseline. The current implementation and remaining acceptance status are maintained in [FIGMA-SCREEN-CHECKLIST.md](FIGMA-SCREEN-CHECKLIST.md); the detailed assessment below should not be read as the live status of `main`.  
**Current audit:** 12 December 2026, against frontend `main` at `425d59ede47cff6e877d9256d474bdaeb13d2153` and backend `main` at `dee7ffff0f03c8aba8ee3f96b470517c973111c0`.  
**References reviewed:** `PaySplit (5).pdf` (desktop/web, 64 pages) and `PaySplit.pdf` (mobile, 75 pages).

This document inventories unique screens and meaningful states/interactions across both exports. Repeated/blurred transition frames are called out as state variants rather than duplicated as separate pages. Sample people, account numbers, balances, dates, salary values and transaction rows in the PDFs are design placeholders and must never become signed-in customer data.

## 1. Product rules that govern implementation

1. Backend records and authenticated responses are authoritative for identity, eligibility, balances, account details, rules, transactions, provider state and ledger history.
2. Do not copy the prototype's local-storage demo authentication or hard-coded sample data.
3. A verified deposit must be provider-verified and webhook-confirmed before ledger credit/allocation. Simulated deposits are test records only; they are not cash and must not be represented as successful bank transfers.
4. The role brief's funding model is a dedicated PaySplit collection account funded by incoming salary/pay-in. Do not debit an external salary bank account. The mobile card-entry and desktop card/bank-link screens below conflict with that rule; do not store card PAN/CVV or implement direct debit as a shortcut. Resolve the intended payment-method semantics before implementation. The safe product interpretation is to provision/show the user's dedicated collection account.
5. Identity and liveness are server/provider decisions. A browser callback, screenshot or local flag cannot approve KYC. Keep raw BVN/NIN and identity documents out of logs and ordinary application records.
6. KYC may be skipped during initial setup. Beneficiary details and draft split rules may be configured before approval; account provisioning where required, split-rule activation, automatic/manual split execution and external payouts remain blocked until the latest backend KYC session is APPROVED.
7. All financial operations need idempotency, explicit pending/failed/review states, ledger reconciliation and clear sandbox labels.
8. Screens must support loading, empty, error, success, validation and permission/eligibility states where applicable.
9. Desktop and mobile are first-class layouts. A desktop route rendered in a narrow viewport is not by itself proof of mobile parity.
10. Pixel parity is not yet verified. It requires screenshots from the running app at matched viewport dimensions and comparison to the reference pages.

## 2. Screen and interaction inventory

Status key: **Present** = route/API capability exists; **Partial** = route exists but one or more visible controls, data fields or states are missing; **Missing** = no end-to-end implementation; **Blocked/Conflict** = provider configuration or product/security decision required. Screenshot parity remains **unverified** for every row until captured and compared.

### A. Public, authentication and account creation

| ID | Reference pages (desktop / mobile) | Screen and interactions required | Frontend route | Backend contract | Current assessment |
|---|---|---|---|---|---|
| PUB-01 | D2-D4, D44 / no distinct mobile marketing screen | Public landing; nav links (About, Blog, Contact), Get Started, Login; responsive hero/product preview. Store badges must not imply downloadable apps exist. | `/` | None for static content | Present; visual comparison pending. |
| AUTH-01 | D5 / M5-M6 | Sign-in; email/password, password visibility, remember-me (30 days in design), forgot password, create-account link, close/back affordance. | `/login` | `POST /api/v1/auth/login` | Partial: auth works; remember-me persistence and exact mobile treatment need verification/implementation. |
| AUTH-02 | D7 / M10 | Create account; first name, last name, email (mobile); desktop shows email or phone; confirm/sign up; navigate to sign-in. Password creation must be accounted for in the actual backend flow. | `/register` | `POST /api/v1/auth/register` | Partial: backend registration expects full name, email and password; Figma's phone/email and password-less first screen are not the same contract. |
| AUTH-03 | D9 / M8 | Six-digit email code, resend, expiry/invalid-code feedback, verified success and continuation. | `/verify-email` | Current: `POST /api/v1/auth/email-verification/request`, `POST /api/v1/auth/email-verification/confirm` (single-use token link, not numeric OTP) | Partial/contract mismatch: link token is implemented; six-digit OTP UI/contract is not. SMTP delivery must be configured and tested. |
| AUTH-04 | D5 / M7-M9 | Forgot password, email code, resend, new password + confirmation, success and return to login. | `/forgot-password`, `/reset-password` | Current: `POST /api/v1/auth/password-reset/request`, `POST /api/v1/auth/password-reset/confirm` (token link) | Partial/contract mismatch: secure token reset exists; numeric email OTP state in mobile reference does not. SMTP delivery required. |
| AUTH-05 | M5-M6 | Switch account / return to sign-up and login navigation. | `/login`, `/register` | Auth endpoints above | Partial; "switch account" exact interaction not separately designed/verified. |

### B. Registration completion, profile and KYC

| ID | Reference pages (desktop / mobile) | Screen and interactions required | Frontend route | Backend contract | Current assessment |
|---|---|---|---|---|---|
| ONB-01 | D11 / M11 | Welcome success screen; explain profile/identity and setup checklist; Continue to KYC and Go to Dashboard. | `/onboarding` | Authenticated profile/KYC/salary/wallet/rule reads | Present in candidate; screenshot and resume-state QA pending. |
| KYC-01 | D12 / M12, M66 | Profile basics: country/region, country calling code, mobile phone, currency/profile fields, progress indicator, previous/continue/skip. Mobile profile details also includes full name, email, employer, salary amount and expected payday. | `/onboarding/profile`, `/settings` | `GET/PUT /api/v1/profile`; `GET/PUT /api/v1/salary-schedule` | Partial: profile basics route added in unmerged visual PR; profile API has name/phone/country/currency/employer. Salary/payday are separate schedule fields; avatar/photo and complete profile details absent. |
| KYC-02 | D13-D14 / M13-M14, M1 | Choose Nigeria vs International ID; Nigeria BVN/NIN; International Passport/Driver's Licence; enter ID, submit/verify, OTP state and resend/invalid/pending states. | `/kyc` | `POST /api/v1/kyc/sessions`, `GET /api/v1/kyc/sessions/current`; signed Dojah webhook `/api/v1/webhooks/dojah/kyc` | Provider-config dependent. Current Dojah widget owns identity collection and approval. Verify supported ID types and OTP/liveness sequence in Dojah sandbox; do not fake BVN OTP screens. |
| KYC-03 | D15-D16 / M15-M16 | Biometric liveness camera, good-lighting instruction, face framing, capture/take shot, retry/permission-denied/pending states. | `/kyc` | Same Dojah session + signed webhook | Provider-config dependent. Current widget bundles identity/liveness; no independently managed camera capture route. |
| KYC-04 | D17 / M17 | Identity Approved result, provider confirmation, continue to setup checklist, optional skip. Also pending/rejected/retry states are required for a usable workflow. | `/kyc`, `/onboarding` | `GET /api/v1/kyc/sessions/current` | Server-backed approval exists; explicit result-state and continuation visual parity need screenshot QA. |
| ONB-02 | D11, D18-D22 / M18-M22 | Setup checklist/progress, income, wallets, beneficiaries and rules; stepper, back/next, skip, completion and return-to-dashboard. | `/onboarding`, `/salary`, `/wallets`, `/recipients`, `/allocations` | Salary schedule, wallets, beneficiaries, rules | Partial: checklist exists, but no single resumable guided wizard that persists each step and shows accurate completion. |
| ONB-03 | D18, D23 / M23 | Salary income source: employer, monthly salary amount, expected payday/day-of-month; continue/skip; save and resume. | `/salary` | `GET/PUT /api/v1/salary-schedule`; `GET/PUT /api/v1/profile` for employer | Partial: schedule exists; employer/profile and salary fields need coherent unified save/load and onboarding completion. |
| ONB-04 | D19, D25 / M2 | Payment method step (prototype shows debit card or linked bank); card verification, bank selection and account-number entry; skip/continue. | No dedicated route; `/deposits` is current funding flow | `POST/GET /api/v1/virtual-accounts`; `POST /api/v1/payments/flutterwave/checkout`, `GET /api/v1/payments/flutterwave/verify`; deposits/webhooks | Blocked/conflict: reference asks for card/bank linking, but role brief requires incoming pay-in to dedicated collection account and explicitly no external salary-account debit. Do not store card credentials. Replace with provider-backed dedicated account setup unless product owner changes funding rule. |
| ONB-05 | D18-D22 / M24-M25 | Create first wallet, choose category, optional target/no-target, accent color; back/next; validation and save. | `/wallets` | `GET/POST/PUT/DELETE /api/v1/savings-wallets` | Present for wallet CRUD; onboarding wizard integration and color/category parity need verification. |
| ONB-06 | D21 / M26 | Add first recipient/beneficiary; bank selection, 10-digit account, resolve account name, category, optional narration; save or proceed to rule. | `/recipients` | `GET /api/v1/beneficiaries/banks`, `POST /api/v1/beneficiaries/resolve`, `POST /api/v1/beneficiaries` | Present for create/resolve; integrated guided step and complete validation/confirmation states need QA. |
| ONB-07 | D22 / M27 | Create first split rule; rule name, priority, destination type, wallet/beneficiary selection, fixed/percentage amount, activate, completion confirmation. | `/allocations` | `GET/POST/PUT/DELETE /api/v1/rules`, `POST /api/v1/allocations/preview` | Partial: rule CRUD exists; condition/mode fields from D40 are not in current rule contract. End-to-end onboarding progress persistence needs QA. |
| ONB-08 | D23 / M41-M43 | Complete Account Setup progress states 34%, 50%, 100%; step statuses, Continue to KYC/Setup Checklist, Go To Dashboard, close/skip. | `/onboarding` | Profile, KYC, salary schedule, wallets, beneficiaries, rules | Partial: completion must be computed from backend state, not static percentage; ensure skipped and incomplete stages resume correctly. |

### C. Dashboard and analytics

| ID | Reference pages (desktop / mobile) | Screen and interactions required | Frontend route | Backend contract | Current assessment |
|---|---|---|---|---|---|
| DASH-01 | D18, D27-D28, D45-D46 / M28-M40 | Dashboard greeting/date, notification preview, unallocated/salary balance with hide/show, collection account details, onboarding prompt, summary cards, next split run/fund status, allocation chart/date range/legend, salary partition donut, wallet/beneficiary totals, recent activity filters/search, wallet cards, create wallet/export links. Must have populated and zero-data states. | `/dashboard` | `GET /api/v1/profile`; `GET /api/v1/wallets`; `GET /api/v1/deposits`; `GET /api/v1/transfers`; `GET /api/v1/rules`; `GET /api/v1/salary-schedule`; `GET /api/v1/salary-cycles`; `GET /api/v1/notifications`; `GET /api/v1/virtual-accounts` | Partial: dashboard derives supported API data; dedicated account provisioning, complete transaction ledger, real next-run/fund status and some account details remain absent. Do not render the PDF's balances or account number. |
| DASH-02 | D45-D46 / M38, M40-M43 | Incomplete-onboarding banner, progress prompt, CTA resumes exact unfinished step; zero balance/no activity/no wallet state. | `/dashboard`, `/onboarding` | Profile/KYC/salary/wallet/beneficiary/rule reads | Partial: dashboard prompt exists; exact resumable wizard stage and backend-calculated progress need verification. |
| DASH-03 | D43 / no dedicated mobile analytics page | Analytics cards: confirmed inflow, distributed funds, rule execution success, monthly target attainment; chart, date range, export. | `/analytics` | Deposits, transfers, wallet ledger, rules, salary cycles, statement | Partial: current analytics derives supported fields; target attainment, true rule execution outcome and selected-period export need verify against source data. |

### D. Transactions, deposits and account history

| ID | Reference pages (desktop / mobile) | Screen and interactions required | Frontend route | Backend contract | Current assessment |
|---|---|---|---|---|---|
| TX-01 | D32-D33 / M45-M46 | Full transaction/split history; search, All/Wallet/Beneficiary or All/Wallets/Transfer filters, pagination, export; grouped months on mobile; zero-transaction state. | `/transactions` | `GET /api/v1/deposits`, `GET /api/v1/transfers`, `GET /api/v1/wallets/statement` | Partial: deposits and transfers are combined; no unified paginated ledger/search/date filters matching Figma. |
| TX-02 | D34 / M47, M73 | Transaction detail; type/category, amount, status, destination, timestamp/date, settlement/reference number, copy reference, export/back. Separate inbound salary and outbound transfer details. | `/deposits/[id]`, `/transfers/[id]` | `GET /api/v1/deposits/{id}`; transfer list/detail currently needs endpoint verification (current controller exposes list; frontend detail derives from loaded list) | Partial: detail routes exist; export/copy and unified transaction detail contract need verification. |
| TX-03 | D32 / M45-M46 | Export statement CSV from transaction history; selected range or Figma export action; loading/error/download feedback. | `/transactions` | `GET /api/v1/wallets/statement?from=...&to=...` | Partial: CSV supported for date range up to 366 days; current screen defaults to 30 days and lacks range picker; PDF not in reference/export contract. |
| PAY-01 | D19, D25 / M2 | Add card or link bank payment source. | Not currently supported | Virtual accounts and Flutterwave checkout exist; no safe card vault/direct-debit feature | Conflict with dedicated incoming collection-account funding model; do not implement until requirement is reconciled. |
| PAY-02 | D18, D27, D45 / M38-M40, M65 | View/copy dedicated salary collection account number, account name and bank; account details sheet/page; mask/hide sensitive values. | `/deposits` or dedicated `/account` route needed | `GET/POST /api/v1/virtual-accounts` | Partial/blocked: current Flutterwave virtual accounts are amount-specific/temporary; permanent dedicated account provisioning is not implemented. |

### E. Destinations, wallets and beneficiaries

| ID | Reference pages (desktop / mobile) | Screen and interactions required | Frontend route | Backend contract | Current assessment |
|---|---|---|---|---|---|
| DST-01 | D35, D48-D49 / M48, M68-M70, M75 | Destinations with Wallet/Beneficiary tabs; horizontal cards/list, search, active/paused filters, next split, add/create actions, recent activity and empty states. | `/destinations`, `/wallets`, `/recipients` | Savings-wallet and beneficiary APIs | Partial: tabs/search and separate pages exist; parity and empty/paused states need comparison. |
| WAL-01 | D35-D37 / M48, M52-M53 | Wallet list/cards with name, category, balance, target/progress, created date, view wallet; create wallet modal/sheet; category/color/target/no-target; Save vs Create Rule; created-success screen; empty state. | `/wallets` | `GET/POST/PUT/DELETE /api/v1/savings-wallets` | Present for core wallet CRUD; exact create-success and Create Rule continuation states need QA. |
| WAL-02 | D38 / M50-M51 | Wallet detail; available balance, total allocated, total moved back, goal progress/target, linked rule and allocation method, last modified, reconfigure rule, Move action, transaction history filters/search/pagination/detail. | `/wallets/[id]` | `GET /api/v1/savings-wallets`, `GET /api/v1/savings-wallets/{id}/activity`; rule endpoints | Partial: wallet activity is ledger-backed; total moved-back/Move funds flow and richer goal totals are not exposed. Reconfigure link exists conceptually. |
| WAL-03 | D38 / M50 | Edit wallet, archive/delete confirmation, copy account/reference, move money from wallet back to main/available balance. | `/wallets/[id]`, `/wallets` | `PUT/DELETE /api/v1/savings-wallets/{id}`; no wallet-to-available move endpoint | Partial: edit/archive available; move-back operation missing. |
| BEN-01 | D48-D49 / M68-M69, M75 | Beneficiary list; name, bank, masked account, category, next split; search, All/Active/Paused; empty state; add action. | `/recipients`, `/destinations` | `GET /api/v1/beneficiaries` | Partial: list/create supported; pause state and full status filtering need API support. |
| BEN-02 | D50 / M70 | Add beneficiary sheet/modal; bank directory, account number, resolved account holder, category, narration, Save or Create Rule; success and validation. | `/recipients` | `GET /api/v1/beneficiaries/banks`, `POST /api/v1/beneficiaries/resolve`, `POST /api/v1/beneficiaries` | Present for create/resolve; compare success/inline resolution and mobile modal states. |
| BEN-03 | D51 / M71-M72 | Beneficiary detail; total allocated, transfer history, linked rule/method/last modified/reconfigure, account number/name/bank/category/narration; copy; overflow Edit/Delete actions and confirmation. | New `/recipients/[id]` route needed | Current API only lists/creates/resolves; beneficiary GET-by-id/update/delete endpoints missing | Missing. |
| BEN-04 | D21, D50 / M26, M70 | Beneficiary account-name resolution feedback, invalid account, unsupported bank, duplicate beneficiary and KYC restriction. | `/recipients` | `POST /api/v1/beneficiaries/resolve`, `POST /api/v1/beneficiaries` | Core resolve/create present; full edge-case QA required. |

### F. Split rules and allocation

| ID | Reference pages (desktop / mobile) | Screen and interactions required | Frontend route | Backend contract | Current assessment |
|---|---|---|---|---|---|
| RULE-01 | D39-D40 / M54 | Split rules overview; monthly salary baseline, total allocated, remainder, allocation progress/breakdown, rule cards/table, All/Active/Paused, search, add rule, destination/method/condition/mode/allocated this month. | `/allocations` | `GET /api/v1/rules`, salary schedule, allocation preview | Partial: rules and basic destination mix exist; conditions, execution modes, salary baseline aggregation and allocated-this-month summary not in current API contract. |
| RULE-02 | D22, D41 / M27, M56-M57 | Create rule; name, priority, destination type (wallet/beneficiary), destination picker, fixed/percentage method and value, activate/save, validation and success. | `/allocations` | `GET/POST /api/v1/rules`, `POST /api/v1/allocations/preview` | Present for core create; mobile picker/stepper and condition/mode fields need work. |
| RULE-03 | D40 / M55 | Rule details; allocated this month, rule name, destination, condition, method; back and overflow menu. | New `/allocations/[id]` route or detail modal needed | `GET /api/v1/rules` currently list only; no GET-by-id | Partial: rule list/edit form exists; standalone detail view missing. |
| RULE-04 | D39-D40 / M54-M55, M72 | Edit, pause/reactivate, delete rule; confirm destructive action; reflect status and progress. | `/allocations` | `PUT/DELETE /api/v1/rules/{id}` (enabled flag can model pause) | Present for update/delete and enabled toggle; explicit pause/delete confirmation and state parity need QA. |
| RULE-05 | D22 / M56-M60 | Choose Wallet / Choose Beneficiary picker; selection returns to rule form; rule-created success; close/go home. | `/allocations` | Wallet, beneficiary, rule endpoints | Partial: destination selection exists; dedicated picker and completion interaction parity pending. |
| RULE-06 | D40 | Rule condition (employer/source or every inflow) and mode (monthly target / as money arrives); priority/order; fixed/percentage. | `/allocations` | Current rule DTO lacks condition and mode; requires schema/migration/API extension | Missing. |
| RULE-07 | D22, D27 | Run preview and manual/automatic split; show allocated amounts, skipped reasons and remainder; prevent duplicate processing. | `/allocations` | `POST /api/v1/allocations/preview`, `POST /api/v1/wallets/allocations`, verified deposit allocation pipeline | Present for supported savings/manual and verified-deposit flows; beneficiary rules are provider payout workflow; full idempotency/failure/retry E2E remains to test. |

### G. Notifications, profile and security

| ID | Reference pages (desktop / mobile) | Screen and interactions required | Frontend route | Backend contract | Current assessment |
|---|---|---|---|---|---|
| NOT-01 | D18, D27, D45 / M44 | Dashboard notification preview, View action, notifications list grouped by date, All/Unread/Read filters, read/unread state, empty state. | `/notifications` | `GET /api/v1/notifications`, `POST /api/v1/notifications/{id}/read` | Present for in-app; unread/read filters need ensure server read-state handling and parity. |
| PROF-01 | D29, D42 / M61, M66-M67 | Profile summary/drawer; avatar/name/tier/account ID/member date; View Profile; profile details/photo edit. | `/settings`, `/onboarding/profile` | `GET/PUT /api/v1/profile` | Partial: core fields exist; avatar upload, tier/account ID/member date and dedicated profile details page absent. |
| PROF-02 | D29 / M65 | Account details; account number, account name, bank, copy action; safe masked/hide presentation. | New `/account` route or profile subview | `GET /api/v1/virtual-accounts` | Partial/blocked: temporary accounts only; dedicated salary account not implemented. |
| SET-01 | D42 / M62 | Notification preferences toggles: push/in-app, SMS, email; save/persist and delivery disclosure. | `/settings` | `GET/PUT /api/v1/notification-preferences` | Present for preference storage; email/SMS delivery not connected; label push vs in-app accurately. |
| SET-02 | D42, D63 / M61, M63 | Change password; current, new, confirm fields; validation, visibility, success; sign out after password update. | `/settings` | `POST /api/v1/auth/change-password` | Present; exact visibility controls and success state QA pending. |
| SET-03 | M61, M64 | Two-factor authentication setup/disable/recovery, device list with active device/last seen/location, revoke individual device, log out all devices. | New security routes required | No MFA/device/session management endpoints | Missing. Do not show fake device inventory or active biometrics. |
| SET-04 | M61 | Biometrics preference toggle, logout confirmation, delete account confirmation and consequences. | `/settings` plus security/action routes | Logout is local token clear; no biometric preference or delete-account API | Missing except local logout; delete account requires explicit backend workflow and confirmation. |
| SET-05 | D31 | Sign-out confirmation with Cancel/Sign out. | Shared authenticated shell | Local token clear; optionally server revocation | Partial: sign-out exists but confirmation modal/interaction needs parity. |

### H. Administration

| ID | Reference pages (desktop / mobile) | Screen and interactions required | Frontend route | Backend contract | Current assessment |
|---|---|---|---|---|---|
| ADM-01 | D56 / no mobile admin export | Admin overview; total/verified/pending users, total salary paid; recent users and salary payment tables; search, view-all, view-ledger. | `/admin` | `GET /api/v1/admin/overview`, `GET /api/v1/admin/users`; payment intent admin list is separate | Partial: admin overview/users are read-only; salary payment dashboard/table and exact totals are not represented by current API. |
| ADM-02 | D57, D64 | User management list; search, All/Verified/Unverified, pagination, country/join date/KYC, salary account, total paid, payday, salary amount, Paid/Pay salary action and view detail. | New/expanded `/admin/users` route; current `/admin` contains some listing | `GET /api/v1/admin/users` | Partial: list/detail read-only exists; filters and employer payroll management/pay-salary action not supported. Do not imply PaySplit is an employer payroll platform without scope approval. |
| ADM-03 | D58-D62 | Admin user detail with transactions/split/wallets/beneficiary/profile & verification tabs; financial activity; rule list; wallet cards/activity; beneficiary list; account details and KYC checklist. | New `/admin/users/[id]` route needed | `GET /api/v1/admin/users/{userId}` returns summary; detailed tabs require additional admin-scoped APIs | Partial: basic detail endpoint exists; detailed tabs and scoped lists absent. |
| ADM-04 | D63 | Admin settings/profile, account details and password change, sign out. | Current `/settings` is customer settings; admin-specific settings route needed | Profile/password endpoints are user scoped | Missing as a distinct admin settings surface. |
| ADM-05 | Existing app, not clearly pictured in Figma | Payment-intent review/reconciliation and audit actions. | `/admin/payments` | `GET /api/v1/admin/payments`, `GET /api/v1/admin/payments/reconciliation`, `POST /api/v1/admin/payments/{intentId}/reconcile` | Present; keep separate from Figma's employer payroll screens and verify role gating. |

## 3. Route-to-API inventory

Current customer routes and the primary backend contracts:

| Frontend route | Primary backend APIs | Notes |
|---|---|---|
| `/` | None | Public marketing. |
| `/register` | `POST /auth/register` | Registration currently requires email/password. |
| `/login` | `POST /auth/login` | Remember-me semantics need definition. |
| `/verify-email` | `POST /auth/email-verification/request`, `POST /auth/email-verification/confirm` | Current token-link contract, not 6-digit OTP. |
| `/forgot-password`, `/reset-password` | `POST /auth/password-reset/request`, `POST /auth/password-reset/confirm` | Current token-link contract. |
| `/onboarding`, `/onboarding/profile` | `GET/PUT /profile`; `GET/PUT /salary-schedule`; KYC session; wallets; beneficiaries; rules | Must be one resumable, persisted journey. |
| `/kyc` | `POST/GET /kyc/sessions`; Dojah signed webhook | Provider config controls available identity/liveness steps. |
| `/dashboard` | `/profile`, `/wallets`, `/deposits`, `/transfers`, `/rules`, `/salary-schedule`, `/salary-cycles`, `/notifications`, `/virtual-accounts` | Needs aggregation/unified ledger for exact reference. |
| `/salary` | `GET/PUT /salary-schedule`; `GET /salary-cycles`; `POST /salary-cycles/run-now` | No employer payroll connector; schedule is user's expected salary cycle. |
| `/deposits`, `/deposits/[id]`, `/deposits/return` | `/virtual-accounts`; `/payments/flutterwave/checkout`; `/payments/flutterwave/verify`; `/deposits`; signed Flutterwave webhook | Dedicated static account not yet implemented; simulated deposits are not credited. |
| `/wallets`, `/wallets/[id]` | `GET /wallets`; `GET/POST/PUT/DELETE /savings-wallets`; `GET /savings-wallets/{id}/activity`; `POST /wallets/allocations`; `GET /wallets/statement` | Move-back and full wallet aggregate stats missing. |
| `/recipients` | `GET /beneficiaries/banks`; `POST /beneficiaries/resolve`; `GET/POST /beneficiaries` | No beneficiary update/delete/detail API. |
| `/destinations` | Wallet and beneficiary APIs | Composite UI. |
| `/allocations` | `GET/POST/PUT/DELETE /rules`; `POST /allocations/preview`; `POST /wallets/allocations` | Rule conditions/modes and full execution detail missing. |
| `/transactions` | `GET /deposits`; `GET /transfers`; `GET /wallets/statement` | No unified paginated ledger endpoint. |
| `/transfers`, `/transfers/[id]` | `POST/GET /transfers` | Verify detail endpoint; current controller primarily lists transfers. |
| `/notifications` | `GET /notifications`; `POST /notifications/{id}/read` | In-app only. |
| `/settings` | `GET/PUT /profile`; `GET/PUT /notification-preferences`; `POST /auth/change-password` | MFA, device management, delete account, avatar missing. |
| `/analytics` | Deposits, transfers, wallets, rules, salary cycles, CSV statement | Some metrics require dedicated aggregates. |
| `/admin`, `/admin/payments` | Admin overview/users/payments/reconciliation APIs | Current admin coverage is not the same as the Figma employer-payroll admin console. |

### Backend endpoints currently present (controller inspection)

- Auth: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, email verification request/confirm, password reset request/confirm, change password.
- Profile: `GET/PUT /api/v1/profile`.
- KYC: `POST /api/v1/kyc/sessions`, `GET /api/v1/kyc/sessions/current`; signed Dojah webhook.
- Virtual accounts: `GET/POST /api/v1/virtual-accounts`.
- Flutterwave checkout: `POST /api/v1/payments/flutterwave/checkout`, `GET /api/v1/payments/flutterwave/verify`; signed webhook.
- Deposits: `GET /api/v1/deposits`, `GET /api/v1/deposits/{id}`, `POST /api/v1/deposits/simulate`.
- Wallets: `GET /api/v1/wallets`, `POST /api/v1/wallets/allocations`; savings wallet list/create/update/archive and activity.
- Beneficiaries: banks, resolve, list and create only.
- Rules: list/create/update/delete and allocation preview.
- Salary: schedule read/update, cycle history and run-now.
- Transfers: create/list.
- Notifications: list/mark-read; notification preferences read/update.
- Statements: `GET /api/v1/wallets/statement` CSV.
- Admin: overview, users list/detail, payment-intent list/reconciliation.

## 4. Confirmed gaps before implementation

### P0 — Resolve before expanding the guided money flow
1. **Dedicated salary collection account:** current virtual accounts are temporary/amount-specific. Implement provider-backed permanent customer account provisioning, store provider references safely, show account details/copy actions and process verified inbound credits. This is central to the role brief.
2. **End-to-end guided setup:** build a persisted wizard with steps for profile basics, KYC/identity/liveness, salary source/payday, collection account, first wallet, first beneficiary and first rule. Save each step, compute completion from backend state, allow skip where designed, and resume the exact next incomplete step.
3. **Funding-method conflict:** mobile card form and desktop bank/card-linking are inconsistent with the role brief's dedicated incoming account/no external salary debit. Confirmed design conflict; implement neither PAN/CVV storage nor debit flow as a guess.
4. **KYC provider parity:** verify BVN/NIN and international document options plus liveness are enabled in Dojah sandbox; ensure pending/approved/rejected/retry/permission-denied outcomes are represented.

### P1 — Core product screens and financial lifecycle
5. **Unified ledger API:** paginated, searchable, date/category/destination/status filters, direction, stable references and details for incoming salary/deposit, wallet allocation, moved-back funds and beneficiary payouts. Current UI merges deposit and transfer lists, not full ledger.
6. **Wallet money movement:** wallet-to-available/primary balance move-back with limits, idempotency, ledger entries and details; currently no move-back endpoint.
7. **Beneficiary lifecycle:** get detail, update, delete, pause/reactivate, status and transfer history. Current API supports create/list/resolve only.
8. **Rule model expansion:** conditions (every inflow/employer/source), execution mode (as money arrives/monthly target), richer progress/allocated-this-month aggregates, rule detail and robust pause/reactivate/delete confirmation.
9. **Transfer detail and payout state:** explicit detail endpoint and clear queued/pending-review/processing/success/failed/reversed states with safe retry/reconciliation.
10. **Dashboard aggregation:** dedicated account, available/unallocated, wallet and beneficiary totals, next run, real split progress, recent ledger, chart time range and empty state.

### P2 — Account, admin and polish
11. **Email OTP vs magic link:** current verification/reset token-link backend does not reproduce six-digit code screens. Decide whether the product spec mandates numeric OTP; if yes, add short-lived, hashed, rate-limited OTPs, resend throttling, attempt limits and email delivery tests.
12. **MFA and session/device management:** enrol/verify/recovery/disable MFA; list/revoke sessions/devices; logout all; biometric preference only if platform/browser capability is genuinely supported.
13. **Account deletion and avatar/profile photo:** consent, re-authentication, retention/deletion rules, upload storage and moderation/size validation.
14. **Notifications delivery:** email/SMS providers, delivery logs/retries and preference semantics; current toggles only persist preference flags and in-app notification feed.
15. **Admin parity:** user detail tabs, admin scoped financial/beneficiary/rule/KYC data, payroll payment views and admin settings. Keep the role-brief scope separate from the Figma's employer salary-payment functions unless explicitly required.
16. **Export and filters:** selected date range, pagination, full ledger export; PDF export only if explicitly required (not shown as a necessary baseline in the captured screens).
17. **Accessibility and responsive parity:** keyboard/focus, labels, contrast, table overflow, touch targets, mobile bottom nav and safe areas.

## 5. Acceptance gates — no phase can be called complete without all applicable checks

### Functional
- Each visible control has a documented action and working destination.
- Form validation, loading, disabled, success, empty, error, retry, pending and permission states are exercised.
- All data is scoped to the authenticated owner; admin endpoints are role-gated.
- KYC gates and provider state are server-enforced.
- Money operations are idempotent and ledger-backed; failed/pending provider responses never appear as success.
- No sample names, account numbers, dates, balances or activity from either PDF appear as customer data.

### Responsive and visual
- Capture the same screen/state at the reference viewport and a mobile viewport.
- Compare layout, typography, spacing, component sizing, navigation, scroll behaviour, modal/sheet placement and empty states.
- Keep before/after screenshots and list any deliberate deviations caused by security/provider constraints.
- Test desktop, tablet and mobile widths; do not mark mobile complete based only on CSS compilation.

### Engineering
- Frontend lint/typecheck/production build passes.
- Backend Maven verification/integration tests pass.
- Database migrations apply cleanly to a fresh DB and the target Neon environment.
- Flutterwave and Dojah sandbox flows are exercised with signed webhooks and server-side verification.
- Retry, duplicate webhook, duplicate cycle, failed payout, reconciliation and partial allocation cases are tested.
- Deployment status and environment configuration are confirmed; a local build is not a deployment.

## 6. Reference-specific caveats

- Desktop D2-D4 contain two different public-landing concepts; the latest branded dark salary-partition hero (D3-D4) is the product direction used by the current visual PR.
- D12-D17 are distinct KYC steps, not one generic "KYC page": profile basics, identity selection, BVN OTP/verification, liveness camera and approval.
- D18-D22 and mobile M18-M27 show a multi-step salary setup; a checklist link alone is not equivalent.
- Mobile M2 shows a debit-card payment method; desktop D19/D25 show card/bank linking. This conflicts with the no-external-debit dedicated collection-account funding model.
- Desktop D56-D64 are a separate administrator/employer workspace with user/payroll operations. These must not be exposed to normal users and some pictured payroll actions are outside the current consumer PaySplit role brief.
- Figma data is internally inconsistent (sample people, currencies, dates and totals vary across frames). Implement the interaction and hierarchy, not the literal sample values.
