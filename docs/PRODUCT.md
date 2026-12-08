# PaySplit product outline

## Problem
People who receive regular income often need to divide it manually between savings, bills, family support, and other commitments. Manual transfers are repetitive and make it difficult to see the full plan before income is spent.

## MVP journey
1. Create an account and set a preferred currency.
2. Add allocation destinations such as savings, rent and family support.
3. Assign a fixed amount or percentage of income to each destination.
4. Validate rules and preview allocations plus the unallocated balance.
5. Record a deposit in a simulated environment and create an allocation run.
6. Review the allocation and its status in transaction history.

## Core requirements
- Fixed and percentage allocation rules.
- Enable/disable, priority and destination labels.
- Preview before execution.
- No negative balances or over-allocation.
- Currency-safe arithmetic using integer minor units (kobo for NGN).
- Immutable ledger entries and idempotent deposit processing.
- Clear separation between simulated allocations and real payment transfers.

## Out of scope for the first demo
- Intercepting payroll or salary deposits.
- Holding customer funds or operating a wallet.
- Unverified bank integrations or live transfers.
- Investment, lending or yield promises.
