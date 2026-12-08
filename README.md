# PaySplit

**Plan every naira before payday gets away.**

PaySplit is an income-allocation workspace. It helps a user define where incoming income should be assigned across savings, bills, family support and other commitments, then preview the remaining balance before recording an allocation.

> **Current status:** Frontend prototype. The current screen uses illustrative values only. The Spring Boot API and PostgreSQL persistence are the next implementation stage. PaySplit does not connect to bank accounts, intercept salary, hold customer funds or initiate real transfers.

## Project repositories

| Component | Repository | Stack |
|---|---|---|
| Frontend and project entry point | [belloxii/paysplit](https://github.com/belloxii/paysplit) | React, TypeScript, Vite |
| Backend API | [belloxii/paysplit-api](https://github.com/belloxii/paysplit-api) | Java 21, Spring Boot 4.2, Spring Security, Spring Data JPA |
| Database | Configured by backend | PostgreSQL + Flyway |

The backend repository is the planned separate API repository and will be linked here when created. This frontend repository is the single entry point for the Talent Nation submission.

## Technology choices

See [Tool-choice writeup](docs/TOOL-CHOICE.md) for the required explanation of the tools, sandboxes, platforms, languages and frameworks, and why they were selected.

See [Architecture](docs/ARCHITECTURE.md) and [Product outline](docs/PRODUCT.md) for the system design and MVP scope.

## Frontend development

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env
npm run dev
```

The Vite development server runs at http://localhost:5173.

Build and type-check:

```bash
npm run build
```

Set VITE_API_BASE_URL to the backend API base URL when the API is available. Vite variables prefixed with VITE_ are exposed to the browser and must never contain secrets.

## Planned backend development

The backend will be a separate Maven-based Spring Boot application. Its responsibilities include authentication, authorization, allocation-rule validation, deposit simulation, transactional allocation records, idempotency and audit history.

## Financial correctness and safety

- Store NGN amounts as integer kobo, not floating-point naira.
- Validate allocation totals on the server.
- Use database transactions for deposit and allocation persistence.
- Enforce idempotency for retried deposit requests.
- Keep financial audit records.
- Clearly label simulated deposits; do not represent a simulated record as a real transfer.

## Project status

- [x] Frontend repository separated from the old NestJS monorepo structure.
- [x] React + TypeScript + Vite frontend scaffold.
- [x] Tool-choice, architecture and product documentation.
- [ ] Create and populate the separate Spring Boot backend repository.
- [ ] Connect frontend to the backend API.
- [ ] Add PostgreSQL persistence, Flyway migrations and automated tests.
- [ ] Deploy preview environments and verify end-to-end flows.
