# PaySplit remaining-work phases

This plan separates implementation gaps from provider, deployment and acceptance work. A feature is not closed merely because a screen or endpoint exists; its financial invariants and end-to-end behaviour must be verified.

## Phase 1 — Financial correctness and payment idempotency

**Goal:** Prove that a confirmed collection is credited and allocated once, and that provider mismatches or retries cannot create additional value.

Scope:
- Verify Flutterwave transaction reference, transaction ID, currency and exact amount before recording a deposit.
- Serialize concurrent browser-return and webhook verification for the same payment intent.
- Return the already-completed result for repeat verification using the same provider transaction ID.
- Reject a different provider transaction ID for an already-successful intent.
- Ensure a provider-reference mismatch cannot credit a deposit or trigger allocation.
- Verify deposit idempotency and the one-allocation-run-per-deposit database invariant.
- Add automated regression tests for repeat verification, conflicting transaction IDs and provider-reference mismatch.
- Reconcile payment, deposit, allocation-run and ledger records after test scenarios.

**Exit criteria:**
- Backend CI passes.
- Payment verification regression tests pass.
- Repeated return/webhook verification creates one deposit and one allocation run only.
- Mismatched reference, amount or currency cannot create a deposit.
- No manual deletion or bypass of financial uniqueness constraints is used.

**Important:** Expected payday is a reminder only. The PRD says a split is triggered by confirmed salary funds, not by the expected date itself. Do not schedule an unfunded transfer.

## Phase 2 — Beneficiary payout lifecycle and recovery

**Goal:** Prove payout reservations, provider requests, status verification, refunds and retries are safe.

Scope:
- Test payout initiation idempotency and wallet reservation.
- Test successful, failed, pending and ambiguous Flutterwave responses.
- Verify webhook replay and duplicate provider references.
- Verify failed payouts refund exactly once.
- Verify ambiguous outcomes remain reserved for reconciliation and are never blindly refunded.
- Verify allocation-entry and allocation-run status transitions.
- Review stale PROCESSING recovery and operational handling of unresolved payouts.

**Exit criteria:** Automated tests and Flutterwave sandbox evidence cover every payout outcome; balances and ledger entries reconcile after each case.

## Phase 3 — Salary-cycle and allocation integrity

**Goal:** Prove salary allocation is traceable, correctly calculated and never repeated.

Scope:
- Test fixed and percentage rules, priority ordering, rounding and insufficient-funds handling.
- Test percentage calculations against the original confirmed salary payment.
- Test salary-cycle uniqueness and manual Run Now idempotency.
- Test wallet and beneficiary allocations, remainder handling and rule deletion history.
- Confirm expected payday reminders do not execute a split without a verified deposit.

**Exit criteria:** Allocation and salary-cycle tests cover edge cases and each execution is traceable to its funding source.

## Phase 4 — KYC and restricted-action security

**Goal:** Prove every financial action enforces KYC eligibility and provider outcomes are handled safely.

Scope:
- Test Dojah NIN and BVN success, AML review/failure, liveness failure, abandoned sessions and retry.
- Test signed webhook validation, duplicate and late webhook handling, and manual review decisions.
- Verify unapproved users cannot initiate restricted transfers, activate rules or release blocked payouts.
- Verify KYC decisions and sensitive admin actions are audited.

**Exit criteria:** Dojah sandbox scenarios and backend authorization tests pass.

## Phase 5 — Frontend, Figma and accessibility acceptance

**Goal:** Confirm implemented screens match the supplied design and are usable across device sizes.

Scope:
- Screenshot comparison for desktop and mobile Figma references.
- Tablet layout, tables, overflow, navigation and safe-area checks.
- Keyboard navigation, focus, contrast, accessible labels, screen-reader and touch-target review.
- Browser-level end-to-end journeys for registration, onboarding, KYC, collection, allocation, transfers and admin operations.

**Exit criteria:** Visual checklist is signed off and browser-level tests pass at desktop, tablet and mobile sizes.

## Phase 6 — Deployment, provider operations and submission

**Goal:** Make the app reproducible, observable and demonstrable.

Scope:
- Deploy frontend, backend and database; apply all Flyway migrations.
- Configure and verify CORS, secrets, encryption keys, Flutterwave and Dojah webhook URLs, redirects and SMTP.
- Verify health/readiness, logs, error reporting, backups and key recovery.
- Complete sandbox round trips and record evidence.
- Update README, API docs and historical phase docs so they agree with current behaviour.
- Produce the required 3–5 minute demonstration and final submission checklist.

**Exit criteria:** Deployed smoke tests pass, provider sandbox evidence is recorded, documentation matches the deployed version and the demo is ready.

## Status

- Phase 1: payment idempotency regression tests and the numeric Flutterwave response fixture are merged to backend `main` as part of the cumulative Phase 1–4 implementation. Backend verification and Docker build passed in CI run 49070817466; Flutterwave sandbox acceptance and live reconciliation evidence remain pending.
- Phase 2: payout reconciliation locking and its regression guard are merged to backend `main` as part of the cumulative Phase 1–4 implementation. CI passed, but complete sandbox coverage of success, failure, pending, ambiguous outcomes, refunds and recovery remains outstanding.
- Phase 3: salary-cycle idempotency, verified-deposit cycle deduplication, schedule advancement and allocation-calculation invariants are merged to backend `main` with regression coverage. Backend `mvn verify` and Docker image build passed in CI run 49070817466; end-to-end sandbox acceptance remains pending.
- Phase 4: KYC hardening is merged to backend `main` in PR #17, and the safe identity-match evidence display is merged to frontend `main` in PR #18. The implementation includes signed Dojah webhook validation, row-lock serialization with admin review, immutable terminal outcomes, monotonic pending transitions, identity-match requirements for automatic approval, explicit consent validation, and KYC gates for restricted financial actions. Automated implementation is merged; real Dojah NIN/BVN sandbox acceptance and end-to-end evidence remain outstanding.
- Phase 5: frontend implementation and responsive/admin-screen work are active, but formal desktop/tablet/mobile Figma comparison, accessibility sign-off and complete browser-level end-to-end acceptance have not been recorded as complete. Do not mark this phase complete based only on screens being present.
- Phase 6: deployment and provider operations remain open. Public frontend/API/database deployment, production-like secret configuration, verified webhook round trips, SMTP delivery acceptance, health/observability checks and the 3–5 minute demo evidence are still required.

## Cross-cutting authentication and notification status

- The current sign-in implementation is verified email/password with bearer-token sessions. The shared Project Scope allows email/password or OTP and calls MFA a bonus; OTP sign-in and MFA are not currently implemented. Email-verification codes/links and provider-required KYC challenges are not sign-in OTP.
- In-app notifications and an asynchronous SMTP email adapter are present. SMTP delivery requires valid relay configuration and successful delivery testing; SMS is not connected.
- Enabling optional email notifications by default and sending a separate security email after successful sign-in are pending in [backend PR #30](https://github.com/belloxii/paysplit-api/pull/30), with the matching settings copy in [frontend PR #36](https://github.com/belloxii/paysplit/pull/36). Both were open as of 14 December 2026; update this status after they merge and are tested.
- The Project Scope's notification list also includes verification outcomes, full/partial splits, failed or retrying transfers, insufficient funds, upcoming scheduled splits and new-login/security alerts. Track each event's actual email/in-app coverage separately; do not infer complete coverage from the existence of the notification framework.
