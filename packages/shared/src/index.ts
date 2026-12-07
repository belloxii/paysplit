export type AllocationMethod = "fixed" | "percentage";

export interface AllocationRule {
  id: string;
  name: string;
  method: AllocationMethod;
  value: number;
  priority: number;
  enabled: boolean;
}

export interface AllocationLine {
  ruleId: string;
  name: string;
  amount: number;
}

export interface AllocationPreview {
  income: number;
  allocations: AllocationLine[];
  totalAllocated: number;
  remaining: number;
  currency: string;
}

export class AllocationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AllocationValidationError";
  }
}

/**
 * Calculates an allocation preview without moving money.
 * Fixed rules are applied first in ascending priority, then percentage rules
 * are calculated against the original income. Values are represented in
 * the currency's minor unit (kobo for NGN) to avoid floating point currency math.
 */
export function previewAllocations(
  income: number,
  rules: AllocationRule[],
  currency = "NGN",
): AllocationPreview {
  if (!Number.isSafeInteger(income) || income <= 0) {
    throw new AllocationValidationError("Income must be a positive integer in minor units.");
  }

  const enabledRules = rules.filter((rule) => rule.enabled);
  const ids = new Set<string>();

  for (const rule of enabledRules) {
    if (!rule.id.trim() || ids.has(rule.id)) {
      throw new AllocationValidationError("Every enabled allocation must have a unique, non-empty ID.");
    }
    ids.add(rule.id);

    if (!rule.name.trim()) {
      throw new AllocationValidationError("Every enabled allocation must have a name.");
    }
    if (!Number.isFinite(rule.value) || rule.value <= 0) {
      throw new AllocationValidationError(`Allocation "${rule.name}" must have a positive value.`);
    }
    if (!Number.isFinite(rule.priority)) {
      throw new AllocationValidationError("Allocation priority must be a finite number.");
    }
    if (rule.method === "percentage" && rule.value > 100) {
      throw new AllocationValidationError(`Percentage for "${rule.name}" cannot exceed 100%.`);
    }
    if (rule.method === "fixed" && !Number.isSafeInteger(rule.value)) {
      throw new AllocationValidationError(`Fixed allocation "${rule.name}" must use whole minor units.`);
    }
  }

  const ordered = [...enabledRules].sort((a, b) => a.priority - b.priority);
  const allocations: AllocationLine[] = [];
  let remaining = income;

  for (const rule of ordered.filter((item) => item.method === "fixed")) {
    if (rule.value > remaining) {
      throw new AllocationValidationError(`Fixed allocation "${rule.name}" exceeds the remaining income.`);
    }
    allocations.push({ ruleId: rule.id, name: rule.name, amount: rule.value });
    remaining -= rule.value;
  }

  for (const rule of ordered.filter((item) => item.method === "percentage")) {
    const amount = Math.round((income * rule.value) / 100);
    if (amount > remaining) {
      throw new AllocationValidationError(`Percentage allocation "${rule.name}" causes allocations to exceed income.`);
    }
    allocations.push({ ruleId: rule.id, name: rule.name, amount });
    remaining -= amount;
  }

  return {
    income,
    allocations,
    totalAllocated: income - remaining,
    remaining,
    currency,
  };
}
