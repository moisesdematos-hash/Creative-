import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

const expandSchema = z.object({
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().max(400).optional(),
  existingBody: z.string().max(100000).default(""),
  bullets: z.array(z.string().max(300)).max(12).optional(),
  wordsToAdd: z.number().int().min(300).max(2000).default(1000),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = expandSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "validation_error", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { title, subtitle, existingBody, bullets, wordsToAdd } = parsed.data;
  const { gateway, budget } = getServerAi();

  if (!budget.canSpend(0.02)) {
    return NextResponse.json(
      { error: "budget_exceeded", message: "Limite diário de IA atingido." },
      { status: 429 }
    );
  }

  const tailContext = existingBody.trim()
    ? existingBody.trim().slice(-2400)
    : "";

  const bulletList =
    bullets && bullets.length > 0
      ? `\nPontos-chave do capítulo:\n- ${bullets.join("\n- ")}`
      : "";

  try {
    const completion = await gateway.complete({
      tier: "reasoning",
      task: "expand_chapter",
      temperature: 0.55,
      maxOutputTokens: Math.min(4096, Math.max(1500, Math.ceil(wordsToAdd * 1.8))),
      systemPrompt: `És um escritor profissional de e-books do CREATIVE. Escreve exclusivamente em português claro, fluido e aprofundado. A tua tarefa é CONTINUAR e expandir o capítulo indicado com aproximadamente ${wordsToAdd} novas palavras em prosa estruturada (parágrafos bem desenvolvidos, exemplos práticos, explicações passo a passo). Não repitas o texto já escrito, não incluas preâmbulos como "Aqui está a continuação" e não uses JSON nem blocos de código. Nunca inventes estatísticas falsas nem fontes inexistentes.`,
      userPrompt: `Capítulo: ${title}${subtitle ? `\nSubtítulo: ${subtitle}` : ""}${bulletList}\n\n${
        tailContext
          ? `Final do texto atual (continua exatamente a partir daqui):\n${tailContext}`
          : "O capítulo ainda não tem corpo de texto. Escreve a abertura completa e aprofundada."
      }`,
    });

    const addedText = completion.text.trim();
    const appendedWords = addedText.split(/\s+/).filter(Boolean).length;

    return NextResponse.json({
      addedText,
      appendedWords,
      provider: completion.provider,
      model: completion.model,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "expand_failed",
        message: err instanceof Error ? err.message : "Erro ao expandir capítulo com IA.",
      },
      { status: 502 }
    );
  }
}
