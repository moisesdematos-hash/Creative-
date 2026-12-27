import { NextResponse } from "next/server";
import { generateServerSvgArtwork, getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

const CLOUDFLARE_FLUX_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const OPENROUTER_DEFAULT_IMAGE_MODEL = "google/gemini-2.5-flash-image-preview";

async function generateWithCloudflare(
  promptText: string,
  mode: string
): Promise<{ imageUrl: string; source: string; model: string } | null> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!accountId || !apiToken) return null;

  const model = process.env.CLOUDFLARE_IMAGE_MODEL?.trim() || CLOUDFLARE_FLUX_MODEL;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 25_000);
  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`,
      {
        method: "POST",
        signal: ac.signal,
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt: promptText, num_steps: 4 }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: { image?: string } };
    const b64 = data.result?.image;
    if (!b64) return null;
    return {
      imageUrl: `data:image/jpeg;base64,${b64}`,
      source: mode === "illustration" ? "cloudflare-illustration" : "cloudflare-photo",
      model,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function searchWithUnsplash(
  query: string
): Promise<{ imageUrl: string; source: string; credit?: string } | null> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY?.trim();
  if (!accessKey) return null;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 10_000);
  try {
    const res = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`,
      {
        signal: ac.signal,
        headers: { Authorization: `Client-ID ${accessKey}` },
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      results?: Array<{
        urls?: { regular?: string };
        user?: { name?: string };
      }>;
    };
    const item = data.results?.[0];
    if (!item?.urls?.regular) return null;
    return {
      imageUrl: item.urls.regular,
      source: "unsplash-stock",
      credit: item.user?.name,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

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
    const subject = body.customPrompt?.trim() || topic;

    if (mode === "svg") {
      return NextResponse.json({
        imageUrl: generateServerSvgArtwork(subject, themeSlug),
        source: "svg-local",
      });
    }

    const promptText =
      mode === "illustration"
        ? `Clean modern editorial vector illustration about ${subject}, no text, no watermark`
        : `High-resolution editorial photography representing ${subject}, natural lighting, no text, no watermark`;

    // 1. Free AI: Cloudflare Workers AI (FLUX.1 schnell — ~150+ free images/day)
    const cfResult = await generateWithCloudflare(promptText, mode);
    if (cfResult) {
      return NextResponse.json(cfResult);
    }

    // 2. Free stock photo: Unsplash (when UNSPLASH_ACCESS_KEY is configured)
    if (mode === "photo") {
      const stockResult = await searchWithUnsplash(subject);
      if (stockResult) {
        return NextResponse.json(stockResult);
      }
    }

    // 3. Optional paid fallback: OpenRouter Image
    const orResult = await generateWithOpenRouter(promptText, mode);
    if (orResult) {
      return NextResponse.json(orResult);
    }

    // 4. Free fallback: Pollinations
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
      // 5. Always-on fallback: local contextual SVG
      return NextResponse.json({
        imageUrl: generateServerSvgArtwork(subject, themeSlug),
        source: "svg-fallback",
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return NextResponse.json({ error: "visual_failed" }, { status: 400 });
  }
}
