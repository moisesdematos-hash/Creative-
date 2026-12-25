import type { Card } from "@creative/core-schema";
import { describe, expect, it } from "vitest";
import {
  applyDesignAgentInstruction,
  assertPatchWithinScope,
  ScopeViolationError,
} from "./design-agent.js";

const SAMPLE_CARDS: Card[] = [
  {
    id: "550e8400-e29b-41d4-a716-446655440001",
    projectId: "550e8400-e29b-41d4-a716-446655440000",
    orderIndex: 0,
    cardType: "cover",
    layoutId: "split-media-left",
    semanticContent: { title: "Capa Original", subtitle: "Subtítulo" },
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440002",
    projectId: "550e8400-e29b-41d4-a716-446655440000",
    orderIndex: 1,
    cardType: "content",
    layoutId: "editorial-stack",
    semanticContent: {
      title: "Conteúdo",
      bullets: [
        "Um texto bastante longo que pode ser condensado pelo agente sem perder informação essencial para leitura executiva rápida",
        "Ponto 2",
        "Ponto 3",
        "Ponto 4",
      ],
    },
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("design-agent", () => {
  it("modifies only the cover card and preserves all remaining cards", () => {
    const res = applyDesignAgentInstruction({
      instruction: "Melhora apenas a capa",
      cards: SAMPLE_CARDS,
      themeSlug: "minimalista",
      selectedCardId: SAMPLE_CARDS[1]!.id,
      currentVersion: 1,
    });

    expect(res.newVersion).toBe(2);
    expect(res.affectedCardIds).toEqual([SAMPLE_CARDS[0]!.id]);
    expect(res.cards[0]!.layoutId).toBe("hero-centered");
    expect(res.cards[1]).toEqual(SAMPLE_CARDS[1]);
  });

  it("switches theme without altering card content", () => {
    const res = applyDesignAgentInstruction({
      instruction: "Quero um estilo luxo e elegante",
      cards: SAMPLE_CARDS,
      themeSlug: "minimalista",
      currentVersion: 1,
    });

    expect(res.newThemeSlug).toBe("luxo");
    expect(res.cards[0]!.semanticContent).toEqual(SAMPLE_CARDS[0]!.semanticContent);
  });

  it("condenses text on the selected card", () => {
    const res = applyDesignAgentInstruction({
      instruction: "Reduz o texto sem perder informação importante",
      cards: SAMPLE_CARDS,
      themeSlug: "minimalista",
      selectedCardId: SAMPLE_CARDS[1]!.id,
      currentVersion: 2,
    });

    expect(res.cards[1]!.semanticContent.bullets?.length).toBeLessThanOrEqual(3);
    expect(res.cards[1]!.semanticContent.bullets![0]!.length).toBeLessThanOrEqual(72);
  });

  it("blocks out-of-scope card mutations deterministically", () => {
    const tampered = [
      SAMPLE_CARDS[0]!,
      { ...SAMPLE_CARDS[1]!, layoutId: "kpi-grid" },
    ];
    expect(() =>
      assertPatchWithinScope(SAMPLE_CARDS, tampered, new Set([SAMPLE_CARDS[0]!.id]))
    ).toThrow(ScopeViolationError);
  });
});
