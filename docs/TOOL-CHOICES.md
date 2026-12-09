# PaySplit tool-choice writeup

This writeup distinguishes technologies already used and verified in CI from deployment targets selected but not yet deployed, and integrations planned for a later milestone.

## Languages and frameworks used

| Choice | Role | Why it was selected |
|---|---|---|
| TypeScript | Frontend language | Adds static type checking to JavaScript and catches interface/data-shape errors during development. |
| React | Frontend UI library | Supports reusable components and an interactive allocation dashboard. |
| Next.js | React application framework | Provides App Router, production build tooling and a straightforward deployment path for the web application. |
| Java 21 | Backend language/runtime | A long-term-support Java release with a mature ecosystem and strong tooling. |
| Spring Boot 3.5.7 | Backend framework | Provides dependency injection, configuration, REST API support and a structured application foundation. |
| Spring Security | Backend security | Provides authentication and authorisation for protected user resources. |
| Spring Data JPA and Hibernate | Persistence layer | Provides relational entity mapping and transaction-aware persistence. |
| PostgreSQL 16 | Database | Provides relational constraints and ACID transactions for user, rule, deposit and allocation data. |
| Flyway | Schema migrations | Keeps database changes versioned, reviewable and repeatable across environments. |

## Development and quality tools used

| Tool | Role | Why it was selected |
|---|---|---|
| Git and GitHub | Version control and public source | Provides independent repositories, change history and the public source links required for review. |
| Maven | Java build and dependency management | Provides a standard, reproducible Spring Boot build lifecycle. |
| pnpm | Frontend package management | Efficiently installs frontend dependencies and supports the workspace layout. |
| Docker and Docker Compose | Local infrastructure and packaging | Runs PostgreSQL consistently and packages the Spring Boot API for deployment. |
| JUnit 5 | Backend tests | Tests allocation calculations and end-to-end API workflows. |
| GitHub Actions | Continuous integration | Runs frontend lint/typecheck/build and backend PostgreSQL-backed tests plus Docker image build on pushes. |

The current CI checks have verified the frontend lint, TypeScript check and production build. Backend CI applies all three Flyway migrations against PostgreSQL 16, validates the JPA schema, tests authentication/rule/preview/deposit flows and builds the Docker image. The backend suite currently runs 10 tests with zero failures.

## Platforms selected for deployment (not yet deployed)

| Platform | Intended use | Reason for selection | Free-tier limitation |
|---|---|---|---|
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Next.js frontend | Native Next.js support, Git-based deployments and HTTPS | Hobby is for personal, non-commercial use, suitable for this assessment demo but not a commercial PaySplit launch. |
| [Render Free Docker Web Service](https://render.com/hosting/java) | Spring Boot API | Supports the backend Dockerfile and provides a public HTTPS endpoint | Free Java instances have 512 MB RAM and spin down after 15 minutes idle; the first request can take about a minute to wake. |
| [Neon Free](https://neon.com/docs/introduction/plans) | Managed PostgreSQL | Managed PostgreSQL suitable for a small assessment demo | Free projects have 1 GB storage and 100 compute-hours per month; compute scales to zero after inactivity. |

The backend repository includes a `render.yaml` blueprint and a Dockerfile configured for Render's small free instance. The actual deployments and public URLs are still pending.

### Deployment sequence

1. Create a Neon PostgreSQL project. Configure the backend with a JDBC URL using `sslmode=require`, plus the Neon username and password.
2. Deploy `belloxii/paysplit-api` to Render using its `render.yaml` blueprint. Set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` and `CORS_ALLOWED_ORIGINS` as Render environment variables. Generate a unique signing key with `openssl rand -base64 48`; never commit it.
3. Deploy `belloxii/paysplit` to Vercel with the project root set to `apps/web`.
4. Set Vercel's `NEXT_PUBLIC_API_BASE_URL` to the deployed API URL plus `/api/v1`. Set the API's `CORS_ALLOWED_ORIGINS` to the exact Vercel frontend origin.

Render and Neon can scale to zero on their free tiers, so a cold start is expected after inactivity. These are assessment/demo environments, not production hosting.

## Payment gateway: Flutterwave

**Selected provider:** [Flutterwave](https://flutterwave.com/) using Flutterwave Standard Checkout (hosted checkout).

**Implementation status:** Implemented on the `feat/flutterwave-standard-checkout` branch. The backend creates persisted pending checkout records, generates unique references, requests hosted checkout links, verifies transactions server-side, validates webhook `verif-hash`, and converts only verified successful payments into FLUTTERWAVE deposit/allocation records. The frontend provides the checkout action and a return page that invokes backend verification. CI and sandbox end-to-end testing are still pending; credentials and a public webhook endpoint must be configured before the flow can be exercised.

**Why Flutterwave:** It provides a hosted checkout flow suitable for NGN test payments. The backend can create a unique transaction reference and checkout link without exposing the secret key to the browser. The user completes payment on Flutterwave's hosted page and returns to PaySplit.

**Security and correctness requirements:**

- Start in Flutterwave Test Mode. Test mode does not move real money; test and live keys are distinct.
- Store `FLW_SECRET_KEY` and `FLW_WEBHOOK_HASH` only as backend environment variables. Never expose them in Next.js public environment variables or commit them to Git.
- The Spring Boot API creates the checkout session and generates a unique `tx_ref`; do not trust an amount or reference supplied back by the browser.
- On return, the backend verifies the transaction directly with Flutterwave and checks `status`, `tx_ref`, amount and currency against the pending payment record before crediting it.
- Validate webhook `verif-hash` against the configured webhook secret and independently verify the transaction with Flutterwave before processing it.
- Process a successful payment and its allocation records in one database transaction. Enforce unique transaction references and idempotency so redirects and webhook retries cannot create duplicate deposits.
- Never treat a browser redirect alone as proof of payment. Pending, failed and cancelled payments must not be allocated.
- Flutterwave Checkout collects a payment into the merchant's Flutterwave account. It does not automatically split a user's existing salary across their personal bank accounts. PaySplit's allocation engine records a plan; it does not claim to make downstream bank transfers.

Official references: [Flutterwave Quickstart](https://developer.flutterwave.com/docs/quickstart), [Authentication and API keys](https://developer.flutterwave.com/docs/authentication), [Standard Checkout](https://developer.flutterwave.com/docs/collections-inflow/flutterwave-standard), [Transaction Verification](https://developer.flutterwave.com/docs/transaction-verification), [Webhooks](https://developer.flutterwave.com/docs/webhooks), and [Testing](https://developer.flutterwave.com/docs/testing).

Live payments and any payout/transfer feature remain out of scope until KYC, provider permissions, compliance requirements and production security controls are satisfied.

## Financial engineering decisions

- Store monetary values as integer minor units (kobo for NGN), never binary floating-point values.
- Store percentage rules as basis points (10,000 = 100%).
- Calculate percentage allocations against gross income and round down to the nearest kobo.
- Keep allocation calculation deterministic and test boundary cases.
- Use database transactions for deposit and allocation records.
- Enforce idempotency for repeated deposit events and reject a reused key with a different payload.
- Keep append-only audit events for account registration, rule changes and simulated deposits.
- Enforce per-user authorisation on every private resource.
- Keep the short-lived bearer token in browser sessionStorage for this prototype. This is not the production security target; a production version should use secure HttpOnly cookies or a backend-for-frontend session and a strict Content Security Policy.

## Planned work before final submission

- Deploy the frontend, API and database, then add their real URLs here.
- Connect a payment-provider test sandbox if account eligibility and time permit; otherwise retain the clearly labelled simulated flow and explain the limitation.
- Add browser-level Playwright tests if time permits.
- Capture product screenshots and record a 3–5 minute end-to-end demonstration.
