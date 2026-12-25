import { sanitizeUntrustedText } from "@creative/import-engine";
import { validateExternalImportUrl } from "@creative/security";

const FETCH_TIMEOUT_MS = 10_000;
const MAX_HTML_BYTES = 2 * 1024 * 1024;

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\//, "").split("/")[0] ?? "";
      return /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = u.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{6,15}$/.test(v)) return v;
      const shorts = u.pathname.match(/^\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{6,15})/);
      if (shorts?.[1]) return shorts[1];
    }
  } catch {
    return null;
  }
  return null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function htmlToStructuredMarkdown(html: string): { title: string; markdown: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch?.[1]
    ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, " ").trim()).slice(0, 140)
    : "E-book de Página Web";

  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ");

  const blocks: string[] = [];
  const blockRegex = /<(h[1-3]|p|li)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(cleaned)) !== null && blocks.length < 120) {
    const tag = match[1]!.toLowerCase();
    const inner = decodeHtmlEntities(match[2]!.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    if (!inner || inner.length < 3) continue;
    if (tag === "h1") blocks.push(`# ${inner}`);
    else if (tag === "h2") blocks.push(`## ${inner}`);
    else if (tag === "h3") blocks.push(`### ${inner}`);
    else if (tag === "li") blocks.push(`- ${inner}`);
    else blocks.push(inner);
  }

  return {
    title,
    markdown: blocks.join("\n\n").slice(0, 18_000),
  };
}

async function fetchTextLimited(url: string): Promise<string> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ac.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "CREATIVE-Bot/1.0 (+https://creative.local)",
        Accept: "text/html,application/json,text/plain;q=0.9",
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ao aceder ao URL.`);
    }
    const text = await res.text();
    return text.slice(0, MAX_HTML_BYTES);
  } finally {
    clearTimeout(timer);
  }
}

export interface UrlExtractedSource {
  sourceKind: "youtube" | "webpage";
  sourceUrl: string;
  title: string;
  author?: string;
  markdown: string;
  warnings: string[];
  promptInjectionFlags: string[];
}

export async function extractFromUrlOrYouTube(rawUrl: string): Promise<UrlExtractedSource> {
  const check = validateExternalImportUrl(rawUrl);
  if (!check.ok) {
    throw new Error(check.reason);
  }

  const normalizedUrl = check.url.toString();
  const videoId = extractYouTubeVideoId(normalizedUrl);
  const warnings: string[] = [];

  if (videoId) {
    let title = `Vídeo YouTube (${videoId})`;
    let author: string | undefined;
    let transcriptText = "";

    // 1. Fetch public oEmbed metadata (reliable, lightweight)
    try {
      const oembedRaw = await fetchTextLimited(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(normalizedUrl)}&format=json`
      );
      const oembed = JSON.parse(oembedRaw) as { title?: string; author_name?: string };
      if (oembed.title) title = oembed.title.slice(0, 140);
      if (oembed.author_name) author = oembed.author_name.slice(0, 80);
    } catch {
      warnings.push("Metadados oEmbed do YouTube indisponíveis; usado identificador do vídeo.");
    }

    // 2. Attempt public caption extraction (only if publicly exposed by the watch page)
    try {
      const watchHtml = await fetchTextLimited(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`);
      const captionMatch = watchHtml.match(/"baseUrl":"(https:\/\/www\.youtube\.com\/api\/timedtext[^"]+)"/);
      if (captionMatch?.[1]) {
        const captionUrl = captionMatch[1].replace(/\\u0026/g, "&");
        const xml = await fetchTextLimited(captionUrl);
        const texts = [...xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/gi)].map((m) =>
          decodeHtmlEntities(m[1]!.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
        );
        transcriptText = texts.filter(Boolean).join(" ").slice(0, 16_000);
      } else {
        warnings.push("O vídeo não expõe legendas públicas; o e-book será estruturado com base no título e canal.");
      }
    } catch {
      warnings.push("Não foi possível obter legendas públicas deste vídeo.");
    }

    const rawContent = transcriptText
      ? `# ${title}\n\nFonte: YouTube (${author ?? "canal público"})\n\n${transcriptText}`
      : `# ${title}\n\nFonte: Vídeo do YouTube${author ? ` por ${author}` : ""} (${normalizedUrl}).`;

    const sanitized = sanitizeUntrustedText(rawContent);
    if (sanitized.flags.length > 0) {
      warnings.push("Conteúdo suspeito de prompt injection foi neutralizado.");
    }

    return {
      sourceKind: "youtube",
      sourceUrl: normalizedUrl,
      title,
      author,
      markdown: sanitized.sanitizedText,
      warnings,
      promptInjectionFlags: sanitized.flags,
    };
  }

  // Regular web page extraction
  const html = await fetchTextLimited(normalizedUrl);
  const { title, markdown } = htmlToStructuredMarkdown(html);
  const sanitized = sanitizeUntrustedText(markdown || `# ${title}`);
  if (sanitized.flags.length > 0) {
    warnings.push("Conteúdo suspeito de prompt injection foi neutralizado.");
  }
  if (!markdown.trim()) {
    warnings.push("A página devolveu pouco texto estático (pode ser renderizada por JavaScript).");
  }

  return {
    sourceKind: "webpage",
    sourceUrl: normalizedUrl,
    title,
    markdown: sanitized.sanitizedText,
    warnings,
    promptInjectionFlags: sanitized.flags,
  };
}
