import { describe, expect, it } from "vitest";
import { exportPresentationToPptxBuffer } from "./pptx.js";
import { validateProjectForExport } from "./validator.js";

const CARDS = [
  {
    id: "550e8400-e29b-41d4-a716-446655440000",
    projectId: "550e8400-e29b-41d4-a716-446655440001",
    orderIndex: 0,
    cardType: "cover" as const,
    layoutId: "hero-centered",
    semanticContent: {
      title: "Pitch CREATIVE",
      subtitle: "Imagine. Create. Transform. Publish.",
      notes: "Abrir com visão geral.",
    },
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440002",
    projectId: "550e8400-e29b-41d4-a716-446655440001",
    orderIndex: 1,
    cardType: "comparison" as const,
    layoutId: "two-column-compare",
    semanticContent: {
      title: "Comparativo",
      bullets: ["Tradicional: lento", "CREATIVE: rápido e consistente"],
    },
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  },
];

describe("export-validation & pptx", () => {
  it("validates projects before export and catches empty decks", () => {
    const ok = validateProjectForExport({
      title: "Deck OK",
      themeSlug: "corporativo",
      cards: CARDS,
    });
    expect(ok.valid).toBe(true);
    expect(ok.contrastPassed).toBe(true);

    const bad = validateProjectForExport({
      title: "",
      themeSlug: "minimalista",
      cards: [],
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(2);
  });

  it("generates a real editable PPTX buffer", async () => {
    const buf = await exportPresentationToPptxBuffer({
      title: "Pitch CREATIVE",
      themeSlug: "tecnologico",
      cards: CARDS,
    });
    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf.length).toBeGreaterThan(1000);
    // PPTX is a ZIP archive starting with PK\x03\x04
    expect(buf.subarray(0, 2).toString("ascii")).toBe("PK");
  });
});
