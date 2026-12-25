import { describe, expect, it } from "vitest";
import {
  addCard,
  applyThemeToCards,
  duplicateCard,
  normalizeChartSeries,
  removeCard,
  reorderCards,
  selectBestLayout,
  switchCardLayout,
  updateCardContent,
} from "./index.js";

const PROJECT_ID = "550e8400-e29b-41d4-a716-446655440000";

describe("card-engine", () => {
  it("selects intelligent layouts based on semantic content type", () => {
    expect(selectBestLayout("comparison", {})).toBe("two-column-compare");
    expect(selectBestLayout("timeline", {})).toBe("horizontal-timeline");
    expect(selectBestLayout("chart", {})).toBe("chart-with-insight");
    expect(selectBestLayout("content", { metrics: [{ label: "A", value: "1" }, { label: "B", value: "2" }] })).toBe("kpi-grid");
    expect(selectBestLayout("cover", {})).toBe("hero-centered");
  });

  it("supports non-destructive card CRUD, reorder and theme switching", () => {
    let cards = addCard([], {
      projectId: PROJECT_ID,
      cardType: "cover",
      semanticContent: { title: "Capa", subtitle: "Subtítulo" },
    });
    cards = addCard(cards, {
      projectId: PROJECT_ID,
      cardType: "comparison",
      semanticContent: { title: "Comparação" },
    });
    expect(cards).toHaveLength(2);

    const dup = duplicateCard(cards, cards[0]!.id);
    expect(dup).toHaveLength(3);
    expect(dup[1]!.id).not.toBe(dup[0]!.id);

    const reordered = reorderCards(dup, 2, 0);
    expect(reordered[0]!.semanticContent.title).toBe("Comparação");
    expect(reordered.map((c) => c.orderIndex)).toEqual([0, 1, 2]);

    const updated = updateCardContent(reordered, reordered[0]!.id, {
      subtitle: "Atualizado",
    });
    expect(updated[0]!.semanticContent.subtitle).toBe("Atualizado");

    const switched = switchCardLayout(updated, updated[0]!.id, "editorial-stack");
    expect(switched[0]!.layoutId).toBe("editorial-stack");
    expect(switched[0]!.semanticContent.title).toBe("Comparação");

    const themed = applyThemeToCards(switched, "tecnologico");
    expect(themed.cssVariables["--creative-bg"]).toBe("#090D16");
    expect(themed.cards[0]!.semanticContent.subtitle).toBe("Atualizado");

    const removed = removeCard(switched, switched[1]!.id);
    expect(removed).toHaveLength(2);
    expect(removed.map((c) => c.orderIndex)).toEqual([0, 1]);
  });

  it("normalizes chart data without modifying source values", () => {
    const normalized = normalizeChartSeries([
      { label: "Q1", value: 25 },
      { label: "Q2", value: 75 },
    ]);
    expect(normalized[0]!.value).toBe(25);
    expect(normalized[1]!.percentageOfMax).toBe(100);
    expect(normalized[0]!.sharePercent).toBe(25);
    expect(normalized[1]!.sharePercent).toBe(75);
  });
});
