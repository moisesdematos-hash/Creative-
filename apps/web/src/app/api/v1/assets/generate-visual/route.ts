import { NextResponse } from "next/server";
import { generateServerSvgArtwork } from "@/lib/server-ai";

export const runtime = "nodejs";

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
    const externalUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptText)}?width=1024&height=576&nologo=true`;

    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 15_000);
    try {
      const res = await fetch(externalUrl, { signal: ac.signal, headers: { Accept: "image/*" } });
      const ct = res.headers.get("content-type") ?? "";
      if (!res.ok || !ct.startsWith("image/")) throw new Error("image_unavailable");
      const buf = Buffer.from(await res.arrayBuffer());
      return NextResponse.json({
        imageUrl: `data:${ct.split(";")[0]};base64,${buf.toString("base64")}`,
        source: mode === "illustration" ? "ai-illustration" : "ai-photo",
      });
    } catch {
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
