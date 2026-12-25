import { randomUUID } from "node:crypto";
import { interpretCreativePrompt } from "@creative/ai-orchestrator";
import { NextResponse } from "next/server";
import { generateServerSvgArtwork, getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (prompt.length < 3) {
      return NextResponse.json({ error: "validation_error" }, { status: 400 });
    }

    const plan = interpretCreativePrompt(prompt, {
      explicitType: body.explicitType,
    });
    const projectId = randomUUID();
    const themeSlug = typeof body.themeSlug === "string" ? body.themeSlug : plan.recommendedThemeSlug;
    const { gateway, budget } = getServerAi();

    let provider = "mock-local";
    let model = "outline-fallback";
    type GeneratedSection = {
      title?: string;
      subtitle?: string;
      bullets?: string[];
      metrics?: Array<{ label?: string; value?: string; delta?: string }>;
    };
    let generatedSections: GeneratedSection[] | null = null;

    if (budget.canSpend(0.02)) {
      try {
        const outlineSummary = plan.outline
          .map((s) => `${s.index + 1}. (${s.cardType}) ${s.title} — ${s.purpose}`)
          .join("\n");
        const completion = await gateway.complete({
          tier: "reasoning",
          task: "generate_draft_cards",
          temperature: 0.4,
          maxOutputTokens: 2048,
          systemPrompt:
            'És um diretor editorial e de design do CREATIVE. Responde APENAS com JSON válido: {"sections":[{"title":"...","subtitle":"...","bullets":["..."],"metrics":[{"label":"...","value":"...","delta":"..."}]}]}. Escreve em português claro e conciso.',
          userPrompt: `Pedido: ${prompt}\nTipo: ${plan.projectType}\nEstrutura (${plan.outline.length} secções):\n${outlineSummary}`,
        });
        provider = completion.provider;
        model = completion.model;
        const cleaned = completion.text
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/i, "")
          .trim();
        const parsedJson = JSON.parse(cleaned) as { sections?: GeneratedSection[] };
        if (Array.isArray(parsedJson.sections) && parsedJson.sections.length > 0) {
          generatedSections = parsedJson.sections;
        }
      } catch {
        // graceful fallback to structured outline
      }
    }

    const cards = plan.outline.map((item, idx) => {
      const gen = generatedSections?.[idx];
      const title = gen?.title ? String(gen.title).slice(0, 140) : item.title;
      return {
        id: randomUUID(),
        projectId,
        orderIndex: idx,
        cardType: item.cardType,
        layoutId: item.layoutId,
        semanticContent: {
          title,
          subtitle: gen?.subtitle ? String(gen.subtitle).slice(0, 240) : item.purpose,
          bullets:
            Array.isArray(gen?.bullets) && gen.bullets.length > 0
              ? gen.bullets.slice(0, 5).map((b) => String(b).slice(0, 200))
              : item.cardType === "cover" || item.cardType === "metrics"
                ? undefined
                : [`Objetivo: ${item.purpose}`, `Adaptado para: ${plan.audience}`],
          metrics:
            Array.isArray(gen?.metrics) && gen.metrics.length > 0
              ? gen.metrics.slice(0, 4).map((m) => ({
                  label: String(m.label ?? "Indicador").slice(0, 60),
                  value: String(m.value ?? "—").slice(0, 30),
                  delta: m.delta ? String(m.delta).slice(0, 30) : undefined,
                }))
              : item.cardType === "metrics"
                ? [
                    { label: "Eficiência", value: "3×", delta: "Meta" },
                    { label: "Qualidade", value: "AA", delta: "WCAG" },
                    { label: "Tempo médio", value: "<1m", delta: "Rascunho" },
                  ]
                : undefined,
        },
        styleOverrides:
          item.cardType === "cover" || idx === 0
            ? { imageUrl: generateServerSvgArtwork(title, themeSlug) }
            : {},
        schemaVersion: 1,
        updatedAt: new Date().toISOString(),
      };
    });

    return NextResponse.json({
      title: cards[0]?.semanticContent.title ?? plan.intent,
      projectType: plan.projectType,
      themeSlug,
      provider,
      model,
      dailySpentUsd: budget.getSpentUsd(),
      cards,
    });
  } catch {
    return NextResponse.json({ error: "generate_failed" }, { status: 500 });
  }
}
