# PaySplit product outline

> **Authority:** This is a concise product overview, not a replacement for the Talent Nation requirements. The detailed [PRD v1.2](PRD.md) is the functional source of truth, and the [Assessment Project Scope](PROJECT_SCOPE.md) plus [Full Stack Role Brief](TALENT-NATION-ROLE-BRIEF.md) define the assessment mandate. If this outline conflicts with those documents, follow the authoritative requirements.

## Product

PaySplit is a Nigerian-first salary allocation product. It gives each eligible user a dedicated salary collection account and lets them configure rules that distribute confirmed salary into purpose-based Wallets and external Beneficiaries. Users can inspect what was received, allocated, transferred, remains in the salary account, and the status of every movement.

The product is not merely a simulated deposit-and-preview demo. The assessment implementation includes real provider sandbox integrations for identity verification and payment collections/payouts. Assessment transactions must remain in provider test mode; no real-money movement is permitted for the assessment.

## Main user journey

1. Register with an email address and password, then verify the email address.
2. Complete profile setup and the applicable regional identity and liveness checks.
3. Once eligible, provision a dedicated NGN salary collection account.
4. Create Wallets and Beneficiaries.
5. Configure one fixed-amount or percentage split rule per destination, including its priority.
6. Review the expected salary date and configured rules.
7. Receive salary into the dedicated collection account.
8. After the salary payment is confirmed and funds are available, execute active rules in priority order.
9. Review Wallet allocations, Beneficiary payout statuses, remaining salary and the financial history.
10. Manage profile, security and notification preferences.

An expected payday is informational/reminder data only. It must never trigger a split or payout without a confirmed, available salary payment.

## Core capabilities

- Email/password registration, email verification, sign-in, password reset and authenticated sessions.
- Nigerian NIN or BVN identity verification and liveness through Dojah; KYC decisions are server-authoritative and restricted financial actions remain gated.
- Dedicated salary collection accounts and Flutterwave payment collection/verification.
- Wallet and Beneficiary management.
- Fixed-amount and percentage allocation rules, activation state, priority and pre-execution review.
- Automatic salary-cycle execution and a separately recorded manual Run Now flow.
- Available, savings and pending-payout balance handling backed by an auditable double-entry ledger.
- Beneficiary bank-account resolution, protected account-number storage and Flutterwave payout lifecycle.
- In-app notifications, supported transactional email and notification preferences.
- Customer dashboard, transaction history, receipts/statements and a role-restricted admin workspace.

## Allocation and financial rules

- Priority 1 is highest; rules execute in ascending priority order.
- Equal-priority rules execute FIFO by creation time.
- Percentage rules calculate from the original confirmed salary payment.
- Each rule is checked against funds remaining after earlier successful allocations.
- Fixed-amount rules are not partially fulfilled when funds are insufficient; the rule is skipped with a reason and the engine continues.
- The total allocated amount must never exceed confirmed available funds.
- Remaining salary stays in the dedicated salary collection account; it is not automatically moved into a Wallet or Beneficiary.
- Amounts use integer minor units (kobo), never floating-point arithmetic.
- Payment and payout retries must be idempotent; ambiguous provider outcomes require reconciliation before retry or refund.
- Ledger and history records remain traceable and are not silently overwritten when a destination or rule changes.

## Security and operational boundaries

- Dojah's signed server-to-server result, including required identity, AML and liveness checks, is authoritative; a widget callback or a generic completed state is not sufficient for approval.
- KYC and other eligibility controls must not be bypassed for manual or automatic financial actions.
- Provider secrets and beneficiary encryption/hash keys remain backend-only.
- Browser redirects are not proof of payment; the backend verifies provider transactions.
- Simulated deposits never credit a wallet.
- Administrator test pay-ins are sandbox-only and kept distinct from live customer salary receipts.
- No investment, lending, yield promise, unsupported payment rail or unapproved cross-border transfer is in scope.

## Authentication and notifications status

The shared Project Scope allows email/password or OTP sign-in and lists MFA as a bonus. The current implementation uses verified email/password with bearer-token sessions; OTP as an alternative sign-in method and MFA are not currently implemented. Email verification links/codes and provider-required KYC challenges are separate from sign-in OTP.

The Scope requires in-app and email alerts for key events, including new-login/security alerts. The SMTP adapter and in-app notification system exist. The change to enable optional email notifications by default and send a separate alert after successful sign-in is tracked in the companion open PRs: [backend #30](https://github.com/belloxii/paysplit-api/pull/30) and [frontend #36](https://github.com/belloxii/paysplit/pull/36). Until those PRs are merged and SMTP delivery is configured and verified, do not describe those two changes as live on main.

## Acceptance baseline

A feature is not complete merely because a page or endpoint exists. Acceptance requires automated tests and, where applicable, provider sandbox evidence proving correct financial state, authorization, idempotency, webhook handling, reconciliation, responsive behaviour and accessible user journeys.

Use [Remaining Work Phases](REMAINING-WORK-PHASES.md) for the current verification and delivery checklist.
