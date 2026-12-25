import {
  type AiCompletionRequest,
  type AiProviderAdapter,
  MockAiProvider,
  type ModelTier,
} from "./index.js";

const DEFAULT_TIMEOUT_MS = 25_000;

interface OpenAiCompatChatResponse {
  choices?: Array<{ message?: { content?: string } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  model?: string;
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export class GroqProviderAdapter implements AiProviderAdapter {
  readonly name = "groq";
  readonly supportedTiers: ReadonlySet<ModelTier> = new Set(["economy", "reasoning"]);

  constructor(
    private readonly apiKey: string,
    private readonly model = "llama-3.3-70b-versatile"
  ) {}

  async complete(request: AiCompletionRequest) {
    const res = await fetchWithTimeout("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: request.temperature ?? 0.4,
        max_tokens: request.maxOutputTokens ?? 1024,
        messages: [
          { role: "system", content: request.systemPrompt },
          { role: "user", content: request.userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Groq HTTP ${res.status}`);
    }

    const data = (await res.json()) as OpenAiCompatChatResponse;
    const text = data.choices?.[0]?.message?.content ?? "";
    if (!text) {
      throw new Error("Groq devolveu resposta vazia.");
    }

    return {
      provider: this.name,
      model: data.model ?? this.model,
      text,
      inputTokens: data.usage?.prompt_tokens ?? Math.ceil(request.userPrompt.length / 4),
      outputTokens: data.usage?.completion_tokens ?? Math.ceil(text.length / 4),
    };
  }
}

export class GeminiProviderAdapter implements AiProviderAdapter {
  readonly name = "gemini";
  readonly supportedTiers: ReadonlySet<ModelTier> = new Set(["economy", "reasoning"]);

  constructor(
    private readonly apiKey: string,
    private readonly model = "gemini-2.5-flash"
  ) {}

  async complete(request: AiCompletionRequest) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.model
    )}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

    const res = await fetchWithTimeout(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: request.systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: request.userPrompt }],
          },
        ],
        generationConfig: {
          temperature: request.temperature ?? 0.4,
          maxOutputTokens: request.maxOutputTokens ?? 1024,
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const data = (await res.json()) as GeminiGenerateResponse;
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!text) {
      throw new Error("Gemini devolveu resposta vazia.");
    }

    return {
      provider: this.name,
      model: this.model,
      text,
      inputTokens: data.usageMetadata?.promptTokenCount ?? Math.ceil(request.userPrompt.length / 4),
      outputTokens: data.usageMetadata?.candidatesTokenCount ?? Math.ceil(text.length / 4),
    };
  }
}

export class OpenRouterProviderAdapter implements AiProviderAdapter {
  readonly name = "openrouter";
  readonly supportedTiers: ReadonlySet<ModelTier> = new Set(["economy", "reasoning"]);

  constructor(
    private readonly apiKey: string,
    private readonly model = "openrouter/auto"
  ) {}

  async complete(request: AiCompletionRequest) {
    const res = await fetchWithTimeout("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
        "X-Title": "CREATIVE Platform",
      },
      body: JSON.stringify({
        model: this.model,
        temperature: request.temperature ?? 0.4,
        max_tokens: request.maxOutputTokens ?? 1024,
        messages: [
          { role: "system", content: request.systemPrompt },
          { role: "user", content: request.userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenRouter HTTP ${res.status}`);
    }

    const data = (await res.json()) as OpenAiCompatChatResponse;
    const text = data.choices?.[0]?.message?.content ?? "";
    if (!text) {
      throw new Error("OpenRouter devolveu resposta vazia.");
    }

    return {
      provider: this.name,
      model: data.model ?? this.model,
      text,
      inputTokens: data.usage?.prompt_tokens ?? Math.ceil(request.userPrompt.length / 4),
      outputTokens: data.usage?.completion_tokens ?? Math.ceil(text.length / 4),
    };
  }
}

export interface ProviderConfigInput {
  groqApiKey?: string;
  groqModel?: string;
  geminiApiKey?: string;
  geminiModel?: string;
  openRouterApiKey?: string;
  openRouterModel?: string;
  providerOrder?: string;
}

export function createConfiguredProviders(config: ProviderConfigInput): AiProviderAdapter[] {
  const order = (config.providerOrder ?? "groq,gemini,openrouter,mock")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const providers: AiProviderAdapter[] = [];

  for (const name of order) {
    if (name === "groq" && config.groqApiKey) {
      providers.push(new GroqProviderAdapter(config.groqApiKey, config.groqModel));
    } else if (name === "gemini" && config.geminiApiKey) {
      providers.push(new GeminiProviderAdapter(config.geminiApiKey, config.geminiModel));
    } else if (name === "openrouter" && config.openRouterApiKey) {
      providers.push(
        new OpenRouterProviderAdapter(config.openRouterApiKey, config.openRouterModel)
      );
    } else if (name === "mock") {
      providers.push(new MockAiProvider());
    }
  }

  if (providers.length === 0) {
    providers.push(new MockAiProvider());
  }

  return providers;
}

export class DailyBudgetGuard {
  private dayKey = new Date().toISOString().slice(0, 10);
  private spentUsd = 0;

  constructor(private readonly maxDailyUsd: number) {}

  private rotateIfNewDay() {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== this.dayKey) {
      this.dayKey = today;
      this.spentUsd = 0;
    }
  }

  canSpend(additionalUsd = 0): boolean {
    this.rotateIfNewDay();
    return this.spentUsd + additionalUsd <= this.maxDailyUsd;
  }

  recordSpend(costUsd: number): void {
    this.rotateIfNewDay();
    this.spentUsd += Math.max(0, costUsd);
  }

  getSpentUsd(): number {
    this.rotateIfNewDay();
    return Number(this.spentUsd.toFixed(6));
  }
}
