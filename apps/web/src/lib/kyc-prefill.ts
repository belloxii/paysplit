let pendingPrefill: { identityType: "NIN" | "BVN"; identityNumber: string } | null = null;

/** Holds identity data only in page memory while navigating from profile to KYC. */
export function setKycPrefill(identityType: "NIN" | "BVN", identityNumber: string): void {
  pendingPrefill = { identityType, identityNumber };
}

export function takeKycPrefill(): { identityType: "NIN" | "BVN"; identityNumber: string } | null {
  const value = pendingPrefill;
  pendingPrefill = null;
  return value;
}

export function clearKycPrefill(): void {
  pendingPrefill = null;
}
