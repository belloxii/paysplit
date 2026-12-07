import test from "node:test";
import assert from "node:assert/strict";
import { AllocationValidationError, previewAllocations } from "./index.js";

test("allocates fixed amounts before percentages and returns the remainder", () => {
  const result = previewAllocations(600_000_00, [
    { id: "savings", name: "Savings", method: "fixed", value: 20_000_00, priority: 1, enabled: true },
    { id: "family", name: "Family support", method: "fixed", value: 10_000_00, priority: 2, enabled: true },
    { id: "giving", name: "Giving", method: "percentage", value: 10, priority: 3, enabled: true },
  ]);

  assert.equal(result.totalAllocated, 90_000_00);
  assert.equal(result.remaining, 510_000_00);
  assert.deepEqual(result.allocations.map((item) => item.amount), [20_000_00, 10_000_00, 60_000_00]);
});

test("ignores disabled rules", () => {
  const result = previewAllocations(10_000, [
    { id: "off", name: "Disabled", method: "fixed", value: 9_000, priority: 1, enabled: false },
  ]);
  assert.equal(result.remaining, 10_000);
  assert.equal(result.allocations.length, 0);
});

test("rejects allocations that exceed the available income", () => {
  assert.throws(
    () => previewAllocations(10_000, [
      { id: "one", name: "One", method: "fixed", value: 7_000, priority: 1, enabled: true },
      { id: "two", name: "Two", method: "fixed", value: 4_000, priority: 2, enabled: true },
    ]),
    AllocationValidationError,
  );
});

test("rejects percentages above 100", () => {
  assert.throws(
    () => previewAllocations(10_000, [
      { id: "bad", name: "Bad percentage", method: "percentage", value: 101, priority: 1, enabled: true },
    ]),
    AllocationValidationError,
  );
});
