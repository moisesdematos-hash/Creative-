import { createHash } from "node:crypto";

export * from "./providers.js";

export type ModelTier = "economy" | "reasoning";

export interface AiCompletionRequest {
  tier: ModelTier;
  task: string;
  systemPrompt: string;
  userPrompt: string;
  maxOutputTokens?: number;
  temperature?: number;
  cacheKey?: string;
}

export interface AiCompletionResponse {
  provider: string;
  model: string;
  text: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  cached: boolean;
  latencyMs: number;
}

export interface AiProviderAdapter {
  readonly name: string;
  readonly supportedTiers: ReadonlySet<ModelTier>;
  complete(request: AiCompletionRequest): Promise<Omit<AiCompletionResponse, "cached" | "latencyMs" | "estimatedCostUsd">>;
}

export interface AiUsageRecord {
  provider: string;
  model: string;
  task: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  cached: boolean;
  timestamp: string;
}

const TOKEN_COST_PER_1K_USD: Record<ModelTier, { input: number; output: number }> = {
  economy: { input: 0.0002, output: 0.0008 },
  reasoning: { input: 0.003, output: 0.015 },
};

export function calculateEstimatedCostUsd(
  tier: ModelTier,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = TOKEN_COST_PER_1K_USD[tier];
  const raw = (inputTokens / 1000) * pricing.input + (outputTokens / 1000) * pricing.output;
  return Number(raw.toFixed(6));
}

export function estimateJobCredits(params: {
  sectionCount: number;
  hasAttachments: boolean;
  includeGeneratedImages: boolean;
}): number {
  const base = 2;
  const perSection = Math.max(1, params.sectionCount) * 1;
  const attachmentCost = params.hasAttachments ? 3 : 0;
  const imageCost = params.includeGeneratedImages
    ? Math.ceil(params.sectionCount / 2) * 4
    : 0;
  return base + perSection + attachmentCost + imageCost;
}

export class BudgetExceededError extends Error {
  constructor(
    public readonly estimatedCredits: number,
    public readonly maxAllowedCredits: number
  ) {
    super(
      `Operação bloqueada: custo estimado (${estimatedCredits} créditos) excede o limite autorizado (${maxAllowedCredits}).`
    );
    this.name = "BudgetExceededError";
  }
}

export function assertWithinBudget(estimatedCredits: number, maxAllowedCredits: number): void {
  if (estimatedCredits > maxAllowedCredits) {
    throw new BudgetExceededError(estimatedCredits, maxAllowedCredits);
  }
}

export function computeRequestHash(request: AiCompletionRequest): string {
  const payload = JSON.stringify({
    tier: request.tier,
    task: request.task,
    systemPrompt: request.systemPrompt,
    userPrompt: request.userPrompt,
  });
  return createHash("sha256").update(payload).digest("hex");
}

export interface AiGatewayOptions {
  providers: AiProviderAdapter[];
  maxRetriesPerProvider?: number;
  cacheTtlMs?: number;
  onUsage?: (record: AiUsageRecord) => void;
}

interface CacheEntry {
  response: AiCompletionResponse;
  expiresAt: number;
}

export class AiGateway {
  private readonly providers: AiProviderAdapter[];
  private readonly maxRetries: number;
  private readonly cacheTtlMs: number;
  private readonly cache = new Map<string, CacheEntry>();
  private readonly onUsage?: (record: AiUsageRecord) => void;

  constructor(options: AiGatewayOptions) {
    if (options.providers.length === 0) {
      throw new Error("AiGateway requer pelo menos um fornecedor configurado.");
    }
    this.providers = options.providers;
    this.maxRetries = options.maxRetriesPerProvider ?? 1;
    this.cacheTtlMs = options.cacheTtlMs ?? 5 * 60 * 1000;
    this.onUsage = options.onUsage;
  }

  async complete(request: AiCompletionRequest): Promise<AiCompletionResponse> {
    const key = request.cacheKey ?? computeRequestHash(request);
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      const hit: AiCompletionResponse = {
        ...cached.response,
        cached: true,
        latencyMs: 0,
        estimatedCostUsd: 0,
      };
      this.onUsage?.({
        provider: hit.provider,
        model: hit.model,
        task: request.task,
        inputTokens: 0,
        outputTokens: 0,
        estimatedCostUsd: 0,
        cached: true,
        timestamp: new Date().toISOString(),
      });
      return hit;
    }

    const candidates = this.providers.filter((p) => p.supportedTiers.has(request.tier));
    if (candidates.length === 0) {
      throw new Error(`Nenhum fornecedor suporta o tier "${request.tier}".`);
    }

    const errors: unknown[] = [];
    for (const provider of candidates) {
      for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
        const started = Date.now();
        try {
          const res = await provider.complete(request);
          const latencyMs = Date.now() - started;
          const estimatedCostUsd = calculateEstimatedCostUsd(
            request.tier,
            res.inputTokens,
            res.outputTokens
          );
          const full: AiCompletionResponse = {
            ...res,
            cached: false,
            latencyMs,
            estimatedCostUsd,
          };

          this.cache.set(key, {
            response: full,
            expiresAt: Date.now() + this.cacheTtlMs,
          });

          this.onUsage?.({
            provider: full.provider,
            model: full.model,
            task: request.task,
            inputTokens: full.inputTokens,
            outputTokens: full.outputTokens,
            estimatedCostUsd: full.estimatedCostUsd,
            cached: false,
            timestamp: new Date().toISOString(),
          });

          return full;
        } catch (err) {
          errors.push(err);
        }
      }
    }

    throw new AggregateError(
      errors,
      `Todos os fornecedores falharam para a tarefa "${request.task}".`
    );
  }
}

/**
 * Deterministic zero-cost provider used in local development and tests.
 * No external API calls are performed.
 */
export class MockAiProvider implements AiProviderAdapter {
  readonly name = "mock-local";
  readonly supportedTiers: ReadonlySet<ModelTier> = new Set(["economy", "reasoning"]);

  async complete(request: AiCompletionRequest) {
    const inputTokens = Math.max(12, Math.ceil((request.systemPrompt.length + request.userPrompt.length) / 4));
    const text = `[mock:${request.tier}:${request.task}] ${request.userPrompt.slice(0, 180)}`;
    const outputTokens = Math.max(16, Math.ceil(text.length / 4));
    return {
      provider: this.name,
      model: request.tier === "economy" ? "creative-mock-fast-v1" : "creative-mock-reasoning-v1",
      text,
      inputTokens,
      outputTokens,
    };
  }
}
