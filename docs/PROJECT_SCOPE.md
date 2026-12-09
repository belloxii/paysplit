# PaySplit — Assessment Project Scope

> Source: Talent Nation PaySplit Assessment Project Scope, version 0.1 draft. Converted from the supplied PDF for repository documentation. The original section order and wording are retained; page-break artifacts have been removed.

PaySplit · Assessment Project Scope

TALENT NATION · ASSESSMENT PROJECT · SCOPE

PaySplit
A fintech salary-splitter
One project to assess engineers, designers, and product & delivery roles — built end to
end on free sandboxes, with real auth, KYC, and payments.

Talent Nation (build.talentnation.ai)
Version 0.1 (Draft) · Project scope — per-role instructions to follow

Talent Nation · ConfidentialPage 1

PaySplit · Assessment Project Scope

Contents

Talent Nation · ConfidentialPage 2

PaySplit · Assessment Project Scope

1. About this document
This scopes PaySplit, a single assessment project Talent Nation uses to evaluate multiple roles
with one shared product. It defines what PaySplit is, the rules candidates work under, what each
role builds, and how we judge the result. Detailed, per-role instruction sheets will follow; this
document is the shared foundation everyone works from.
Design intent: PaySplit is simple to describe but genuinely hard to build well. The difficulty is
deliberately concentrated where senior judgment shows — money correctness, security,
integrations, and automation — so a strong submission cannot be faked.

2. The product: PaySplit
PaySplit automatically routes a person's incoming salary into multiple destinations — savings,
obligations, and transfers to other people — based on rules the user defines, executed
automatically every pay cycle.
Example. A user earns 600,000 monthly. They set rules: pay 10% tithe, send 100,000 to their
mother and 50,000 to their brother, and save 200,000. Each pay cycle, PaySplit splits the
income and disburses to each destination automatically, keeping a precise record of every
movement.
It is a personal-finance product with both a web app and a mobile app.

3. Identity verification (KYC)
Every user completes KYC. Verification gates money movement: a user may set up rules while
unverified, but cannot disburse until KYC is complete. Tiered limits (verified vs unverified) are
expected.

3.1 Two regional KYC paths
Verification is regional. Each candidate integrates the path for their own region using free
sandboxes they sign up for (see Appendix A). Payments are not region-locked — candidates
may use any payment sandbox of their choice.

 Path                                KYC — identity + liveness
                                     NIN and/or BVN verification plus a liveness/selfie check, via a
 Nigeria
                                     Nigerian provider sandbox (e.g., Dojah, Smile ID, Prembly).
                                     A seamless global provider of the candidate's choice for identity plus
 International                       a liveness check (any free sandbox, e.g., Stripe Identity, Persona,
                                     Didit, Sumsub).
One interface behind both. The app exposes a single verification model and status; a region
router selects the right provider adapter. A candidate implements the adapter for their own
region, keeping the split engine, ledger and scheduler provider-agnostic (see Appendix B).

4. Functional scope

Talent Nation · ConfidentialPage 3

PaySplit · Assessment Project Scope

The end-to-end product surface. Depth per role is set in the per-role sheets; this is the full
picture.
   •​ Authentication. Sign up / sign in (email+password or OTP), sessions, password reset;
      MFA is a bonus.
   •​ KYC. Identity verification plus a liveness check via a real provider sandbox, gating
      disbursement.
   •​ Income source. Link a bank / simulate an incoming salary via a payments sandbox
      (pay-in).
   •​ Wallets & beneficiaries. Create a savings wallet and add beneficiaries (people or
      businesses) with payout details.
   •​ Split rules. Allocate by fixed amount and/or percentage, with order/priority; validate
      against income; handle remainders and rounding.
   •​ Automatic execution. Run the split automatically on a pay cycle (monthly) and on a
      manual 'run now'; disburse via sandbox transfers; move to savings.
   •​ Ledger & history. A double-entry ledger; per-transaction status (pending / success / failed
      / retrying); statements and reconciliation.
   •​ Dashboard. Balances, the next scheduled split, recent activity, and verification status at a
      glance.
   •​ History & search. Paginated, filterable transaction history with per-transaction detail and
      status.
   •​ Notifications & email. In-app and email alerts on executions, failures, and verification —
      see §6.
   •​ Settings & management. Profile, security settings, and managing beneficiaries, wallets
      and split rules.

5. The hard parts (what we are really testing)
A working UI is table stakes. These are where strong candidates are separated from the rest,
and they must be handled correctly:

 Area                                 What correct looks like
                                      Fixed + percentage rules compose correctly; deterministic order;
 Allocation engine                    remainder and rounding rules defined; rejects over-allocation;
                                      handles insufficient funds gracefully.
                                      Amounts stored as integer minor units (e.g., kobo/cents); no
 Money representation
                                      floating-point money; currency explicit.
                                      Every movement is balanced (debits = credits); balances are
 Double-entry ledger                  derived from the ledger, not mutated in place; immutable,
                                      auditable entries.
                                      A reliable pay-cycle scheduler plus manual trigger; missed-run
 Scheduling
                                      handling; no duplicate runs for the same cycle.

Talent Nation · ConfidentialPage 4

PaySplit · Assessment Project Scope

 Area                                 What correct looks like
                                      Transfers are idempotent (safe to retry); provider webhooks
 Idempotency & retries                reconcile async status; no double-disbursement under retry or
                                      concurrency.
                                      System state is reconciled against the provider's record of truth;
 Reconciliation
                                      mismatches are detected and surfaced.
                                      AuthN/AuthZ enforced; PII protected; secrets never in the client
 Security
                                      or repo; input validation; least privilege; sensitive actions audited.

6. Cross-cutting requirements (easy to forget, still graded)
These apply across the whole product and are part of a complete submission — not optional
polish. The per-role sheets scope which apply to each role.
   •​ Notifications. In-app plus email on key events: verification approved/rejected, split
      executed (full or partial), transfer failed or retrying, insufficient funds, upcoming scheduled
      split, and new-login/security alerts. Push/SMS optional.
   •​ Transactional email. Welcome/verify, verification result, a receipt per disbursement,
      failed-transfer alerts, and a monthly split summary. Free email sandboxes: Resend, Brevo,
      SendGrid (free tier), Mailtrap (email testing), Mailgun, Postmark.
   •​ Receipts & statements. Downloadable transaction receipts and account statements
      (CSV / PDF).
   •​ Audit log. Who did what and when for sensitive actions — rule changes, disbursements,
      verification, and logins.
   •​ Observability. Structured logging, error tracking (e.g., Sentry free tier), and health checks.
   •​ All UI states. Default, empty, loading, error and success on every screen; graceful
      handling of provider and network failures.
   •​ Accessibility. WCAG 2.2 AA for both web and mobile.
   •​ Localization & currency. Correct currency formatting, integer minor units, and
      timezone-aware scheduling.
   •​ Rate limiting & abuse protection. On authentication and other sensitive endpoints.
   •​ Data & privacy. User data export; PII handled with basic privacy hygiene; no sensitive
      data in logs.
   •​ Tests & docs. Meaningful automated tests, a clear README/setup, and the API
      documented (OpenAPI).

7. Platforms & who builds what
PaySplit has a web app and a mobile app, sharing one backend API.

Talent Nation · ConfidentialPage 5

PaySplit · Assessment Project Scope

 Role                                Surface they build
 Frontend Engineer                   The PaySplit web UI, consuming the provided API (see §8).
                                     The PaySplit API and core engine (auth, KYC, split engine, ledger,
 Backend Engineer
                                     scheduler, transfers, webhooks).
 Mobile Engineer                     The PaySplit mobile app, consuming the provided API.
 Full Stack                          Both web frontend and backend, integrated end to end — the
 Engineer                            complete product.
                                     The full web and mobile experience: flows, wireframes, hi-fi designs,
 UI/UX Designer
                                     an interactive prototype, and a design system.

8. What we provide vs. what candidates provide
Talent Nation provides. A canonical API contract (an OpenAPI specification) and a hosted
reference sandbox of the PaySplit API, so Frontend, Mobile, and QA candidates can build and
test without waiting on a backend. A design brief and any required brand assets are provided to
the UI/UX candidate.
Candidates provide. Backend and Full Stack candidates build their own API and create their
own free sandbox accounts for every third party (payments, KYC, bank-linking) and their own
hosting. No Talent Nation keys are issued; resourcefulness in setting up sandboxes is part of
the test.
Note: the OpenAPI contract is the backbone of the project — it is what lets independent roles
build compatible pieces. It should be treated as the single source of truth for the API.

9. Constraints & rules
   •​ Free tools only — no paid subscriptions required to build or run the project.
   •​ Candidates create their own free sandbox accounts; Talent Nation does not issue keys.
   •​ Integrations must be real sandbox integrations (auth, KYC, payments, bank-linking) — not
      mocked — and the core engine must be fully built.
   •​ No real money moves: all transfers run in provider sandbox/test mode.
   •​ Tool-choice writeup (required). Every candidate lists the tools, sandboxes, platforms,
      languages and frameworks they used and justifies each choice — the architecture and the
      reasoning are graded, not just the result.
   •​ Engineers are given goals, not step-by-step instructions: seniors are expected to apply
      clean code, security, and sound architecture without being told.

10. Timeboxes by role

Talent Nation · ConfidentialPage 6

PaySplit · Assessment Project Scope

 Role                                      Timebox                   Note
 Frontend Engineer                         2 days                    Web UI against the provided API.
                                                                     API + engine + real KYC and
 Backend Engineer                          3 days
                                                                     payment integrations.
 Mobile Engineer                           3 days                    Assumption — please confirm.
 Full Stack Engineer                       1 week (5–7 days)         Full product, end to end.
 UI/UX Designer                            5 days                    Web + mobile, fully prototyped.
                                                                     PRD, metrics, prioritization,
 Product Manager                           3 days
                                                                     roadmap.
                                                                     Delivery plan, schedule, risks,
 Project Manager                           3 days
                                                                     RACI.
                                                                     Test plan + automated/manual
 QA Engineer & Tester                      3 days
                                                                     tests.

11. Role coverage at a glance
What each role delivers and what we primarily assess. Full per-role sheets come next.

 Role                        Deliverable                                    Primarily assessed on
                                                                            Component architecture,
                             Web UI for onboarding/KYC, split-rule
                                                                            state, forms/validation,
 Frontend                    builder, dashboard, history — against the
                                                                            accessibility, API
                             provided API.
                                                                            integration, UX fidelity.
                                                                            Clean architecture, security,
                             API + engine: auth, KYC, split engine,
                                                                            money correctness,
 Backend                     double-entry ledger, scheduler, transfers,
                                                                            idempotency, tests, API
                             webhooks.
                                                                            design.
                                                                            Mobile architecture, secure
                             Mobile app consuming the provided API,         token storage, offline/error
 Mobile
                             with onboarding/KYC, rules, dashboard.         handling, API integration,
                                                                            UX.
                                                                            Breadth, integration,
                             The complete product: web + backend +          system design, trade-offs,
 Full Stack
                             all integrations, end to end.                  correctness and security
                                                                            throughout.
                             Flows, wireframes, hi-fi designs,              Research/IA, interaction
 UI/UX Designer              interactive prototype, and design system       design, accessibility, visual
                             for web + mobile.                              craft, prototype quality.

Talent Nation · ConfidentialPage 7

PaySplit · Assessment Project Scope

 Role                        Deliverable                                Primarily assessed on
                             A PRD for PaySplit: problem, personas,     Problem framing, scoping,
 Product
                             scope, success metrics, prioritization,    metrics, prioritization,
 Manager
                             roadmap.                                   trade-off reasoning.
                             A delivery plan to build PaySplit with a   Planning, estimation, risk
 Project Manager             team: WBS, schedule, risks, RACI,          management, dependency
                             milestones.                                and stakeholder handling.
                                                                        Test design, edge-case
                             A test plan plus automated and manual
 QA Engineer &                                                          coverage, automation,
                             tests and bug reports against the
 Tester                                                                 defect reporting, risk-based
                             provided app/API.
                                                                        prioritization.

12. Submission requirements
Each candidate submits, as applicable to their role:
   •​ A code repository (engineers/full stack) with a clear README: setup, architecture
      overview, and how to run it.
   •​ A working deployment (a live URL) on a free host where feasible.
   •​ A short demo video (e.g., 3–5 minutes) walking through the solution.
   •​ The required tool-choice writeup: tools/sandboxes/platforms used and why.
   •​ Designers submit the prototype link and design files; PM/PjM/QA submit their documents
      (PRD, plan, test artifacts).

13. Evaluation dimensions
Submissions are scored on dimensions weighted per role (detailed rubrics accompany the
per-role sheets). Across roles we look at:
   •​ Correctness — does it do the right thing, including the hard money logic and edge cases?
   •​ Craft & clean code / clean design — structure, readability, maintainability, consistency.
   •​ Security & robustness — handling of auth, PII, secrets, failures, retries, and abuse.
   •​ Integration quality — real sandboxes wired correctly, with reconciliation and error handling.
   •​ Judgement & communication — tool choices, trade-offs, documentation, and the writeup.

14. Open questions & next steps
   •​ Confirm the Mobile Engineer timebox (assumed 3 days).
   •​ Confirm required notification channels (in-app + email mandatory; push/SMS optional?).
   •​ Decide whether to include an AI Engineering variant of this project (not currently in scope).
   •​ Confirm whether Talent Nation will host the reference API/OpenAPI sandbox, or provide
      the spec only.

Talent Nation · ConfidentialPage 8

PaySplit · Assessment Project Scope

Next: detailed, per-role instruction sheets (one per role) with task lists, acceptance criteria, and
scoring rubrics, built on this shared scope.

Appendix A — Verification & payment sandboxes (free)
Suggested free sandboxes by capability and region. Candidates are not required to use these
specific providers — they choose and justify their own — but every option below has a free
sandbox/test tier.

 Capability                     Nigeria options                         International options
                                                                        Stripe Identity (test mode),
 KYC — identity +               Dojah, Smile ID, Prembly (NIN,
                                                                        Persona, Didit, Onfido, Sumsub,
 liveness                       BVN, liveness)
                                                                        Veriff
                                                                        Stripe (test), PayPal, Wise
                                Paystack, Flutterwave, Mono /
 Pay-in & transfers                                                     Platform, Square, Adyen,
                                Okra (bank linking)
                                                                        Checkout.com
 Hosting /                      Supabase, Neon, Render,                 Supabase, Neon, Render,
 database                       Railway, Vercel, Netlify (free tiers)   Railway, Vercel, Netlify (free tiers)
Notes: free tiers and sandbox terms change, and some providers require signup or a sandbox
agreement. Test mode means simulated verification and payments — no real money or real PII
— which is exactly what this assessment requires.

Appendix B — Provider-agnostic architecture
Because providers differ by region and by candidate choice, the product should isolate every
third party behind a small interface, and keep the core logic independent of any vendor. This
abstraction is itself graded.
   •​ A verification port, e.g. VerificationProvider with startKyc(), getStatus() and
      handleWebhook() — with a Nigeria adapter or an international adapter behind it.
   •​ A payments port, e.g. PaymentProvider with payIn(), transfer() and handleWebhook() —
      with an adapter for the candidate's chosen rail.
   •​ A region router that selects the right adapter from the user's country or account type.
   •​ A normalized model, so every provider's response maps to one internal
      verification/transfer record and one status set (pending / in_review / approved / rejected;
      pending / success / failed / retrying).
   •​ Vendor-independent core: the split engine, double-entry ledger and scheduler never
      import a specific provider SDK.

Talent Nation · ConfidentialPage 9
