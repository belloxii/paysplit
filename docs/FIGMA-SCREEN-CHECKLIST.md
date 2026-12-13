# PaySplit Figma screen-by-screen implementation checklist

**Visual references:** the two uploaded PaySplit PDF exports (desktop/web and mobile).
**Functional source of truth:** this repository's authenticated API client and the backend. The backend remains authoritative for identity, balances, eligibility, allocation, provider status and ledger history.

## Audit update — 12 December 2026

This checklist has been reconciled against the current `main` branches, the PaySplit PRD v1.2, the desktop/admin Figma export and the mobile Figma export.

### Changes completed in this audit

- Admin routes now verify the `ADMIN` role before rendering any admin workspace, including administrator settings; API authorization remains authoritative.
- Admin overview panels follow the two-column desktop composition and stack on narrow screens.
- Flutterwave customer checkout now returns to `/deposits/return`; administrator salary test pay-ins return to `/admin/salary-payins/return`.
- Split priorities are restricted to 1–10 (1 is highest). A user cannot create a second split rule for the same wallet or beneficiary; create/update operations serialize per user.
- Beneficiary management now supports category and narration, a detail page, edit, safe archival, linked-rule visibility and paginated transfer history. Historical transfers remain intact. Beneficiaries can be configured before KYC; actual payouts remain KYC-gated.
- Split rules can be saved as drafts before KYC. Activation, manual split execution and automatic deposit allocation are blocked until the latest KYC session is approved. A verified deposit received before approval remains in Available and is not automatically split.
- Split-rule search and creation dates have been added to the rules overview.

### Explicitly deferred / provider-dependent

- Wallet-to-salary-account movement is not exposed. The Figma includes a “Move” action, but the PRD conditions this on provider support; implement only after a supported, verifiable Flutterwave flow and safe ledger/reconciliation design are confirmed.
- Native mobile app implementation is outside the Full Stack Engineer role brief. The mobile PDF is used as a responsive-web reference; screenshot parity still needs device testing.
- Pixel-level screenshot comparison, accessibility/device QA, SMTP delivery and live Dojah/Flutterwave sandbox acceptance cannot be established by source changes alone.

## Active implementation work

- Frontend onboarding and collection-account UI: merged through PaySplit PR #15.
- Backend permanent Flutterwave account provisioning: merged through paysplit-api PR #12.
- Figma visual foundation: included in the merged frontend implementation; superseded PR #13 was closed.
- Provider, visual and release acceptance still require sandbox, deployment and screenshot checks.

## Acceptance rules

- [ ] Compare screenshots against both PDF references at desktop, tablet and mobile sizes. Code implementation alone does not establish pixel-level parity.
- [x] Use authenticated API data for financial and account records; do not ship the PDF's sample people, account numbers, balances, salary, beneficiaries or transactions as real user data.
- [x] Preserve KYC and server-side eligibility gates; browser callbacks do not approve identity.
- [x] Preserve provider verification, signed webhooks, ledger-backed balances, idempotency and reconciliation.
- [x] Label sandbox/test/simulated activity accurately. A simulation is never a completed bank transfer.
- [x] Restrict administrative actions to ADMIN accounts and audit KYC decisions, user inspection, payment reconciliation and salary test pay-ins.
- [x] Mask beneficiary and salary-account numbers in administrator views; do not retain or expose raw Dojah identity payloads.
- [x] Do not invent profile, employer, salary, payday or collection-account data when the API does not expose it.
- [ ] Complete keyboard, visible-focus, contrast, screen-reader, overflow and touch-target QA on actual rendered screens.

## Screen inventory

| ID | Screen / flow | Figma reference | Current implementation on this branch | Status |
|---|---|---|---|---|
| PUB-01 | Public landing | Brand, salary-partition proposition, CTA, product explanation and responsive hero | / has a branded landing page and illustrative preview explicitly labelled as illustrative | Implemented; screenshot QA pending |
| AUTH-01 | Sign in | Split-panel form, email, password, remember/forgot actions | /login uses API login, show/hide password, remember-me storage choice and clear error state; remembered JWTs use the configurable longer expiry and local storage, while ordinary sessions use session storage | Implemented; password recovery still requires configured SMTP delivery. |
| AUTH-02 | Create account | First/last name, email/phone and password | /register uses split layout and first/last fields mapped to existing fullName API | Partial; email verification is implemented through a single-use email link and requires configured SMTP delivery. Phone verification is not implemented. |
| AUTH-03 | Verify email | OTP entry, resend, success/error/expiry | `/verify-email` requests a single-use email link and confirms its hashed, expiring backend token | Implemented; SMTP configuration and delivery QA required |
| AUTH-04 | Forgot/reset password | Request reset and set new password | `/forgot-password` and `/reset-password` use single-use hashed, expiring backend tokens; reset revokes existing bearer sessions | Implemented; SMTP configuration and delivery QA required |
| ONB-01 | Welcome / setup stages | Three-stage account, identity and setup progression | /onboarding derives four stages and five salary-setup tasks from saved profile, KYC, schedule, static collection account, wallet, beneficiary and rule records | Implemented; screenshot QA pending |
| KYC-01 | Profile basics | Country/region, phone, currency and progress rail | /onboarding/profile reads and saves profile basics through GET/PUT /profile; the step can be skipped | Implemented through authenticated GET/PUT /profile; screenshot and deployed API QA pending. |
| KYC-02 | Identity selection | Nigerian BVN/NIN or international passport/driver's licence | Dojah widget owns identity collection | Provider-config dependent; verify in sandbox |
| KYC-03 | Biometric liveness | Camera/liveness instructions, progress and outcome | Dojah widget owns liveness | Provider-config dependent; verify in sandbox |
| KYC-04 | Verification result | Approved, pending review, failed and retry states | /kyc reads the current session without creating one; the user explicitly starts Dojah, may skip, and only the signed webhook changes approval | Implemented; screenshot and sandbox QA pending |
| ONB-02 | Setup checklist | Setup progress and next steps | /onboarding includes salary, permanent collection account, wallet, beneficiary and split-rule tasks; progress reflects saved backend records | Implemented; screenshot QA pending |
| ONB-03 | Salary source | Employer, monthly salary and payday | /salary stores pay frequency, next payday, optional expected amount and notes; /settings and /onboarding/profile expose employer through the profile API | Implemented; screenshot and deployed API QA pending |
| ONB-04 | Collection account | Dedicated/system-generated account details | /collection-account provisions one reusable static NGN account through POST /virtual-accounts/permanent after approved KYC and explicit BVN/NIN consent; dynamic accounts remain temporary | Implemented in frontend and backend; provider sandbox capability, Flyway V20 and repeated incoming-transfer tests remain pending. |
| ONB-05 | First wallet | Name, category and optional target | /wallets supports create/edit/archive; onboarding links to it | Implemented; screenshot QA pending |
| ONB-06 | First beneficiary | Bank selection, account resolution and confirmation | /recipients resolves bank accounts, captures category/narration and saves a beneficiary before KYC; payouts remain blocked until approval | Implemented; screenshot QA pending |
| ONB-07 | First split rule | Destination, priority, fixed/percentage and confirmation | /allocations supports destination selection, priority, fixed/percentage, create/delete and manual savings allocation | Implemented; backend supports PUT updates and the enabled flag for pause/reactivation. Sandbox regression remains pending. |
| DASH-01 | Dashboard | Greeting, salary/account summary, balance cards, next split, chart, partition, recent activity and wallets | /dashboard shows API-backed wallet balance, verified income, allocations, schedule, six-month cash flow, rule list, wallet distribution and recent activity | Implemented with API-available fields; screenshot QA pending |
| DASH-03 | Analytics | Inflow, distributed funds, monthly trends, salary-cycle history and export | `/analytics` derives verified inflow, successful payouts, balances, rules and salary cycles from authenticated APIs; CSV export uses the selected date range | Implemented with API-available fields; screenshot QA pending |
| DASH-02 | Setup prompt | Progress and links for incomplete setup | /onboarding provides staged progress and checklist links | Implemented; screenshot QA pending |
| TX-01 | Transactions | Incoming/outgoing history, search/filter/status/date | /transactions uses authenticated API pagination and date-range filters for deposits and payouts, plus current-page text search and status filtering | Implemented with current-page search/status filtering; server-side search remains a possible enhancement |
| TX-02 | Transaction detail | Amount, destination, status, provider/ledger reference and timestamp | Deposit detail route exists; /transfers/[id] shows payout destination, masked account, source wallet, status and references | Implemented; screenshot QA pending |
| TX-03 | Statement export | Date-bounded statement | Wallet CSV and PDF statements support caller-selected date ranges up to 366 days through authenticated backend endpoints. | Implemented; deployed endpoint verification pending |
| DST-01 | Destinations | Wallets and Beneficiaries tabs | /destinations provides API-backed tabs and search; original management routes remain | Implemented; screenshot QA pending |
| WAL-01 | Wallet list/cards | Category, balance, target progress and status | /wallets supports list, progress, create/edit/archive and detail links | Implemented; screenshot QA pending |
| WAL-02 | Wallet details | Goal details, progress, linked rule and activity | /wallets/[id] shows wallet data, target, linked rules and the latest 100 ledger-sourced wallet activity entries | Implemented for available ledger data; wallet-to-salary movement remains deferred pending confirmed provider support. |
| WAL-03 | Create/edit wallet | Name, category, target and description | /wallets is API-backed | Implemented; screenshot QA pending |
| BEN-01 | Beneficiary list | Bank, masked account, name, search and empty state | /recipients lists, filters and links to beneficiary detail pages | Implemented; screenshot QA pending |
| BEN-02 | Add beneficiary | Bank directory, resolution and confirmation | /recipients resolves accounts, captures category/narration, saves and can continue directly to split-rule setup; KYC is not required for configuration | Implemented; screenshot QA pending |
| BEN-03 | Beneficiary detail and management | Category, narration, linked rule, transfer history, edit and remove | `/recipients/[id]` shows masked bank details, supports category/narration updates, reconfiguration links, paginated transfer history and safe archival that retains history and blocks pending payouts | Implemented; screenshot and sandbox regression pending |
| RULE-01 | Split rules overview | Salary baseline, progress, remainder, destination breakdown, search and ordered rules | /allocations shows saved expected salary, next payday, active rules, destination mix, API-calculated preview, All/Active/Paused filters, search, priority, creation date and month-to-date allocated totals | Implemented with API-available fields; screenshot QA pending |
| RULE-02 | Create/edit rule | Name, priority 1–10, fixed/percentage, destination and enabled state | Create, edit, pause/reactivate and delete are wired to the API; one rule per wallet/beneficiary is enforced; pre-KYC rules are saved as drafts and cannot be activated | Implemented; sandbox regression pending |
| RULE-03 | Rule execution | Manual preview/result and automatic deposit allocation | Automatic and manual split execution require approved KYC; pre-approval verified deposits remain in Available without executing rules; beneficiary payouts are ring-fenced and dispatched through the shared idempotent payout service | Implemented in code; sandbox payout regression verification pending |
| PROF-01 | Profile | Personal/contact details | /settings and /onboarding/profile read and update name, phone, country, currency and employer through the authenticated profile API | Implemented; backend PR #9 merged |
| PROF-02 | Account details | Assigned collection account and salary source | /collection-account shows the provider-issued static account details and salary profile information | Implemented in frontend and backend; sandbox and migration verification pending |
| SET-01 | Preferences | Notification and account settings | /settings persists in-app, email and SMS preference flags through the authenticated preferences API; delivery availability is clearly disclosed | In-app preferences are persisted; SMTP email delivery is implemented but needs relay credentials and delivery QA. SMS delivery is not connected. |
| SET-02 | Security | Password, MFA, devices and biometrics | /settings supports current-password-verified password change; backend revokes all prior bearer sessions. MFA and per-device session listing remain unavailable | Partial; password change implemented, MFA/device management blocked |
| NOT-01 | Notifications | All/Unread/Read, read state and empty states | /notifications provides filters and API-backed mark-read action | Implemented; screenshot QA pending |
| SEC-01 | Abuse protection | Authentication and sensitive-operation rate limits | Backend applies per-IP fixed-window limits: 10/min auth, 30/min transfers/payments/KYC, 60/min admin; provider webhooks and health probes are exempt | Implemented in-process; shared-store/distributed production limiter pending |
| PRIV-01 | Personal data export | Export profile and financial records securely | Authenticated GET /api/v1/profile/export returns profile, KYC status, salary schedule/account, notification preferences, wallets, beneficiaries, split rules, deposits and transfers; export is audited and excludes credentials/raw provider payloads | Implemented; verify encrypted-field key configuration and download in deployed environment |
| API-01 | API documentation | OpenAPI contract and interactive API reference | Springdoc exposes /api-docs and /swagger-ui.html; protected operations require JWT and provider webhooks retain signature verification | Implemented; verify deployed access and endpoint coverage |
| OBS-01 | Health and readiness | Application health/readiness checks | Spring Boot Actuator health, liveness and readiness probes are enabled | Implemented; external error tracking and structured log aggregation remain deployment work |
| ADMIN-01 | Admin overview and user management | Overview, users, eligibility, salary account and user-detail tabs | /admin shows total users, verified users, pending verification, total confirmed salary paid, recent salary payments and recent users; /admin/users provides searchable, verification-filtered employee records with country, salary account, total paid, expected pay date/amount and Pay Salary action; user details include searchable financial activity, split rules, savings-wallet goals/activity, beneficiary category/next split, masked salary account and safe KYC review metadata; AdminShell checks ADMIN before rendering and APIs enforce the role | Implemented; screenshot QA pending |
| ADMIN-02 | Manual KYC review | Pending verification queue, decision reason, approve/reject and notification | /admin/kyc lists NEEDS_REVIEW sessions with safe provider, AML, identity and liveness outcomes; only ADMIN can approve/reject with a mandatory reason; reviewer, time and reason are persisted and audited; user receives in-app and transactional email notifications; raw BVN/NIN/selfie payloads are not exposed | Implemented; Dojah sandbox decision and notification QA pending |
| ADMIN-03 | Salary pay-in and run history | Eligible-user pay-in, provider checkout, split breakdown and run history | Eligible users require APPROVED KYC and an active static salary account; /admin initiates a Flutterwave test checkout only with a test secret key; verified pay-ins use the existing split/ledger path, are labelled FLUTTERWAVE_ADMIN_TEST, excluded from live salary totals and shown in /admin/salary-payins with allocation and skipped-rule reasons | Implemented in code; sandbox round-trip QA pending |
| ADMIN-04 | Payment operations | Platform ledger search, status/date filters and reconciliation | /admin/payments searches by user name, email or provider reference, filters by status/date and reconciles provider transactions server-side | Implemented in code; sandbox reconciliation QA pending |
| ADMIN-05 | Administrator settings | Profile and password management | /admin/settings updates first/last name and phone through the audited profile endpoint and supports password changes with session revocation | Implemented; screenshot QA pending |

## Responsive acceptance

- [x] Desktop authenticated navigation uses the Figma-style horizontal primary navigation.
- [x] Mobile authenticated navigation uses four bottom destinations.
- [ ] Compare desktop screenshots against the desktop PDF.
- [ ] Compare mobile screenshots against the mobile PDF.
- [ ] Verify tablet card/table reflow and horizontal table containment.
- [ ] Verify sticky navigation, keyboard focus, touch targets and safe-area spacing on actual devices.

## Remaining backend dependencies

1. SMTP email processor is merged; configure relay credentials in the backend host and test verification, password reset and opted-in notifications.
2. Confirm the deployed database has applied all Flyway migrations, especially V19–V28 (V22 account ID sequence, V23 admin KYC review, V24 admin salary pay-in tracking, V25 safe Dojah review summary, V26 beneficiary categories, V27 safe KYC ID type, V28 beneficiary narration and archival).
3. Verify Dojah identity/liveness and Flutterwave static-account creation plus repeated incoming transfers in sandbox.
4. Run end-to-end automatic and manual salary allocation (including beneficiary payouts), payout failure, retry, duplicate-webhook and reconciliation tests.
5. Complete screenshot comparison against both supplied PDFs at desktop, tablet and mobile sizes.
6. Complete keyboard, focus, contrast, screen-reader, overflow and touch-target QA.
7. MFA, per-device session management and SMS delivery are not currently implemented; treat as secondary unless required by the final assessment rubric. CSV and PDF statements are implemented, subject to deployed endpoint verification.
8. CSV statements support caller-selected date ranges up to 366 days; wallet activity is sourced from the ledger.
9. The application rate limiter is process-local; use a shared store and trusted proxy configuration before horizontal production scaling.

**A screen is not complete from appearance alone.** The API states and relevant security/financial workflow must also pass acceptance. Visual parity remains subject to screenshot comparison against the two uploaded PDFs.

## Remaining external and acceptance checks

These items are intentionally not marked as completed by source-code changes alone:

1. Configure SMTP credentials and verify welcome, password-reset, KYC-result, payment-receipt and monthly-summary email delivery.
2. Phone verification is not connected to an SMS provider. SMS alerts are optional in the shared scope; MFA and device management are bonus work.
3. Run the full Dojah sandbox cycle, including an AML-negative case, an administrator decision, the resulting user notification and a rejected-user retry.
4. Run Flutterwave test-mode pay-ins end to end: hosted checkout, webhook delivery, return-page verification, allocation, ledger posting, skipped-rule reasons and reconciliation. Use only a `FLWSECK_TEST-` secret for administrator salary test pay-ins.
5. Deploy the latest backend migrations (including V22–V27) and verify the deployed API/frontend environment variables, webhook URLs and CORS origins.
6. Complete screenshot-by-screenshot visual comparison at desktop, tablet and mobile breakpoints, plus a WCAG 2.2 AA accessibility pass. The connected browser could not read the local preview/Figma tabs during this review, so pixel-level visual parity is not certified here.
7. Before horizontal production scaling, replace the process-local rate-limit buckets with a shared store and configure trusted proxy handling. Configure external error tracking and structured log aggregation.

## Phase 5 automation update

The responsive and accessibility smoke suite is now maintained in [PHASE-5.md](PHASE-5.md). It exercises the public landing, login, registration and password-recovery routes in Chromium at six viewport widths and checks page overflow, form labels, the main landmark and keyboard focus. The automated suite is a regression baseline; the screenshot comparison and authenticated-screen/device checks above remain open until performed against the running application.
