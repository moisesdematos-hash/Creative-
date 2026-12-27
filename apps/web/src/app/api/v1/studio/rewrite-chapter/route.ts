import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

const rewriteSchema = z.object({
  mode: z.enum(["grammar", "persuasive", "simple", "bullets", "translate"]),
  targetLang: z.enum(["PT", "EN", "ES", "FR"]).optional(),
  title: z.string().trim().min(1).max(200),
  body: z.string().max(100000),
});

const MODE_INSTRUCTIONS: Record<string, string> = {
  grammar:
    "Corrige ortografia, gramática, concordância e pontuação em português mantendo o significado, o tom e a extensão original.",
  persuasive:
    "Reescreve o texto num tom mais persuasivo, envolvente e orientado a ação, preservando todos os factos sem inventar estatísticas.",
  simple:
    "Reescreve o texto de forma mais simples, clara e didática, como um bom professor explicando a um iniciante.",
  bullets:
    "Resume o texto em 5 a 8 pontos objetivos (um por linha, começando por '- '), preservando as ideias essenciais.",
  translate:
    "Traduz o texto fielmente mantendo a estrutura de parágrafos e a naturalidade do idioma de destino.",
};

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = rewriteSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { mode, targetLang, title, body } = parsed.data;
  if (!body.trim()) {
    return NextResponse.json(
      { error: "empty_body", message: "Adiciona primeiro algum texto ao capítulo." },
      { status: 400 }
    );
  }

  const { gateway, budget } = getServerAi();
  if (!budget.canSpend(0.02)) {
    return NextResponse.json(
      { error: "budget_exceeded", message: "Limite diário de IA atingido." },
      { status: 429 }
    );
  }

  const langLabel =
    targetLang === "EN"
      ? "Inglês"
      : targetLang === "ES"
        ? "Espanhol"
        : targetLang === "FR"
          ? "Francês"
          : "Português";

  const instruction =
    mode === "translate"
      ? `${MODE_INSTRUCTIONS.translate} Idioma de destino: ${langLabel}.`
      : MODE_INSTRUCTIONS[mode];

  try {
    const completion = await gateway.complete({
      tier: "reasoning",
      task: `rewrite_${mode}`,
      temperature: mode === "grammar" || mode === "translate" ? 0.2 : 0.45,
      maxOutputTokens: 4096,
      systemPrompt: `És um editor profissional do CREATIVE. ${instruction} Devolve APENAS o texto final pronto (sem comentários introdutórios, sem JSON, sem cercas markdown).`,
      userPrompt: `Capítulo: ${title}\n\nTexto:\n${body.slice(0, 12000)}`,
    });

    const text = completion.text.trim();
    if (mode === "bullets") {
      const bullets = text
        .split(/\r?\n/)
        .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
        .filter(Boolean)
        .slice(0, 10);
      return NextResponse.json({
        mode,
        text,
        bullets,
        provider: completion.provider,
        model: completion.model,
      });
    }

    return NextResponse.json({
      mode,
      text,
      provider: completion.provider,
      model: completion.model,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "rewrite_failed",
        message: err instanceof Error ? err.message : "Erro ao rever capítulo com IA.",
      },
      { status: 502 }
    );
  }
}
