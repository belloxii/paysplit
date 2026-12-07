# PaySplit

PaySplit is a salary and income allocation platform. Users define rules that divide an incoming deposit across savings goals, bills, and people they support.

> **Project status:** Initial scaffold in progress. Payment flows will begin in sandbox mode; the MVP will not claim to move real money without a licensed banking/payment partner.

## Product goals

- Configure fixed-amount and percentage allocation rules.
- Validate allocations before execution and show the remaining balance.
- Preview and record each allocation against an incoming deposit.
- Keep an auditable, idempotent transaction history.
- Integrate a payment provider in test mode before considering live funds movement.

## Planned stack

- **Web:** Next.js, React, TypeScript, Tailwind CSS
- **API:** NestJS, TypeScript
- **Data:** PostgreSQL, Prisma
- **Payments:** Paystack test environment (subject to supported product capabilities)
- **Testing:** Jest and Playwright

## Repository structure

```
apps/
  api/       NestJS REST API
  web/       Next.js application
packages/
  shared/    Shared types and validation
docs/        Product and technical documentation
```

## Local development

Prerequisites: Node.js 20+, pnpm 9+, and PostgreSQL.

Install dependencies:

```bash
pnpm install
```

Copy the environment examples, configure the database, then run the applications:

```bash
pnpm dev
```

Setup instructions will be expanded as each application is implemented.

## Safety and scope

PaySplit initially models deposits and allocation execution in a controlled environment. It does not intercept salary payments, access bank accounts, or guarantee transfers. Any real-money capability requires appropriate provider support, authorization, compliance review, and production credentials.
