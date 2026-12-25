import { describe, expect, it, vi } from "vitest";
import {
  AiGateway,
  type AiProviderAdapter,
  assertWithinBudget,
  BudgetExceededError,
  estimateJobCredits,
  MockAiProvider,
} from "./index.js";

describe("ai-gateway", () => {
  it("routes requests and caches repeated identical completions", async () => {
    const onUsage = vi.fn();
    const gw = new AiGateway({ providers: [new MockAiProvider()], onUsage });

    const req = {
      tier: "economy" as const,
      task: "intent_classification",
      systemPrompt: "Classifica o pedido.",
      userPrompt: "Cria uma apresentação sobre IA.",
    };

    const first = await gw.complete(req);
    const second = await gw.complete(req);

    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(second.estimatedCostUsd).toBe(0);
    expect(onUsage).toHaveBeenCalledTimes(2);
  });

  it("falls back to secondary provider when primary fails", async () => {
    const failingPrimary: AiProviderAdapter = {
      name: "failing-primary",
      supportedTiers: new Set(["reasoning"]),
      complete: async () => {
        throw new Error("Simulated 429 rate limit");
      },
    };

    const gw = new AiGateway({
      providers: [failingPrimary, new MockAiProvider()],
      maxRetriesPerProvider: 1,
    });

    const res = await gw.complete({
      tier: "reasoning",
      task: "editorial_rewrite",
      systemPrompt: "Reescreve.",
      userPrompt: "Transforma este relatório numa apresentação.",
    });

    expect(res.provider).toBe("mock-local");
    expect(res.model).toBe("creative-mock-reasoning-v1");
  });

  it("estimates credits and enforces hard budget caps", () => {
    const credits = estimateJobCredits({
      sectionCount: 8,
      hasAttachments: true,
      includeGeneratedImages: false,
    });
    expect(credits).toBe(13);
    expect(() => assertWithinBudget(credits, 20)).not.toThrow();
    expect(() => assertWithinBudget(credits, 10)).toThrow(BudgetExceededError);
  });
});
