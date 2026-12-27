import { randomUUID } from "node:crypto";
import type { Card } from "@creative/core-schema";
import { NextResponse } from "next/server";
import { z } from "zod";
import { generateServerSvgArtwork, getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

const funnelSchema = z.object({
  title: z.string().trim().min(1).max(200),
  themeSlug: z.string().trim().min(1).max(60).default("editorial"),
  chapters: z
    .array(
      z.object({
        title: z.string().max(200),
        subtitle: z.string().max(400).optional(),
        summary: z.string().max(600).optional(),
      })
    )
    .min(1)
    .max(20),
});

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = funnelSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { title, themeSlug, chapters } = parsed.data;
  const { gateway, budget } = getServerAi();
  const projectId = randomUUID();

  let landingCards: Card[] = [
    {
      id: randomUUID(),
      projectId,
      orderIndex: 0,
      cardType: "cover" as const,
      layoutId: "hero-centered",
      semanticContent: {
        title,
        subtitle: "Guia prático completo para dominar o tema passo a passo.",
      },
      styleOverrides: { imageUrl: generateServerSvgArtwork(title, themeSlug) },
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    },
    {
      id: randomUUID(),
      projectId,
      orderIndex: 1,
      cardType: "content" as const,
      layoutId: "two-column-compare",
      semanticContent: {
        title: "O que vais aprender neste e-book",
        subtitle: `${chapters.length} capítulos diretos e aplicáveis.`,
        bullets: chapters.slice(0, 6).map((c) => c.title),
      },
      styleOverrides: {},
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    },
    {
      id: randomUUID(),
      projectId,
      orderIndex: 2,
      cardType: "cta" as const,
      layoutId: "hero-centered",
      semanticContent: {
        title: "Garante o teu acesso agora",
        subtitle: "Começa a aplicar hoje mesmo com leitura imediata.",
      },
      styleOverrides: {},
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    },
  ];

  let carouselCards: Card[] = [
    {
      id: randomUUID(),
      projectId,
      orderIndex: 0,
      cardType: "cover" as const,
      layoutId: "hero-centered",
      semanticContent: {
        title,
        subtitle: "Arrasta para o lado e descobre os pontos-chave →",
      },
      styleOverrides: { imageUrl: generateServerSvgArtwork(title, themeSlug) },
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    },
    ...chapters.slice(0, 5).map((ch, idx) => ({
      id: randomUUID(),
      projectId,
      orderIndex: idx + 1,
      cardType: "content" as const,
      layoutId: "editorial-stack",
      semanticContent: {
        title: `${idx + 1}. ${ch.title}`,
        subtitle: ch.subtitle ?? "Ideia-chave",
        body: ch.summary ?? "",
      },
      styleOverrides: {},
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    })),
    {
      id: randomUUID(),
      projectId,
      orderIndex: Math.min(chapters.length, 5) + 1,
      cardType: "cta" as const,
      layoutId: "hero-centered",
      semanticContent: {
        title: "Queres o e-book completo?",
        subtitle: "Guarda este post e comenta EU QUERO para receber o guia.",
      },
      styleOverrides: {},
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    },
  ];

  let provider = "deterministic-local";
  let model = "funnel-template";

  if (budget.canSpend(0.02)) {
    try {
      const chList = chapters
        .map((c, i) => `${i + 1}. ${c.title}${c.subtitle ? ` — ${c.subtitle}` : ""}`)
        .join("\n");
      const completion = await gateway.complete({
        tier: "reasoning",
        task: "generate_funnel",
        temperature: 0.55,
        maxOutputTokens: 2500,
        systemPrompt:
          'És um copywriter e estratega de lançamentos do CREATIVE. A partir do e-book indicado, responde APENAS com JSON válido (sem markdown): {"landing":[{"title":"...","subtitle":"...","body":"...","bullets":["..."]}],"carousel":[{"title":"...","subtitle":"...","body":"..."}]}. Cria 4 blocos para "landing" (Hero, Problema/Benefícios, Conteúdo dos Capítulos, CTA final) e exatamente 7 slides para "carousel" (Capa gancho, 5 lições rápidas, CTA final). Escreve em português claro e persuasivo sem inventar estatísticas falsas.',
        userPrompt: `E-book: ${title}\nCapítulos:\n${chList}`,
      });

      const cleaned = completion.text
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const json = JSON.parse(cleaned) as {
        landing?: Array<{ title?: string; subtitle?: string; body?: string; bullets?: string[] }>;
        carousel?: Array<{ title?: string; subtitle?: string; body?: string }>;
      };

      if (Array.isArray(json.landing) && json.landing.length > 0) {
        provider = completion.provider;
        model = completion.model;
        const lpId = randomUUID();
        landingCards = json.landing.slice(0, 6).map((b, idx) => ({
          id: randomUUID(),
          projectId: lpId,
          orderIndex: idx,
          cardType: (idx === 0 ? "cover" : idx === json.landing!.length - 1 ? "cta" : "content") as
            | "cover"
            | "cta"
            | "content",
          layoutId: idx === 0 || idx === json.landing!.length - 1 ? "hero-centered" : "editorial-stack",
          semanticContent: {
            title: String(b.title ?? title).slice(0, 140),
            subtitle: b.subtitle ? String(b.subtitle).slice(0, 260) : undefined,
            body: b.body ? String(b.body).slice(0, 4000) : undefined,
            bullets: Array.isArray(b.bullets) ? b.bullets.slice(0, 6).map(String) : undefined,
          },
          styleOverrides:
            idx === 0 ? { imageUrl: generateServerSvgArtwork(title, themeSlug) } : {},
          schemaVersion: 1,
          updatedAt: new Date().toISOString(),
        }));
      }

      if (Array.isArray(json.carousel) && json.carousel.length > 0) {
        const cId = randomUUID();
        carouselCards = json.carousel.slice(0, 7).map((s, idx) => ({
          id: randomUUID(),
          projectId: cId,
          orderIndex: idx,
          cardType: (idx === 0 ? "cover" : idx === json.carousel!.length - 1 ? "cta" : "content") as
            | "cover"
            | "cta"
            | "content",
          layoutId: idx === 0 || idx === json.carousel!.length - 1 ? "hero-centered" : "editorial-stack",
          semanticContent: {
            title: String(s.title ?? `Slide ${idx + 1}`).slice(0, 140),
            subtitle: s.subtitle ? String(s.subtitle).slice(0, 240) : undefined,
            body: s.body ? String(s.body).slice(0, 1200) : undefined,
          },
          styleOverrides:
            idx === 0 ? { imageUrl: generateServerSvgArtwork(title, themeSlug) } : {},
          schemaVersion: 1,
          updatedAt: new Date().toISOString(),
        }));
      }
    } catch {
      // Fallback templates above already populated
    }
  }

  return NextResponse.json({
    landingCards,
    carouselCards,
    provider,
    model,
  });
}
