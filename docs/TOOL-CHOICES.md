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

## Payment sandbox and provider boundary

No external payment-provider sandbox is connected in the current build. Deposit intake and allocation execution are demonstrated with simulated events; this is clearly labelled in the interface and API responses.

Paystack test mode is a candidate for a later integration because its documentation describes separate test/live keys and test transfers. It is not yet implemented or used in this submission. Before adding it, the project must verify account eligibility, recipient creation, transfer status handling and webhook verification. See [Paystack test/live authentication](https://paystack.com/docs/api/authentication/) and [transfer setup](https://paystack.com/docs/v2/disbursements/get-started).

Any future provider adapter will keep secret keys on the backend, enforce idempotent references, verify webhook signatures and distinguish pending, successful, failed and reversed states. Live transfers will remain disabled until the product has the required provider permissions and compliance controls.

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
