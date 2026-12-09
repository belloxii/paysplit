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
| Mockito | Backend test doubles | Allows service logic to be tested without requiring every external dependency. |
| Playwright | Browser end-to-end tests | Tests important user journeys in a real browser. |
| GitHub Actions | Continuous integration | Automates build and test checks when code is pushed or a pull request is opened. |

## Payment sandbox and provider boundary

The MVP will not claim to intercept a salary payment or move real funds. Deposit intake and allocation execution will first be demonstrable with simulated events. Provider-specific code will sit behind a backend adapter so that a supported provider's test environment can be evaluated without coupling the allocation domain to one provider.

If a payment provider's test environment does not support a required transfer operation, the demo will use a clearly labelled simulated transfer result rather than pretending that a real transfer occurred. Provider credentials and webhook secrets will be stored only in backend environment variables.

## Platforms and deployment

- **Frontend hosting:** to be selected after checking current Next.js support, free-tier constraints and deployment reliability.
- **Backend hosting:** to be selected after checking Java/Spring Boot support, free-tier constraints and health-check behaviour.
- **Database hosting:** managed PostgreSQL to be selected after checking free-tier persistence, connection limits, backups and expiry policies.
- **Local development:** developer machine with Docker Compose for local infrastructure.

The backend source repository is [belloxii/paysplit-api](https://github.com/belloxii/paysplit-api). The frontend currently keeps the short-lived bearer access token in `sessionStorage` for this prototype. This limits persistence to the browser session but does not provide the XSS protection of an HttpOnly cookie. A production deployment should move token handling to a secure, HttpOnly, SameSite cookie or a dedicated backend-for-frontend session, and apply a strict Content Security Policy.

The final provider names, URLs, sandbox configuration and deployment settings will be added after they are actually configured and tested. This avoids claiming that an unconfigured platform or sandbox was used.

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
