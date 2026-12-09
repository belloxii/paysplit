# Talent Nation — PaySplit Assessment — Role Brief

**Role:** Full Stack Engineer  
**Mandate:** Build PaySplit end to end — web, backend, and integrations.  
**Timebox:** 1 week (5–7 days)  
**Version:** 0.1 (Draft)

Read this document alongside the [PaySplit Project Scope](PROJECT_SCOPE.md). This file records the assessment role brief supplied by Talent Nation and is the assessment-level source of requirements for implementation planning.

## 1. Project description

PaySplit is a fintech app that automatically routes a user's incoming salary into multiple destinations — savings and transfers to other people — based on rules the user defines, executed automatically every pay cycle.

**Example:** A user earns ₦600,000 monthly and sets rules: 10% to one destination, ₦100,000 to their mother, ₦50,000 to their brother, and ₦200,000 to savings. Each pay cycle PaySplit splits the income and sends each amount to the right place automatically, keeping a clear record of every movement.

**Mandate:** Build the complete PaySplit product end to end — the web app, the backend, and the integrations — and deliver it working and deployed. The engineer owns both frontend and backend and integrates them.

- **Verification (KYC):** Nigerian candidates integrate Nigerian KYC (NIN/BVN plus a liveness check). Candidates elsewhere use a global identity-verification provider of their choice with a liveness check.
- **Payments:** Use any payment sandbox in test mode. No real money moves.
- **Real integrations:** Authentication, KYC, and payments must be wired to real provider sandboxes the candidate signs up for — not mocked.
- **Free tools only:** The product should be buildable and runnable without a paid subscription, using the candidate's own sandbox accounts.

**Important:** The brief defines goals, not step-by-step instructions. System design, structure, security, and stack selection are part of the assessment.

## 2. Supporting materials

| Material | What it is / how to use it |
|---|---|
| Project Scope | [Open the Project Scope document](https://docs.google.com/document/u/5/d/1q6TDxvXVgaL7TXoS0pa1--2LTcRIdUVRk9yKwuHOMUs/copy). |
| Product Requirement Document | [Open the Product Requirement Document](https://docs.google.com/document/d/1UsvaidInrOr8-MqEGXFQdBpvZoyL9EnBXORd4yPBlQM/copy). |
| Figma designs (web + mobile) | [Open the PaySplit Figma file](https://www.figma.com/design/lvhOGOmnrBQYJDRNdbIP9D/PaySplit?node-id=1-8&t=cN3gkEO1ZQnKDdL3-1). The web app should match the intended product experience; mobile designs are reference material for parity. |
| Free-sandbox suggestions | Dojah, Paystack, and Vercel are examples. Candidates may choose other providers. |

**Sandbox accounts:** Candidates create their own accounts; no provider keys are issued.

## 3. What is expected

Build a working PaySplit that a real user could sign up for and use. At minimum, it should do the following well.

### 3.1 Core product

- Users can sign up, sign in, and manage their account securely.
- Users complete KYC before they can send money; unverified users can set things up but cannot disburse.
- Each user gets a dedicated collection account (a virtual/dedicated account via a payment sandbox). Salary is received into it, and a pay-in (simulated in sandbox) triggers the split. Do not debit a user's external bank account — fund the split from the collection account.
- Users can create a savings wallet, add beneficiaries, and define split rules by fixed amount and/or percentage.
- The split runs automatically on a pay cycle and can also be triggered manually; money is sent to beneficiaries and moved to savings.
- Users can see balances, upcoming and past splits, per-transaction detail, and access receipts/statements.
- The web app matches the provided Figma, with a dashboard, split-rule builder, history, and settings.

### 3.2 Qualities that matter

- **Financial accuracy:** Amounts always add up; nothing is lost or created; rounding is handled sensibly.
- **Reliable records:** Maintain an auditable record of every movement and each account's balance.
- **Safe transfers:** Transfers are safe to retry and must never pay a beneficiary twice; failures and provider delays are handled gracefully.
- **Reliable automation:** The automatic split runs reliably and never double-runs for the same pay cycle.
- **Security:** Use proper authentication and authorization, careful handling of secrets and personal data, and validated inputs.
- **Notifications:** Keep users informed in-app and by email about key events, such as completed splits and failed transfers.
- **Complete experience:** Include sensible empty, loading, and error states, plus reasonable accessibility.

## 4. Deliverables

- A code repository with a clear README covering setup, how to run the product, and an overview of the approach.
- A working deployment (live URL) on a free host.
- A short demo video (3–5 minutes) walking through the product.
- **Required tool-choice writeup:** Explain the tools, sandboxes, platforms, languages, and frameworks used, and why each was chosen.

## 5. Timebox and prioritisation

The expected timebox is one week (5–7 days). A smaller, correct, well-built slice is preferable to a larger, broken product. Prioritise accordingly.

## 6. Implementation implications for this repository

The following are acceptance requirements derived from the role brief, not claims that the current code already implements them:

1. Real provider-backed authentication, Nigerian KYC including identity verification and liveness, and sandbox payment integration must be connected and demonstrable.
2. KYC status must gate disbursement while allowing unverified users to configure their account and split rules.
3. A dedicated/virtual collection account must be provisioned per user through the selected payment provider sandbox; inbound pay-ins to that account fund splits. The system must not debit an external salary bank account.
4. Savings wallet and beneficiary destinations must be represented explicitly and associated with user-owned accounts.
5. Fixed and percentage rules must produce financially balanced allocations, with deterministic rounding and explicit handling of insufficient funds or over-allocation.
6. Automatic pay-cycle execution and manual execution must share safe idempotency and concurrency controls so a cycle cannot be processed twice.
7. Transfers must have explicit lifecycle states, retry handling, provider references, and auditable outcomes. Sandbox-only execution must be clearly labelled; no real money moves in assessment mode.
8. Balances, upcoming/past splits, transaction details, receipts/statements, and in-app/email notifications must be available or explicitly prioritised as a documented, working vertical slice.
9. The web experience must be checked against the supplied Figma, including dashboard, split-rule builder, history, and settings.
10. The submission must include setup/approach documentation, a deployed live URL, a 3–5 minute demo video, and the required tool-choice writeup.

## 7. Important distinction: sandbox behaviour

A sandbox integration is still a real provider integration: the application must call the provider's sandbox APIs, handle provider responses/webhooks, verify events, and persist provider references and statuses. A locally simulated deposit or mocked provider response does not satisfy the brief's requirement for real integrations. All assessment payment and transfer activity must remain in test mode; no real money should move.
