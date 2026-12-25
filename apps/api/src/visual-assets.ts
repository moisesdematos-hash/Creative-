import { getThemeBySlug } from "@creative/design-system";

export type VisualAssetMode = "photo" | "illustration" | "svg";

function escapeXml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildAiImagePrompt(params: {
  topic: string;
  themeSlug: string;
  mode: Exclude<VisualAssetMode, "svg">;
  customPrompt?: string;
}): string {
  const theme = getThemeBySlug(params.themeSlug);
  const base = (params.customPrompt?.trim() || params.topic.trim()).slice(0, 180);
  if (params.mode === "illustration") {
    return `Clean modern editorial vector illustration about ${base}, style: ${theme.tokens.imageStyle}, balanced minimal composition, no text, no watermark, high quality`;
  }
  return `High-resolution editorial photography representing ${base}, style: ${theme.tokens.imageStyle}, natural cinematic lighting, clean composition, no text, no watermark`;
}

/**
 * Generates a crisp, zero-cost, watermark-free contextual editorial SVG artwork
 * matched to the active theme and slide title/topic. Returns a safe data URL.
 */
export function generateContextualArtworkDataUrl(params: {
  topic: string;
  themeSlug: string;
  width?: number;
  height?: number;
}): string {
  const theme = getThemeBySlug(params.themeSlug);
  const w = params.width ?? 1200;
  const h = params.height ?? 630;
  const seed = hashSeed(`${params.topic}:${theme.slug}`);

  const bg = theme.tokens.colors.background;
  const surface = theme.tokens.colors.surface;
  const accent = theme.tokens.colors.accent;
  const secondary = theme.tokens.colors.secondary;
  const text = theme.tokens.colors.text;

  const cx1 = 220 + (seed % 320);
  const cy1 = 150 + ((seed >> 3) % 180);
  const cx2 = 760 + ((seed >> 5) % 280);
  const cy2 = 280 + ((seed >> 7) % 220);
  const r1 = 190 + ((seed >> 2) % 130);
  const r2 = 160 + ((seed >> 4) % 140);
  const safeLabel = escapeXml(params.topic.slice(0, 46));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="${surface}"/>
    </linearGradient>
    <radialGradient id="orb1" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orb2" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${secondary}" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="${secondary}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="${text}" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect width="${w}" height="${h}" fill="url(#grid)"/>
  <circle cx="${cx1}" cy="${cy1}" r="${r1}" fill="url(#orb1)"/>
  <circle cx="${cx2}" cy="${cy2}" r="${r2}" fill="url(#orb2)"/>
  <g fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5">
    <rect x="80" y="80" width="${w - 160}" height="${h - 160}" rx="28"/>
    <circle cx="${cx2}" cy="${cy1}" r="76" stroke-dasharray="6 8"/>
  </g>
  <g font-family="system-ui, -apple-system, sans-serif">
    <rect x="116" y="${h - 150}" width="128" height="30" rx="15" fill="${accent}" fill-opacity="0.16"/>
    <text x="180" y="${h - 130}" text-anchor="middle" font-size="13" font-weight="700" fill="${accent}" letter-spacing="1.5">CREATIVE</text>
    <text x="116" y="${h - 86}" font-size="34" font-weight="800" fill="${text}" fill-opacity="0.9">${safeLabel}</text>
  </g>
</svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

/**
 * Generates a real AI photographic or editorial illustration image (as a base64 data URL
 * so it embeds cleanly in PDF, PPTX and offline HTML exports), falling back safely to
 * contextual SVG artwork if the external generator is unavailable or times out.
 */
export async function generateSlideVisualDataUrl(params: {
  topic: string;
  themeSlug: string;
  mode?: VisualAssetMode;
  customPrompt?: string;
  timeoutMs?: number;
}): Promise<{ imageUrl: string; source: "ai-photo" | "ai-illustration" | "svg-fallback" | "svg-local"; promptUsed: string }> {
  const mode: VisualAssetMode = params.mode ?? "photo";

  if (mode === "svg") {
    return {
      imageUrl: generateContextualArtworkDataUrl({
        topic: params.customPrompt?.trim() || params.topic,
        themeSlug: params.themeSlug,
      }),
      source: "svg-local",
      promptUsed: params.topic,
    };
  }

  const promptUsed = buildAiImagePrompt({
    topic: params.topic,
    themeSlug: params.themeSlug,
    mode,
    customPrompt: params.customPrompt,
  });
  const seed = hashSeed(`${promptUsed}:${params.themeSlug}`);
  const externalUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptUsed)}?width=1024&height=576&nologo=true&seed=${seed}`;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), params.timeoutMs ?? 15_000);
  try {
    const res = await fetch(externalUrl, {
      signal: ac.signal,
      headers: { Accept: "image/*" },
    });
    const contentType = res.headers.get("content-type") ?? "";
    if (!res.ok || !contentType.startsWith("image/")) {
      throw new Error(`Image provider returned ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength < 1000) {
      throw new Error("Image payload too small");
    }
    return {
      imageUrl: `data:${contentType.split(";")[0]};base64,${buf.toString("base64")}`,
      source: mode === "illustration" ? "ai-illustration" : "ai-photo",
      promptUsed,
    };
  } catch {
    return {
      imageUrl: generateContextualArtworkDataUrl({
        topic: params.customPrompt?.trim() || params.topic,
        themeSlug: params.themeSlug,
      }),
      source: "svg-fallback",
      promptUsed,
    };
  } finally {
    clearTimeout(timer);
  }
}
