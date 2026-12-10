# PaySplit Figma screen-by-screen parity checklist

**Visual source:** the supplied PaySplit Figma PDF exports and the accompanying PaySplit Design Walkthrough.
**Functional source of truth:** this repository's authenticated API client and the backend. The backend remains authoritative for identity, balances, eligibility, allocation, provider status and ledger history.

## Acceptance rules
- [ ] Reproduce the supplied screen hierarchy, visual language, spacing, typography, cards, tables and responsive navigation at desktop and mobile breakpoints.
- [ ] Use authenticated API data only. Never ship Figma sample people (Paul/Olivia), sample account numbers, balances, salary, beneficiaries or transactions as user data.
- [ ] Every API-backed screen has loading, empty, error and success states.
- [ ] Preserve KYC and server-side eligibility gates; never infer approval from a browser callback.
- [ ] Preserve provider verification, signed webhooks, ledger-backed balances, idempotency and reconciliation.
- [ ] Label sandbox/test/simulated activity accurately. A simulation is never a completed bank transfer.
- [ ] Do not invent profile, employer, salary, payday or collection-account data when the API does not expose it.
- [ ] Verify keyboard access, visible focus, labels, contrast, responsive overflow and touch targets.

## Screen inventory

| ID | Screen / flow | Figma requirements | Existing implementation | Status |
|---|---|---|---|---|
| PUB-01 | Public landing | PaySplit brand, salary-partition proposition, CTA, product explanation, responsive hero | `/` | [ ] Visual QA |
| AUTH-01 | Sign in | Email, password, remember option, forgot password, create-account link | `/login` JWT-backed | [ ] Parity / recovery |
| AUTH-02 | Create account | First/last name, email or phone, account creation | `/register` | [ ] Parity |
| AUTH-03 | Verify email | OTP entry, resend, success/error/expiry | No complete flow confirmed | [ ] Missing |
| AUTH-04 | Forgot/reset password | Request reset and set new password | No complete flow confirmed | [ ] Missing |
| ONB-01 | Welcome | Explain identity and financial setup stages | No dedicated screen confirmed | [ ] Missing |
| KYC-01 | Profile basics | Country/region, phone, currency, progress rail | `/kyc` Dojah session | [ ] Provider flow exists; Figma wrapper missing |
| KYC-02 | Identity selection | Nigerian BVN/NIN or international passport/driver's licence | Dojah-hosted flow | [ ] Verify provider configuration |
| KYC-03 | Biometric liveness | Camera/liveness instructions, progress and outcome | Dojah-hosted flow | [ ] Verify sandbox capability |
| KYC-04 | Verification result | Approved, pending review, failed and retry states | `/kyc` server-polled status | [ ] Add Figma presentation |
| ONB-02 | Setup checklist | Identity and financial setup progress with next steps | No complete checklist | [ ] Missing |
| ONB-03 | Salary source | Employer, monthly salary and payday | `/salary` | [ ] API/data contract and visual review |
| ONB-04 | Collection account | Dedicated/system-generated account details | Deposit/collection flows | [ ] Verify persistent account capability; never call temporary account permanent |
| ONB-05 | First wallet | Initial wallet and optional target | `/wallets` | [ ] Integrate into checklist |
| ONB-06 | First beneficiary | Bank selection, account resolution and confirmation | `/recipients` | [ ] Preserve approved-KYC gate |
| ONB-07 | First split rule | Destination, priority, fixed/percentage and confirmation | `/allocations` | [ ] Visual parity |
| DASH-01 | Dashboard | Greeting, salary/account summary when available, balance cards, next split when available, chart, partition, recent activity and wallets | `/dashboard` | [ ] Major parity; API-supported values only |
| DASH-02 | Setup prompt | Progress and links for incomplete setup | No complete checklist | [ ] Missing |
| TX-01 | Transactions | Incoming deposits and outgoing transfers, search/filter/status/date | `/transactions` | [ ] Unified history and Figma layout |
| TX-02 | Transaction detail | Provider/ledger reference, amount, destination, status, timestamps | Deposit detail exists; payout detail to verify | [ ] Verify both directions |
| TX-03 | Statement export | Date-bounded statement and clear CSV scope | 30-day CSV | [ ] Align controls/copy |
| DST-01 | Destinations | One page with Wallets and Beneficiaries tabs | Separate `/wallets`, `/recipients` | [ ] Unified presentation; retain deep links |
| WAL-01 | Wallet list/cards | Category, balance, target progress and status | `/wallets` | [ ] Visual parity |
| WAL-02 | Wallet details | Goal details, progress, activity and management | No dedicated detail route confirmed | [ ] Missing / API review |
| WAL-03 | Create/edit wallet | Name, category, target, description | `/wallets` | [ ] Visual parity |
| BEN-01 | Beneficiary list | Bank, masked account, name, search and empty state | `/recipients` | [ ] Visual parity |
| BEN-02 | Add beneficiary | Bank directory, resolution and confirmation | `/recipients` | [ ] Preserve KYC gate |
| RULE-01 | Split rules overview | Salary baseline if available, allocation progress, remainder, destination breakdown and ordered rules | `/allocations` | [ ] Major parity |
| RULE-02 | Create/edit rule | Name, priority, fixed/percentage, destination, enabled state | Create/delete; edit endpoint not confirmed | [ ] Do not fake unsupported edit |
| RULE-03 | Rule execution | Manual preview/result and automatic deposit allocation | `/allocations` | [ ] Preserve idempotency and server-calculated amounts |
| PROF-01 | Profile | Verified personal/contact details | `/settings` reports API pending | [ ] Blocked on profile API |
| PROF-02 | Account details | Assigned collection account and salary source | No persistent account display confirmed | [ ] Blocked on API/provider capability |
| SET-01 | Preferences | Notification and account settings | `/settings` partial | [ ] Render supported controls only |
| SET-02 | Security | Sign-in/security and session controls | `/settings` partial | [ ] Do not imply unsupported MFA/session controls |
| NOT-01 | Notifications | In-app list, read/unread and empty states | `/notifications` | [ ] Verify actions and parity |
| ADMIN-01 | Admin | Restricted operations, audit and reconciliation | `/admin`, `/admin/payments` | [ ] Keep outside customer nav; server role enforcement |

## Responsive acceptance
- [ ] Desktop: use the Figma horizontal primary navigation and spacious page composition where specified.
- [ ] Tablet: cards and tables reflow without clipping; tables scroll within their own region.
- [ ] Mobile: use the Figma four-item bottom navigation (Home, Transactions, Destinations/Wallet, Split Rules); do not merely compress desktop navigation.
- [ ] Forms, modals, OTP inputs, charts and tables remain usable at narrow widths.
- [ ] Sticky navigation does not obscure content or keyboard focus.

## Implementation sequence
1. Shared visual tokens, application shell, desktop/mobile navigation and accessible primitives.
2. Dashboard using API-backed balances, partition and activity; mark unavailable salary/account metrics as setup-needed rather than fabricating them.
3. Destinations with Wallets/Beneficiaries tabs while retaining existing routes and APIs.
4. Split Rules progress and destination composition using available rules/wallet data.
5. Transactions and detail visual parity.
6. Onboarding checklist and KYC presentation around the existing Dojah server-session flow.
7. Profile/settings only to the extent supported by backend endpoints; document backend blockers separately.
8. Responsive screenshot QA, typecheck, lint, production build and sandbox workflow regression.

**A screen is not complete from appearance alone.** Its API states and relevant security/financial workflow must also pass the acceptance rules above.
