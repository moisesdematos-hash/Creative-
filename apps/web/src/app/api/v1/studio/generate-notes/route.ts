import type { Card } from "@creative/core-schema";
import { NextResponse } from "next/server";
import { getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const cards: Card[] = Array.isArray(body.cards) ? body.cards : [];
    const title = String(body.title ?? "Apresentação");
    const { gateway, budget } = getServerAi();

    let provider = "deterministic-local";
    let notesList: string[] | null = null;

    if (budget.canSpend(0.02) && cards.length > 0) {
      try {
        const slidesText = cards
          .map((c, i) => `Slide ${i + 1}: ${c.semanticContent.title ?? ""} | ${c.semanticContent.subtitle ?? ""}`)
          .join("\n");
        const completion = await gateway.complete({
          tier: "economy",
          task: "generate_speaker_notes",
          temperature: 0.5,
          maxOutputTokens: 1400,
          systemPrompt:
            'Escreve um guião falado natural em português (2 frases por slide). Responde APENAS com JSON válido: {"notes":["..."]}.',
          userPrompt: `Apresentação: ${title}\n${slidesText}`,
        });
        const cleaned = completion.text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
        const json = JSON.parse(cleaned) as { notes?: unknown[] };
        if (Array.isArray(json.notes)) {
          notesList = json.notes.map((n) => String(n).slice(0, 800));
          provider = completion.provider;
        }
      } catch {
        // fallback below
      }
    }

    const updatedCards = cards.map((c, idx) => ({
      ...c,
      semanticContent: {
        ...c.semanticContent,
        notes:
          notesList?.[idx] ??
          `Destaque "${c.semanticContent.title ?? `Slide ${idx + 1}`}" e conecte com o próximo ponto.`,
      },
      updatedAt: new Date().toISOString(),
    }));

    return NextResponse.json({ provider, cards: updatedCards });
  } catch {
    return NextResponse.json({ error: "notes_failed" }, { status: 400 });
  }
}
