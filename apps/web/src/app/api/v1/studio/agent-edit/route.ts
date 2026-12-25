import { applyDesignAgentInstruction } from "@creative/ai-orchestrator";
import { NextResponse } from "next/server";
import { getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const base = applyDesignAgentInstruction({
      instruction: body.instruction,
      cards: body.cards,
      themeSlug: body.themeSlug,
      selectedCardId: body.selectedCardId,
      currentVersion: body.currentVersion ?? 1,
    });
    const { budget } = getServerAi();
    return NextResponse.json({
      ...base,
      provider: "deterministic-local",
      dailySpentUsd: budget.getSpentUsd(),
    });
  } catch {
    return NextResponse.json({ error: "agent_edit_failed" }, { status: 400 });
  }
}
