# PaySplit — Tool and technology choices

This document records the tools, languages, frameworks, platforms and test environments selected for the MVP. Planned integrations are clearly distinguished from completed work.

## Languages and frameworks

| Tool | Role | Why chosen |
|---|---|---|
| TypeScript | Frontend language | Static types improve safety for UI state, API contracts and refactoring. |
| React | Frontend UI library | Reusable components suit dashboards, forms and allocation summaries. |
| Vite | Frontend build tool/dev server | Lightweight SPA tooling with fast local feedback; the UI consumes a separate REST API. |
| Java 21 LTS (or Java 25 LTS after verifying hosting/runtime support) | Backend language/runtime | Mature, strongly typed ecosystem with long-term support. |
| Spring Boot 4.2.0 | Backend framework | Dependency injection, REST APIs, configuration, validation and production conventions. |
| Spring Security | Security framework | Central authentication and authorization controls. |
| Spring Data JPA / Hibernate | Persistence | Relational mapping and transaction-aware data access. |
| PostgreSQL | Database | ACID transactions, constraints, indexes and relational integrity. |
| Flyway | Schema migrations | Versioned and reviewable database changes. |

## Development and testing tools

| Tool | Role | Why chosen |
|---|---|---|
| Git and GitHub | Version control/review | History, issues, pull requests and reviewer-facing documentation. |
| IntelliJ IDEA or VS Code | IDE | Java, Spring Boot and TypeScript support with debugging. |
| Maven | Java build/dependency management | Standard Spring Boot ecosystem and reproducible builds. |
| Docker Compose | Local infrastructure sandbox | Repeatable PostgreSQL environment. |
| JUnit 5 and Mockito | Backend tests | Unit tests for services, validation and failure paths. |
| Testcontainers | Database integration tests | Exercises persistence against PostgreSQL rather than only mocks. |
| Vitest and React Testing Library | Frontend tests | Tests component behavior and user interactions. |
| Playwright | End-to-end tests | Exercises user journeys in a real browser. |
| GitHub Actions | Continuous integration | Automates builds and tests on pushes and pull requests. |

## Platforms and sandboxes

| Platform | Intended use | Boundary |
|---|---|---|
| GitHub | Source hosting, collaboration and review | paysplit is the submission entry point; the API is a separate linked repository. |
| Vercel or equivalent static hosting | Planned frontend preview | Hosting does not mean payments are live. |
| Render, Railway or another Java-capable host | Planned Spring Boot API | Choose after confirming Java runtime, database networking and cost. |
| Docker Compose | Local database sandbox | Development data only; never commit secrets. |
| Simulated deposit mode | Initial financial workflow sandbox | Creates demo records only; no real money is received, held or transferred. |
| Payment-provider test mode | Possible later integration | Test credentials only, after verifying provider capabilities and compliance requirements. |

## Financial correctness
- Store NGN amounts as integer kobo (BIGINT in PostgreSQL and long in Java), never binary floating-point.
- Apply a documented rounding policy when converting percentage calculations into integer kobo.
- Wrap deposit recording and allocation-ledger writes in one database transaction.
- Enforce idempotency and reject reuse of a reference with a different payload.
- Keep an append-only audit trail for financial state changes.
- Distinguish simulated operations from any future provider-backed operation.

## Scope honesty
The frontend is being restructured around React, TypeScript and Vite. The Spring Boot API, hosted deployments, provider sandbox connection and CI pipelines are planned implementation work, not claims of completed integrations.
