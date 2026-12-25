import { describe, expect, it } from "vitest";
import {
  assertSufficientCredits,
  calculateCreditBalance,
  canCreateProject,
  canExportFormat,
  canUseTheme,
  createCreditEntry,
  PLAN_DEFINITIONS,
  QuotaExceededError,
  REAL_BILLING_ENABLED,
} from "./index.js";

describe("billing-core", () => {
  it("keeps real billing disabled by governance policy", () => {
    expect(REAL_BILLING_ENABLED).toBe(false);
    expect(Object.keys(PLAN_DEFINITIONS)).toEqual(["free", "pro", "business", "enterprise"]);
  });

  it("enforces project, theme and export format limits by plan", () => {
    expect(canCreateProject("free", 4)).toBe(true);
    expect(canCreateProject("free", 5)).toBe(false);
    expect(canCreateProject("business", 500)).toBe(true);

    expect(canExportFormat("free", "pdf")).toBe(true);
    expect(canExportFormat("free", "pptx")).toBe(false);
    expect(canExportFormat("pro", "pptx")).toBe(true);

    expect(canUseTheme("free", true)).toBe(false);
    expect(canUseTheme("pro", true)).toBe(true);
  });

  it("tracks credit ledger balances and blocks overspending", () => {
    const wsId = "550e8400-e29b-41d4-a716-446655440000";
    const entries = [
      createCreditEntry({ workspaceId: wsId, delta: 100, reason: "monthly_grant" }),
      createCreditEntry({ workspaceId: wsId, delta: -15, reason: "generation_job" }),
    ];

    expect(calculateCreditBalance(entries)).toBe(85);
    expect(() => assertSufficientCredits(entries, 50)).not.toThrow();
    expect(() => assertSufficientCredits(entries, 90)).toThrow(QuotaExceededError);
  });
});
