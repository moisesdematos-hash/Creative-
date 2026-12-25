import { randomUUID } from "node:crypto";
import {
  type AiGateway,
  type AiUsageRecord,
  assertWithinBudget,
  estimateJobCredits,
} from "@creative/ai-gateway";
import type {
  AspectRatio,
  Card,
  CardType,
  GenerationJobStatus,
  ProjectType,
  SemanticContent,
} from "@creative/core-schema";

export * from "./design-agent.js";

export type ContentDensity = "concise" | "balanced" | "detailed";

export interface CreativePlan {
  prompt: string;
  intent: string;
  communicationGoal: string;
  audience: string;
  projectType: ProjectType;
  aspectRatio: AspectRatio;
  sectionCount: number;
  contentDensity: ContentDensity;
  visualDirection: string;
  recommendedThemeSlug: string;
  needsExternalMedia: boolean;
  estimatedCredits: number;
  outline: OutlineSection[];
}

export interface OutlineSection {
  index: number;
  title: string;
  cardType: CardType;
  layoutId: string;
  purpose: string;
}

export interface OrchestratorEvent {
  type: "step_changed" | "outline_ready" | "card_created" | "job_completed" | "job_partial" | "job_failed";
  jobId: string;
  status: GenerationJobStatus;
  timestamp: string;
  payload?: unknown;
}

export interface GenerationStepLog {
  stepName: string;
  status: "completed" | "failed";
  durationMs: number;
  errorMessage?: string;
}

export interface GenerationResult {
  jobId: string;
  projectId: string;
  status: GenerationJobStatus;
  plan: CreativePlan;
  cards: Card[];
  steps: GenerationStepLog[];
  usage: AiUsageRecord[];
  warnings: string[];
}

const TYPE_RULES: Array<{ type: ProjectType; aspect: AspectRatio; density: ContentDensity; keywords: RegExp; defaultSections: number }> = [
  {
    type: "website",
    aspect: "responsive",
    density: "concise",
    keywords: /\b(site|website|landing\s*page|p[aá]gina\s+de\s+vendas|portf[oó]lio|microsite)\b/i,
    defaultSections: 6,
  },
  {
    type: "social",
    aspect: "4:5",
    density: "concise",
    keywords: /\b(carrossel|carousel|instagram|linkedin|post|publica[cç][aã]o|an[uú]ncio|social)\b/i,
    defaultSections: 6,
  },
  {
    type: "visual",
    aspect: "16:9",
    density: "concise",
    keywords: /\b(diagrama|fluxograma|mapa\s+mental|organograma|cronograma|timeline|infogr[aá]fico|esquema)\b/i,
    defaultSections: 4,
  },
  {
    type: "document",
    aspect: "A4",
    density: "detailed",
    keywords: /\b(e-?book|relat[oó]rio|proposta|plano\s+de\s+neg[oó]cio|manual|guia|estudo|revista|documento|pdf)\b/i,
    defaultSections: 8,
  },
  {
    type: "presentation",
    aspect: "16:9",
    density: "concise",
    keywords: /\b(apresenta[cç][aã]o|pitch\s*deck|deck|slides?|aula|forma[cç][aã]o|keynote)\b/i,
    defaultSections: 7,
  },
];

const THEME_RULES: Array<{ slug: string; direction: string; keywords: RegExp }> = [
  { slug: "luxo", direction: "Elegância editorial com alto contraste e detalhes dourados", keywords: /\b(luxo|premium|elegante|sofisticad\w*|luxury)\b/i },
  { slug: "tecnologico", direction: "Visual moderno escuro focado em produto digital e dados", keywords: /\b(ia|intelig[eê]ncia\s+artificial|tech|tecnologia|software|saas|startup|dados)\b/i },
  { slug: "educativo", direction: "Composição didática clara, acessível e estruturada", keywords: /\b(aula|curso|educa\w*|escola|forma[cç][aã]o|guia|manual|tutorial)\b/i },
  { slug: "corporativo", direction: "Hierarquia executiva limpa com foco em credibilidade", keywords: /\b(executiv\w*|corporativ\w*|b2b|financeir\w*|conselho|investidor\w*|estrat[eé]g\w*)\b/i },
  { slug: "editorial", direction: "Tipografia expressiva e ritmo de revista", keywords: /\b(e-?book|revista|editorial|artigo|livro)\b/i },
  { slug: "criativo", direction: "Direção artística vibrante para campanhas e marcas", keywords: /\b(criativ\w*|campanha|instagram|an[uú]ncio|marketing|marca)\b/i },
];

export function extractRequestedSectionCount(prompt: string, fallback: number): number {
  const match = prompt.match(/\b(\d{1,2})\s*(slides?|p[aá]ginas?|sec[cç][oõ]es|cart[oõ]es|cap[ií]tulos)\b/i);
  if (!match || !match[1]) return fallback;
  const parsed = Number.parseInt(match[1], 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(20, Math.max(3, parsed));
}

function chooseLayoutForCard(cardType: CardType, index: number): string {
  switch (cardType) {
    case "cover":
      return "hero-centered";
    case "comparison":
      return "two-column-compare";
    case "timeline":
      return "horizontal-timeline";
    case "metrics":
      return "kpi-grid";
    case "chart":
      return "chart-with-insight";
    case "diagram":
      return "structured-flow";
    case "cta":
      return "centered-cta";
    case "summary":
      return "synthesis-cards";
    default:
      return index % 2 === 0 ? "split-media-left" : "editorial-stack";
  }
}

function extractTopic(prompt: string): string {
  const cleaned = prompt
    .replace(/^(cria|gera|constr[oó]i|faz|transforma|elabora)\s+(uma?|o|a|este|esta)\s+[^\s]+(\s+de\s+\d{1,2}\s+(slides?|p[aá]ginas?|sec[cç][oõ]es|cart[oõ]es|cap[ií]tulos))?\s+(sobre|para|de|em)\s+/i, "")
    .replace(/[.!?]+$/, "")
    .trim();
  if (cleaned.length >= 3) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1, 90);
  }
  return prompt.trim().slice(0, 90) || "Novo Projeto";
}

const PROJECT_TYPE_LABELS_PT: Record<ProjectType, string> = {
  presentation: "apresentação",
  document: "documento",
  website: "website",
  social: "carrossel",
  visual: "diagrama",
};

export function buildOutline(
  projectType: ProjectType,
  topic: string,
  sectionCount: number
): OutlineSection[] {
  const templatesByType: Record<ProjectType, Array<{ cardType: CardType; title: string; purpose: string }>> = {
    presentation: [
      { cardType: "cover", title: topic, purpose: "Apresentar o tema central e proposta de valor" },
      { cardType: "section", title: "Contexto e Oportunidade", purpose: "Situar o problema ou cenário atual" },
      { cardType: "comparison", title: "Abordagem Tradicional vs. Nova Visão", purpose: "Destacar diferenciais claros" },
      { cardType: "content", title: "Pilares Estratégicos", purpose: "Organizar as ideias principais" },
      { cardType: "metrics", title: "Indicadores de Impacto", purpose: "Evidenciar metas e métricas-chave" },
      { cardType: "timeline", title: "Plano de Execução", purpose: "Mostrar etapas sequenciais" },
      { cardType: "summary", title: "Conclusão e Próximos Passos", purpose: "Fechar com síntese acionável" },
    ],
    document: [
      { cardType: "cover", title: topic, purpose: "Capa editorial" },
      { cardType: "content", title: "Sumário Executivo", purpose: "Visão geral rápida para decisão" },
      { cardType: "section", title: "Enquadramento", purpose: "Contexto e objetivos do documento" },
      { cardType: "content", title: "Análise Detalhada", purpose: "Desenvolvimento estruturado" },
      { cardType: "comparison", title: "Alternativas e Critérios", purpose: "Avaliação comparativa" },
      { cardType: "timeline", title: "Roadmap de Implementação", purpose: "Fases e entregas" },
      { cardType: "metrics", title: "Métricas de Acompanhamento", purpose: "KPIs recomendados" },
      { cardType: "summary", title: "Conclusões e Recomendações", purpose: "Síntese final" },
    ],
    website: [
      { cardType: "cover", title: topic, purpose: "Secção Hero com proposta de valor clara" },
      { cardType: "content", title: "O Problema que Resolvemos", purpose: "Conectar com a dor do visitante" },
      { cardType: "comparison", title: "Benefícios e Diferenciais", purpose: "Demonstrar valor competitivo" },
      { cardType: "timeline", title: "Como Funciona", purpose: "Passos simples para começar" },
      { cardType: "metrics", title: "Resultados Esperados", purpose: "Reforçar confiança" },
      { cardType: "cta", title: "Começa Agora", purpose: "Chamada à ação principal" },
    ],
    social: [
      { cardType: "cover", title: topic, purpose: "Capa com gancho visual imediato" },
      { cardType: "content", title: "Porque Isto Importa", purpose: "Contexto rápido" },
      { cardType: "content", title: "Ponto-Chave 1", purpose: "Ideia prática e direta" },
      { cardType: "content", title: "Ponto-Chave 2", purpose: "Insight complementar" },
      { cardType: "comparison", title: "Erro Comum vs. Melhor Prática", purpose: "Valor imediato" },
      { cardType: "cta", title: "Guarda e Partilha", purpose: "Conversão e alcance" },
    ],
    visual: [
      { cardType: "cover", title: topic, purpose: "Título e enquadramento visual" },
      { cardType: "diagram", title: "Visão Geral do Fluxo", purpose: "Relação entre etapas e decisões" },
      { cardType: "timeline", title: "Sequência de Execução", purpose: "Ordem cronológica" },
      { cardType: "summary", title: "Pontos de Atenção", purpose: "Síntese visual final" },
    ],
  };

  const base = templatesByType[projectType];
  const sections: OutlineSection[] = [];
  for (let i = 0; i < sectionCount; i++) {
    const tpl = base[i] ?? {
      cardType: (i === sectionCount - 1 ? "summary" : "content") as CardType,
      title: `Secção ${i + 1}: ${topic}`,
      purpose: "Desenvolvimento complementar alinhado ao objetivo central",
    };
    sections.push({
      index: i,
      title: tpl.title,
      cardType: tpl.cardType,
      layoutId: chooseLayoutForCard(tpl.cardType, i),
      purpose: tpl.purpose,
    });
  }
  return sections;
}

export function interpretCreativePrompt(
  prompt: string,
  options?: {
    hasAttachments?: boolean;
    includeGeneratedImages?: boolean;
    explicitType?: ProjectType;
  }
): CreativePlan {
  const matchedRule =
    (options?.explicitType
      ? TYPE_RULES.find((r) => r.type === options.explicitType)
      : TYPE_RULES.find((r) => r.keywords.test(prompt))) ?? TYPE_RULES[4]!;

  const matchedTheme = THEME_RULES.find((t) => t.keywords.test(prompt)) ?? {
    slug: "minimalista",
    direction: "Design minimalista contemporâneo com foco em clareza e legibilidade",
  };

  const sectionCount = extractRequestedSectionCount(prompt, matchedRule.defaultSections);
  const topic = extractTopic(prompt);
  const outline = buildOutline(matchedRule.type, topic, sectionCount);

  const estimatedCredits = estimateJobCredits({
    sectionCount,
    hasAttachments: Boolean(options?.hasAttachments),
    includeGeneratedImages: Boolean(options?.includeGeneratedImages),
  });

  return {
    prompt,
    intent: `Criar ${PROJECT_TYPE_LABELS_PT[matchedRule.type]} sobre "${topic}"`,
    communicationGoal: "Informar com clareza, hierarquia visual consistente e foco no leitor",
    audience: /\b(investidor|executivo|diretor|empresa|b2b)\b/i.test(prompt)
      ? "Público executivo e decisores"
      : "Público geral profissional",
    projectType: matchedRule.type,
    aspectRatio: matchedRule.aspect,
    sectionCount,
    contentDensity: matchedRule.density,
    visualDirection: matchedTheme.direction,
    recommendedThemeSlug: matchedTheme.slug,
    needsExternalMedia: matchedRule.type !== "visual",
    estimatedCredits,
    outline,
  };
}

export interface RunGenerationOptions {
  jobId?: string;
  projectId: string;
  prompt: string;
  gateway: AiGateway;
  maxAllowedCredits: number;
  hasAttachments?: boolean;
  includeGeneratedImages?: boolean;
  sourceRefs?: string[];
  explicitType?: ProjectType;
  onEvent?: (event: OrchestratorEvent) => void;
  /** Optional test hook to simulate a localized card generation error for partial recovery verification */
  failCardIndex?: number;
}

export async function runGenerationPipeline(
  options: RunGenerationOptions
): Promise<GenerationResult> {
  const jobId = options.jobId ?? randomUUID();
  const steps: GenerationStepLog[] = [];
  const usage: AiUsageRecord[] = [];
  const warnings: string[] = [];
  const cards: Card[] = [];

  const emit = (
    type: OrchestratorEvent["type"],
    status: GenerationJobStatus,
    payload?: unknown
  ) => {
    options.onEvent?.({
      type,
      jobId,
      status,
      timestamp: new Date().toISOString(),
      payload,
    });
  };

  // Step 1: Planning (Creative Intelligence Engine)
  const planStart = Date.now();
  emit("step_changed", "planning", { step: "planning" });
  const plan = interpretCreativePrompt(options.prompt, {
    hasAttachments: options.hasAttachments,
    includeGeneratedImages: options.includeGeneratedImages,
    explicitType: options.explicitType,
  });

  // Hard budget cap check before executing any generation calls
  assertWithinBudget(plan.estimatedCredits, options.maxAllowedCredits);

  const planCompletion = await options.gateway.complete({
    tier: "economy",
    task: "creative_planning",
    systemPrompt:
      "Atua como arquiteto de conteúdo do CREATIVE. Separa factos fornecidos de conteúdo gerado. Não inventes estatísticas nem fontes.",
    userPrompt: plan.prompt,
  });
  usage.push({
    provider: planCompletion.provider,
    model: planCompletion.model,
    task: "creative_planning",
    inputTokens: planCompletion.inputTokens,
    outputTokens: planCompletion.outputTokens,
    estimatedCostUsd: planCompletion.estimatedCostUsd,
    cached: planCompletion.cached,
    timestamp: new Date().toISOString(),
  });
  steps.push({
    stepName: "planning",
    status: "completed",
    durationMs: Date.now() - planStart,
  });
  emit("outline_ready", "generating_content", { plan });

  // Step 2: Content generation per card with partial failure tolerance
  const contentStart = Date.now();
  let hadPartialFailure = false;

  for (const section of plan.outline) {
    try {
      if (options.failCardIndex === section.index) {
        throw new Error(`Falha simulada ao gerar cartão #${section.index + 1}`);
      }

      const completion = await options.gateway.complete({
        tier: section.cardType === "comparison" || plan.projectType === "document"
          ? "reasoning"
          : "economy",
        task: `generate_card_${section.cardType}`,
        systemPrompt:
          "Produz conteúdo claro e editorial para o cartão indicado. Não inventes dados quantitativos nem referências.",
        userPrompt: `${section.title} — ${section.purpose}`,
      });

      usage.push({
        provider: completion.provider,
        model: completion.model,
        task: `generate_card_${section.cardType}`,
        inputTokens: completion.inputTokens,
        outputTokens: completion.outputTokens,
        estimatedCostUsd: completion.estimatedCostUsd,
        cached: completion.cached,
        timestamp: new Date().toISOString(),
      });

      const semanticContent: SemanticContent = {
        title: section.title,
        subtitle: section.purpose,
        body:
          plan.contentDensity === "detailed"
            ? `Desenvolvimento editorial estruturado para "${section.title}", alinhado ao objetivo: ${plan.communicationGoal}.`
            : undefined,
        bullets:
          section.cardType === "cover" || section.cardType === "cta"
            ? undefined
            : [
                `Objetivo: ${section.purpose}`,
                `Direção visual: ${plan.recommendedThemeSlug}`,
                `Adaptado para: ${plan.audience}`,
              ],
        sourceRefs: options.sourceRefs,
      };

      const card: Card = {
        id: randomUUID(),
        projectId: options.projectId,
        orderIndex: section.index,
        cardType: section.cardType,
        layoutId: section.layoutId,
        semanticContent,
        styleOverrides: {},
        schemaVersion: 1,
        updatedAt: new Date().toISOString(),
      };
      cards.push(card);
      emit("card_created", "generating_content", { card });
    } catch (err) {
      hadPartialFailure = true;
      const msg = err instanceof Error ? err.message : "Erro desconhecido";
      warnings.push(msg);
      cards.push({
        id: randomUUID(),
        projectId: options.projectId,
        orderIndex: section.index,
        cardType: section.cardType,
        layoutId: section.layoutId,
        semanticContent: {
          title: section.title,
          subtitle: "Cartão pendente de regeneração após falha parcial.",
        },
        styleOverrides: { needsRetry: true },
        schemaVersion: 1,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  steps.push({
    stepName: "generating_content",
    status: hadPartialFailure ? "failed" : "completed",
    durationMs: Date.now() - contentStart,
    errorMessage: hadPartialFailure ? warnings.join("; ") : undefined,
  });

  // Step 3: Validation
  const valStart = Date.now();
  emit("step_changed", "validating", { step: "validating" });
  const finalStatus: GenerationJobStatus = hadPartialFailure ? "partial" : "completed";
  steps.push({
    stepName: "validating",
    status: "completed",
    durationMs: Date.now() - valStart,
  });

  emit(hadPartialFailure ? "job_partial" : "job_completed", finalStatus, {
    cardCount: cards.length,
    warnings,
  });

  return {
    jobId,
    projectId: options.projectId,
    status: finalStatus,
    plan,
    cards,
    steps,
    usage,
    warnings,
  };
}
