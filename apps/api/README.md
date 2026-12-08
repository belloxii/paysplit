# PaySplit API

The API runs in demo mode and records simulated deposits only.

1. Copy `.env.example` to `.env` and set `DATABASE_URL`.
2. From the repository root run `pnpm install`.
3. Run `pnpm --filter @paysplit/api prisma:migrate`.
4. Run `pnpm dev`.

## Endpoints

- `GET /api/health`
- `GET /api/rules`, `POST /api/rules`, `PATCH /api/rules/:id`, `DELETE /api/rules/:id`
- `POST /api/rules/preview` with `{ "income": 60000000 }` (NGN kobo)
- `GET /api/deposits`
- `POST /api/deposits/simulate` with `{ "income": 60000000, "reference": "demo-2026-0001" }`

All monetary values in API requests and responses are integer minor units (kobo). A simulated deposit is an auditable record, not a bank transaction or payout.
