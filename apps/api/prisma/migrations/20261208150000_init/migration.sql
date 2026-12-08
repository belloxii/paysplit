CREATE TABLE "AllocationRule" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "detail" TEXT NOT NULL DEFAULT '',
  "method" TEXT NOT NULL,
  "value" INTEGER NOT NULL,
  "priority" INTEGER NOT NULL DEFAULT 0,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AllocationRule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Deposit" (
  "id" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "income" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'NGN',
  "status" TEXT NOT NULL DEFAULT 'SIMULATED',
  "total" INTEGER NOT NULL,
  "remaining" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Deposit_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DepositAllocation" (
  "id" TEXT NOT NULL,
  "depositId" TEXT NOT NULL,
  "ruleId" TEXT,
  "name" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  CONSTRAINT "DepositAllocation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Deposit_reference_key" ON "Deposit"("reference");
CREATE INDEX "Deposit_createdAt_idx" ON "Deposit"("createdAt");
CREATE INDEX "AllocationRule_priority_idx" ON "AllocationRule"("priority");
ALTER TABLE "DepositAllocation" ADD CONSTRAINT "DepositAllocation_depositId_fkey"
  FOREIGN KEY ("depositId") REFERENCES "Deposit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DepositAllocation" ADD CONSTRAINT "DepositAllocation_ruleId_fkey"
  FOREIGN KEY ("ruleId") REFERENCES "AllocationRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;
