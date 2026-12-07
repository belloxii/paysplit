# PaySplit product outline

## Problem
People who receive regular income often need to divide it manually between savings, bills, family support, and other commitments. Manual transfers are repetitive and make it difficult to see the full plan before income is spent.

## MVP user journey
1. A user creates an account and sets a preferred currency.
2. The user adds allocation destinations (for example, savings, rent, family support).
3. Each destination receives a fixed amount or a percentage of an income deposit.
4. PaySplit validates the rules and previews every amount plus the unallocated balance.
5. A deposit is recorded in a sandbox/demo environment and an allocation run is created.
6. The user reviews the allocation and its status in transaction history.

## Core requirements
- Fixed and percentage allocation rules.
- Enable/disable, priority, and destination labels.
- Preview before execution.
- No negative balances or over-allocation.
- Currency-safe arithmetic using integer minor units.
- Immutable ledger entries and idempotent deposit processing.
- Clear separation between simulated allocations and real payment transfers.

## Out of scope for the first demo
- Intercepting payroll or salary deposits.
- Holding customer funds or operating a wallet.
- Unverified bank integrations or live transfers.
- Investment, lending, or yield promises.

## Acceptance criteria
- Given a deposit and valid rules, the preview sums allocated amounts and remaining balance exactly to the deposit.
- Invalid or excessive rules are rejected with actionable errors.
- Replaying the same deposit event does not create duplicate allocation runs.
- A user can inspect the rule configuration and allocation history.
