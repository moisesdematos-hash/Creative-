import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

const workbookSchema = z.object({
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().max(400).optional(),
  body: z.string().max(100000).default(""),
  bullets: z.array(z.string().max(300)).max(12).optional(),
  kind: z.enum(["checklist", "quiz", "both"]).default("both"),
});

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = workbookSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { title, subtitle, body, bullets, kind } = parsed.data;
  const { gateway, budget } = getServerAi();

  if (!budget.canSpend(0.02)) {
    return NextResponse.json(
      { error: "budget_exceeded", message: "Limite diário de IA atingido." },
      { status: 429 }
    );
  }

  const whatToCreate =
    kind === "checklist"
      ? "uma checklist prática de 5 passos acionáveis ('[ ] ...')"
      : kind === "quiz"
        ? "3 perguntas de autoavaliação / quiz com opções A/B/C e gabarito curto no final"
        : "uma secção prática combinada com: (1) Checklist de Ação de 5 passos ('[ ] ...') e (2) 3 perguntas rápidas de reflexão/exercício";

  try {
    const completion = await gateway.complete({
      tier: "reasoning",
      task: "generate_workbook",
      temperature: 0.45,
      maxOutputTokens: 1600,
      systemPrompt: `És um designer instrucional do CREATIVE. Escreve em português claro e direto. Cria ${whatToCreate} para o final do capítulo indicado, pronto a ser colado no e-book/workbook. Não uses JSON nem cercas markdown.`,
      userPrompt: `Capítulo: ${title}${subtitle ? `\nSubtítulo: ${subtitle}` : ""}${
        bullets?.length ? `\nPontos:\n- ${bullets.join("\n- ")}` : ""
      }${body.trim() ? `\n\nResumo do texto:\n${body.trim().slice(0, 3500)}` : ""}`,
    });

    return NextResponse.json({
      content: completion.text.trim(),
      provider: completion.provider,
      model: completion.model,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "workbook_failed",
        message: err instanceof Error ? err.message : "Erro ao gerar exercícios.",
      },
      { status: 502 }
    );
  }
}
