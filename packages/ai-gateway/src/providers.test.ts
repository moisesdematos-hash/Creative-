import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createConfiguredProviders,
  DailyBudgetGuard,
  GeminiProviderAdapter,
  GroqProviderAdapter,
  OpenRouterProviderAdapter,
} from "./providers.js";

describe("multi-provider adapters", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds ordered provider chain and skips providers without keys", () => {
    const providers = createConfiguredProviders({
      geminiApiKey: "test-gemini",
      openRouterApiKey: "test-or",
      providerOrder: "groq,gemini,openrouter,mock",
    });

    expect(providers.map((p) => p.name)).toEqual(["gemini", "openrouter", "mock-local"]);
  });

  it("falls back to mock-local when no real keys are provided", () => {
    const providers = createConfiguredProviders({
      providerOrder: "groq,gemini,openrouter",
    });
    expect(providers.map((p) => p.name)).toEqual(["mock-local"]);
  });

  it("calls Groq OpenAI-compatible API format", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          model: "llama-3.3-70b-versatile",
          choices: [{ message: { content: "Resposta Groq" } }],
          usage: { prompt_tokens: 10, completion_tokens: 5 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const adapter = new GroqProviderAdapter("key-123");
    const res = await adapter.complete({
      tier: "economy",
      task: "test",
      systemPrompt: "sys",
      userPrompt: "hello",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.provider).toBe("groq");
    expect(res.text).toBe("Resposta Groq");
  });

  it("calls Gemini generateContent API format", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: "Resposta Gemini" }] } }],
          usageMetadata: { promptTokenCount: 8, candidatesTokenCount: 4 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const adapter = new GeminiProviderAdapter("key-456");
    const res = await adapter.complete({
      tier: "economy",
      task: "test",
      systemPrompt: "sys",
      userPrompt: "hello",
    });

    expect(res.provider).toBe("gemini");
    expect(res.text).toBe("Resposta Gemini");
  });

  it("calls OpenRouter API format", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          model: "openrouter/auto",
          choices: [{ message: { content: "Resposta OpenRouter" } }],
          usage: { prompt_tokens: 12, completion_tokens: 6 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const adapter = new OpenRouterProviderAdapter("key-789");
    const res = await adapter.complete({
      tier: "reasoning",
      task: "test",
      systemPrompt: "sys",
      userPrompt: "hello",
    });

    expect(res.provider).toBe("openrouter");
    expect(res.text).toBe("Resposta OpenRouter");
  });

  it("enforces daily USD spend guard", () => {
    const guard = new DailyBudgetGuard(1.0);
    expect(guard.canSpend(0.6)).toBe(true);
    guard.recordSpend(0.6);
    expect(guard.canSpend(0.5)).toBe(false);
    expect(guard.getSpentUsd()).toBe(0.6);
  });
});
