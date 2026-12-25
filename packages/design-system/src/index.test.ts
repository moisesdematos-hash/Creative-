import { themeTokensSchema } from "@creative/core-schema";
import { describe, expect, it } from "vitest";
import {
  getContrastRatio,
  getThemeBySlug,
  SYSTEM_THEMES,
  themeToCssVariables,
  validateThemeContrast,
} from "./index.js";

describe("design-system", () => {
  it("provides all 9 system themes with valid schemas", () => {
    expect(SYSTEM_THEMES).toHaveLength(9);
    for (const theme of SYSTEM_THEMES) {
      expect(themeTokensSchema.safeParse(theme.tokens).success).toBe(true);
    }
  });

  it("ensures every system theme passes WCAG AA contrast", () => {
    for (const theme of SYSTEM_THEMES) {
      const report = validateThemeContrast(theme.tokens);
      expect(report.passesWcagAA, `${theme.slug} contrast failed: ${JSON.stringify(report)}`).toBe(true);
    }
  });

  it("computes accurate contrast ratio for black on white", () => {
    expect(getContrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
  });

  it("converts tokens into CSS variables", () => {
    const vars = themeToCssVariables(getThemeBySlug("luxo").tokens);
    expect(vars["--creative-bg"]).toBe("#0B0B0F");
    expect(vars["--creative-accent"]).toBe("#D4AF37");
  });
});
