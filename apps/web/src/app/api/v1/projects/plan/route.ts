import { interpretCreativePrompt } from "@creative/ai-orchestrator";
import { NextResponse } from "next/server";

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
      hasAttachments: Boolean(body.hasAttachments),
      includeGeneratedImages: Boolean(body.includeGeneratedImages),
    });
    return NextResponse.json({ plan });
  } catch {
    return NextResponse.json({ error: "plan_failed" }, { status: 400 });
  }
}
