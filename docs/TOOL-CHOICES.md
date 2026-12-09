# Tool-choice writeup

This document records the tools, platforms, sandboxes, languages and frameworks selected for PaySplit, and the reason for each choice. It will be updated to distinguish tools selected in the design from tools actually used in the final deployed implementation.

## Languages and frameworks

| Choice | Role | Why it was selected |
|---|---|---|
| TypeScript | Frontend language | Adds static type checking to JavaScript and helps catch interface and data-shape errors during development. |
| React | Frontend UI library | Supports reusable components and a responsive, interactive allocation dashboard. |
| Next.js | React application framework | Provides routing, production build tooling and a straightforward deployment path for the web application. |
| Java 21 | Backend language/runtime | A long-term-support Java release with a mature ecosystem and strong tooling. |
| Spring Boot | Backend framework | Provides dependency injection, configuration, REST API support, validation integration and a well-structured application foundation. |
| Spring Security | Backend security | Provides established authentication and authorisation mechanisms for protected user resources. |
| Spring Data JPA and Hibernate | Persistence layer | Reduces repetitive persistence code while supporting explicit transaction boundaries and relational entity mapping. |
| PostgreSQL | Database | Provides relational constraints, transactions and durable storage for users, rules, deposits and allocation records. |
| Flyway | Schema migrations | Keeps database changes versioned, reviewable and repeatable across development and deployment environments. |

## Development and quality tools

| Tool | Role | Why it was selected |
|---|---|---|
| Git and GitHub | Version control and public source | Provides change history, branches, pull requests and the public repository required for review. |
| Maven | Java build and dependency management | Uses a standard, reproducible build lifecycle for the Spring Boot application. |
| pnpm | Frontend package management | Provides efficient dependency installation and lockfile-based reproducibility. |
| Docker and Docker Compose | Local infrastructure | Makes it easier to run PostgreSQL and supporting services consistently across machines. |
| JUnit 5 | Backend tests | Standard Java testing framework for domain and service behaviour. |
| GitHub Actions | Continuous integration | Automates build and test checks when code is pushed or a pull request is opened. |

## Payment sandbox and provider boundary

No external payment-provider sandbox is connected in the current build. Deposit intake and allocation execution are demonstrated with simulated events; this is clearly labelled in the interface and API responses.

Paystack test mode is a candidate for a later integration because its documentation describes separate test/live keys and test transfers. It is not yet implemented or used in this submission. Before adding it, the project must verify account eligibility, recipient creation, transfer status handling and webhook verification. See [Paystack test/live authentication](https://paystack.com/docs/api/authentication/) and [transfer setup](https://paystack.com/docs/v2/disbursements/get-started).

Any future provider adapter will keep secret keys on the backend, enforce idempotent references, verify webhook signatures and distinguish pending, successful, failed and reversed states. Live transfers will remain disabled until the product has the required provider permissions and compliance controls.

## Platforms and deployment

- **Frontend hosting:** to be selected after checking current Next.js support, free-tier constraints and deployment reliability.
- **Backend hosting:** to be selected after checking Java/Spring Boot support, free-tier constraints and health-check behaviour.
- **Database hosting:** managed PostgreSQL to be selected after checking free-tier persistence, connection limits, backups and expiry policies.
- **Local development:** developer machine with Docker Compose for local infrastructure.

The backend source repository is [belloxii/paysplit-api](https://github.com/belloxii/paysplit-api). The frontend currently keeps the short-lived bearer access token in `sessionStorage` for this prototype. This limits persistence to the browser session but does not provide the XSS protection of an HttpOnly cookie. A production deployment should move token handling to a secure, HttpOnly, SameSite cookie or a dedicated backend-for-frontend session, and apply a strict Content Security Policy.

The selected deployment targets are documented above, but actual public deployment URLs will be added only after deployment and health checks succeed. Playwright browser automation and a payment-provider sandbox remain planned work, not tools used by the current build. This avoids claiming that an unconfigured platform or sandbox was used.

## Financial engineering decisions

- Use integer minor units (kobo for NGN) for all monetary arithmetic.
- Keep allocation calculation deterministic and test boundary cases.
- Use database transactions for atomic allocation records.
- Enforce idempotency for repeated deposit/provider events.
- Reject the same idempotency key if it is reused with a different payload.
- Keep an append-only audit trail for important financial state changes.
- Apply per-user authorisation on every private resource.
- Treat provider webhooks as untrusted input: verify signatures, validate event identity and process events idempotently.

## Evidence to include in the final submission

Before submission, this writeup should be reconciled with the actual implementation and include:

- The exact hosting providers and deployed URLs.
- The payment sandbox/provider used, or a clear explanation of the simulated adapter.
- The actual database hosting and migration setup.
- Build/test evidence from CI.
- Any relevant platform limits or compromises.
