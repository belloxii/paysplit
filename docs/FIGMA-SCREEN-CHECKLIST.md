# PaySplit Figma screen-by-screen implementation checklist

**Visual references:** the two uploaded PaySplit PDF exports (desktop/web and mobile).
**Functional source of truth:** this repository's authenticated API client and the backend. The backend remains authoritative for identity, balances, eligibility, allocation, provider status and ledger history.

## Active implementation work\n\n- Frontend onboarding and collection-account UI: PaySplit PR #15.\n- Backend permanent Flutterwave account provisioning: paysplit-api PR #12.\n- Visual foundation: PaySplit PR #13.\n- Do not treat these as complete until CI, deployment, sandbox and screenshot acceptance pass.\n\n## Acceptance rules\n
- [ ] Compare screenshots against both PDF references at desktop, tablet and mobile sizes. Code implementation alone does not establish pixel-level parity.
- [x] Use authenticated API data for financial and account records; do not ship the PDF's sample people, account numbers, balances, salary, beneficiaries or transactions as real user data.
- [x] Preserve KYC and server-side eligibility gates; browser callbacks do not approve identity.
- [x] Preserve provider verification, signed webhooks, ledger-backed balances, idempotency and reconciliation.
- [x] Label sandbox/test/simulated activity accurately. A simulation is never a completed bank transfer.
- [x] Do not invent profile, employer, salary, payday or collection-account data when the API does not expose it.
- [ ] Complete keyboard, visible-focus, contrast, screen-reader, overflow and touch-target QA on actual rendered screens.

## Screen inventory

| ID | Screen / flow | Figma reference | Current implementation on this branch | Status |
|---|---|---|---|---|
| PUB-01 | Public landing | Brand, salary-partition proposition, CTA, product explanation and responsive hero | / has a branded landing page and illustrative preview explicitly labelled as illustrative | Implemented; screenshot QA pending |
| AUTH-01 | Sign in | Split-panel form, email, password, remember/forgot actions | /login now uses split Figma-style layout, API login, show/hide password and clear error state | Partial; remember-me and password recovery require backend support |
| AUTH-02 | Create account | First/last name, email/phone and password | /register uses split layout and first/last fields mapped to existing fullName API | Partial; email/phone verification is not available in current backend |
| AUTH-03 | Verify email | OTP entry, resend, success/error/expiry | `/verify-email` requests a single-use email link and confirms its hashed, expiring backend token | Implemented; SMTP configuration and delivery QA required |
| AUTH-04 | Forgot/reset password | Request reset and set new password | `/forgot-password` and `/reset-password` use single-use hashed, expiring backend tokens; reset revokes existing bearer sessions | Implemented; SMTP configuration and delivery QA required |
| ONB-01 | Welcome / setup stages | Three-stage account, identity and setup progression | /onboarding derives four stages and five salary-setup tasks from saved profile, KYC, schedule, static collection account, wallet, beneficiary and rule records | Implemented; screenshot QA pending |
| KYC-01 | Profile basics | Country/region, phone, currency and progress rail | /onboarding/profile reads and saves profile basics through GET/PUT /profile; the step can be skipped | Partial; backend profile contract required |
| KYC-02 | Identity selection | Nigerian BVN/NIN or international passport/driver's licence | Dojah widget owns identity collection | Provider-config dependent; verify in sandbox |
| KYC-03 | Biometric liveness | Camera/liveness instructions, progress and outcome | Dojah widget owns liveness | Provider-config dependent; verify in sandbox |
| KYC-04 | Verification result | Approved, pending review, failed and retry states | /kyc reads the current session without creating one; the user explicitly starts Dojah, may skip, and only the signed webhook changes approval | Implemented; screenshot and sandbox QA pending |
| ONB-02 | Setup checklist | Setup progress and next steps | /onboarding includes salary, permanent collection account, wallet, beneficiary and split-rule tasks; progress reflects saved backend records | Implemented; screenshot QA pending |
| ONB-03 | Salary source | Employer, monthly salary and payday | /salary stores pay frequency, next payday, optional expected amount and notes | Partial; employer/profile fields are not exposed by API |
| ONB-04 | Collection account | Dedicated/system-generated account details | /collection-account provisions one reusable static NGN account through POST /virtual-accounts/permanent after approved KYC and explicit BVN/NIN consent; dynamic accounts remain temporary | Partial; persistent dedicated salary account not implemented |
| ONB-05 | First wallet | Name, category and optional target | /wallets supports create/edit/archive; onboarding links to it | Implemented; screenshot QA pending |
| ONB-06 | First beneficiary | Bank selection, account resolution and confirmation | /recipients resolves bank accounts, displays masked saved details and checks approved KYC before enabling creation | Implemented; screenshot QA pending |
| ONB-07 | First split rule | Destination, priority, fixed/percentage and confirmation | /allocations supports destination selection, priority, fixed/percentage, create/delete and manual savings allocation | Partial; rule update/pause API is not available |
| DASH-01 | Dashboard | Greeting, salary/account summary, balance cards, next split, chart, partition, recent activity and wallets | /dashboard shows API-backed wallet balance, verified income, allocations, schedule, six-month cash flow, rule list, wallet distribution and recent activity | Implemented with API-available fields; screenshot QA pending |
| DASH-03 | Analytics | Inflow, distributed funds, monthly trends, salary-cycle history and export | `/analytics` derives verified inflow, successful payouts, balances, rules and salary cycles from authenticated APIs; CSV export uses the selected date range | Implemented with API-available fields; screenshot QA pending |
| DASH-02 | Setup prompt | Progress and links for incomplete setup | /onboarding provides staged progress and checklist links | Implemented; screenshot QA pending |
| TX-01 | Transactions | Incoming/outgoing history, search/filter/status/date | /transactions has incoming/outgoing tabs, search and CSV statement action | Partial; date filter and pagination API not exposed |
| TX-02 | Transaction detail | Amount, destination, status, provider/ledger reference and timestamp | Deposit detail route exists; /transfers/[id] shows payout destination, masked account, source wallet, status and references | Implemented; screenshot QA pending |
| TX-03 | Statement export | Date-bounded statement | Existing 30-day wallet CSV statement is retained | Partial; custom date range and PDF export are not exposed |
| DST-01 | Destinations | Wallets and Beneficiaries tabs | /destinations provides API-backed tabs and search; original management routes remain | Implemented; screenshot QA pending |
| WAL-01 | Wallet list/cards | Category, balance, target progress and status | /wallets supports list, progress, create/edit/archive and detail links | Implemented; screenshot QA pending |
| WAL-02 | Wallet details | Goal details, progress, linked rule and activity | /wallets/[id] shows wallet data, target, linked rules and the latest 100 ledger-sourced wallet activity entries | Partial; manual wallet activity feed is not exposed |
| WAL-03 | Create/edit wallet | Name, category, target and description | /wallets is API-backed | Implemented; screenshot QA pending |
| BEN-01 | Beneficiary list | Bank, masked account, name, search and empty state | /recipients lists and filters verified beneficiaries | Implemented; screenshot QA pending |
| BEN-02 | Add beneficiary | Bank directory, resolution and confirmation | /recipients has bank lookup, account resolution, save confirmation and KYC approval gate | Implemented; screenshot QA pending |
| RULE-01 | Split rules overview | Salary baseline, progress, remainder, destination breakdown and ordered rules | /allocations has all/active/paused views, rule priorities and destination mix | Partial; salary baseline and allocation progress are not exposed by API |
| RULE-02 | Create/edit rule | Name, priority, fixed/percentage, destination and enabled state | Create, edit, pause/reactivate and delete are wired to the existing authenticated API | Implemented; sandbox regression pending |
| RULE-03 | Rule execution | Manual preview/result and automatic deposit allocation | Manual savings allocation and deposit-driven allocation APIs remain connected | Implemented for supported flows; sandbox regression pending |
| PROF-01 | Profile | Personal/contact details | /settings and /onboarding/profile read and update name, phone, country, currency and employer through the authenticated profile API | Implemented; backend PR #9 merged |
| PROF-02 | Account details | Assigned collection account and salary source | /collection-account shows the provider-issued static account details; frontend flow is awaiting backend static-account PR #12 and sandbox verification | In progress |
| SET-01 | Preferences | Notification and account settings | /settings persists in-app, email and SMS preference flags through the authenticated preferences API; delivery availability is clearly disclosed | Implemented for preference storage; email/SMS delivery not connected |
| SET-02 | Security | Password, MFA, devices and biometrics | /settings supports current-password-verified password change; backend revokes all prior bearer sessions. MFA and per-device session listing remain unavailable | Partial; password change implemented, MFA/device management blocked |
| NOT-01 | Notifications | All/Unread/Read, read state and empty states | /notifications provides filters and API-backed mark-read action | Implemented; screenshot QA pending |
| ADMIN-01 | Admin | Restricted operations, audit and reconciliation | /admin and /admin/payments remain separate from customer navigation | Existing functionality retained; role/sandbox QA pending |

## Responsive acceptance

- [x] Desktop authenticated navigation uses the Figma-style horizontal primary navigation.
- [x] Mobile authenticated navigation uses four bottom destinations.
- [ ] Compare desktop screenshots against the desktop PDF.
- [ ] Compare mobile screenshots against the mobile PDF.
- [ ] Verify tablet card/table reflow and horizontal table containment.
- [ ] Verify sticky navigation, keyboard focus, touch targets and safe-area spacing on actual devices.

## Remaining backend dependencies

1. Email verification and password recovery workflows are implemented; outbound SMTP host/credentials and delivery verification must be configured.
2. Profile basics and employer/payroll profile data.
3. Static salary collection account provisioning is implemented on backend PR #12; it requires review/merge, migration verification, Flutterwave merchant capability and multi-transfer sandbox webhook testing.
4. ~~Rule update/pause endpoints~~ (already existed in backend; frontend now uses PUT for edit/pause).
5. Email/SMS notification delivery, MFA and individual device/session management remain external/unfinished. Password change and password-reset global session revocation are implemented.
6. Richer statement formats (PDF). CSV already supports caller-selected date ranges up to 366 days. Wallet activity is now sourced from the ledger.

**A screen is not complete from appearance alone.** The API states and relevant security/financial workflow must also pass acceptance. Visual parity remains subject to screenshot comparison against the two uploaded PDFs.
