import { AiGateway, BudgetExceededError, MockAiProvider } from "@creative/ai-gateway";
import { describe, expect, it } from "vitest";
import {
  interpretCreativePrompt,
  type OrchestratorEvent,
  runGenerationPipeline,
} from "./index.js";

describe("ai-orchestrator", () => {
  it("interprets prompts across all 5 studios", () => {
    expect(interpretCreativePrompt("Cria uma apresentação de 10 slides sobre IA").projectType).toBe("presentation");
    expect(interpretCreativePrompt("Cria uma apresentação de 10 slides sobre IA").sectionCount).toBe(10);
    expect(interpretCreativePrompt("Cria um e-book sobre empreendedorismo").projectType).toBe("document");
    expect(interpretCreativePrompt("Constrói uma landing page para o meu produto").projectType).toBe("website");
    expect(interpretCreativePrompt("Cria um carrossel para Instagram").projectType).toBe("social");
    expect(interpretCreativePrompt("Cria um fluxograma de vendas").projectType).toBe("visual");
  });

  it("runs complete generation pipeline and emits ordered events", async () => {
    const gateway = new AiGateway({ providers: [new MockAiProvider()] });
    const events: OrchestratorEvent[] = [];

    const result = await runGenerationPipeline({
      projectId: "550e8400-e29b-41d4-a716-446655440000",
      prompt: "Cria uma apresentação executiva de 5 slides sobre estratégia digital",
      gateway,
      maxAllowedCredits: 50,
      onEvent: (e) => events.push(e),
    });

    expect(result.status).toBe("completed");
    expect(result.cards).toHaveLength(5);
    expect(result.plan.recommendedThemeSlug).toBe("corporativo");
    expect(events.some((e) => e.type === "outline_ready")).toBe(true);
    expect(events.filter((e) => e.type === "card_created")).toHaveLength(5);
    expect(events.at(-1)?.type).toBe("job_completed");
  });

  it("recovers partially without losing other cards when one card fails", async () => {
    const gateway = new AiGateway({ providers: [new MockAiProvider()] });

    const result = await runGenerationPipeline({
      projectId: "550e8400-e29b-41d4-a716-446655440000",
      prompt: "Cria uma apresentação de 4 slides sobre produto",
      gateway,
      maxAllowedCredits: 50,
      failCardIndex: 2,
    });

    expect(result.status).toBe("partial");
    expect(result.cards).toHaveLength(4);
    expect(result.warnings).toHaveLength(1);
    expect(result.cards[2]?.styleOverrides).toEqual({ needsRetry: true });
    expect(result.cards[0]?.semanticContent.title).toBeTruthy();
  });

  it("enforces hard credit budget caps before generating", async () => {
    const gateway = new AiGateway({ providers: [new MockAiProvider()] });

    await expect(
      runGenerationPipeline({
        projectId: "550e8400-e29b-41d4-a716-446655440000",
        prompt: "Cria um relatório de 12 páginas sobre mercado",
        gateway,
        maxAllowedCredits: 2,
      })
    ).rejects.toThrow(BudgetExceededError);
  });
});
