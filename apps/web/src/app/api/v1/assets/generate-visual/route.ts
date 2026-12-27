import { NextResponse } from "next/server";
import { generateServerSvgArtwork, getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

const OPENROUTER_DEFAULT_IMAGE_MODEL = "google/gemini-2.5-flash-image-preview";

async function generateWithOpenRouter(
  promptText: string,
  mode: string
): Promise<{ imageUrl: string; source: string; model: string } | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return null;

  const { budget } = getServerAi();
  if (!budget.canSpend(0.05)) return null;

  const model =
    process.env.OPENROUTER_IMAGE_MODEL?.trim() || OPENROUTER_DEFAULT_IMAGE_MODEL;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 25_000);
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: ac.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://creative-omega-three.vercel.app",
        "X-Title": "CREATIVE AI Platform",
      },
      body: JSON.stringify({
        model,
        modalities: ["image", "text"],
        messages: [{ role: "user", content: promptText }],
      }),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{
        message?: {
          images?: Array<{ image_url?: { url?: string }; url?: string }>;
          content?:
            | string
            | Array<{
                type?: string;
                image_url?: { url?: string };
              }>;
        };
      }>;
    };

    const msg = data.choices?.[0]?.message;
    let imageUrl =
      msg?.images?.[0]?.image_url?.url || msg?.images?.[0]?.url || "";

    if (!imageUrl && Array.isArray(msg?.content)) {
      const imgPart = msg.content.find((p) => p.image_url?.url);
      imageUrl = imgPart?.image_url?.url ?? "";
    }

    if (!imageUrl || (!imageUrl.startsWith("data:image/") && !imageUrl.startsWith("https://"))) {
      return null;
    }

    budget.recordSpend(0.04);
    return {
      imageUrl,
      source: mode === "illustration" ? "openrouter-illustration" : "openrouter-photo",
      model,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const topic = String(body.topic ?? "CREATIVE").slice(0, 160);
    const themeSlug = String(body.themeSlug ?? "minimalista");
    const mode = body.mode ?? "photo";

    if (mode === "svg") {
      return NextResponse.json({
        imageUrl: generateServerSvgArtwork(body.customPrompt?.trim() || topic, themeSlug),
        source: "svg-local",
      });
    }

    const promptText =
      mode === "illustration"
        ? `Clean modern editorial vector illustration about ${body.customPrompt?.trim() || topic}, no text, no watermark`
        : `High-resolution editorial photography representing ${body.customPrompt?.trim() || topic}, natural lighting, no text, no watermark`;

    // 1. Primary: OpenRouter Image (when dedicated OPENROUTER_API_KEY is configured)
    const orResult = await generateWithOpenRouter(promptText, mode);
    if (orResult) {
      return NextResponse.json(orResult);
    }

    // 2. Free fallback: Pollinations
    const externalUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptText)}?width=1024&height=576&nologo=true`;

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 15_000);
    try {
      const res = await fetch(externalUrl, {
        signal: ac.signal,
        headers: { Accept: "image/*" },
      });
      const ct = res.headers.get("content-type") ?? "";
      if (!res.ok || !ct.startsWith("image/")) throw new Error("image_unavailable");
      const buf = Buffer.from(await res.arrayBuffer());
      return NextResponse.json({
        imageUrl: `data:${ct.split(";")[0]};base64,${buf.toString("base64")}`,
        source: mode === "illustration" ? "ai-illustration" : "ai-photo",
      });
    } catch {
      // 3. Always-on fallback: local contextual SVG
      return NextResponse.json({
        imageUrl: generateServerSvgArtwork(body.customPrompt?.trim() || topic, themeSlug),
        source: "svg-fallback",
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return NextResponse.json({ error: "visual_failed" }, { status: 400 });
  }
}
