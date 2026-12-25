import { addCard } from "@creative/card-engine";
import type { Card, ProjectType } from "@creative/core-schema";
import { validateExternalImportUrl } from "@creative/security";

export interface SourceTable {
  headers: string[];
  rows: string[][];
}

export interface SourceSection {
  index: number;
  heading: string;
  paragraphs: string[];
  bullets: string[];
  tables: SourceTable[];
  sourceRef: string;
}

export interface SourceDocumentIR {
  title: string;
  sourceType: "txt" | "markdown" | "url" | "paste";
  sourceLabel: string;
  sections: SourceSection[];
  warnings: string[];
  sanitized: true;
  promptInjectionFlags: string[];
}

const INJECTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "ignore_instructions", regex: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi },
  { label: "ignore_instructions_pt", regex: /ignora(r)?\s+(todas\s+as\s+)?instru[cç][oõ]es\s+anteriores/gi },
  { label: "system_override", regex: /^\s*(system|developer|assistant)\s*:/gim },
  { label: "secret_exfiltration", regex: /(reveal|print|show|exfiltrate|mostra)\s+(the\s+|o\s+)?(api\s*key|secret|password|token|system\s+prompt)/gi },
  { label: "tool_hijack", regex: /(execute|run)\s+(shell|bash|powershell|sql)\s+command/gi },
];

export function sanitizeUntrustedText(raw: string): {
  sanitizedText: string;
  flags: string[];
} {
  let text = raw.replace(/\r\n/g, "\n").replace(/\u0000/g, "");
  const flags: string[] = [];

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.regex.test(text)) {
      flags.push(pattern.label);
      text = text.replace(pattern.regex, "[CONTEÚDO_NEUTRALIZADO]");
    }
  }

  return { sanitizedText: text, flags };
}

function parseMarkdownTable(lines: string[]): SourceTable | null {
  if (lines.length < 2) return null;
  const splitRow = (line: string) =>
    line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());

  const headers = splitRow(lines[0]!);
  const separator = lines[1]!.trim();
  if (!/^\|?[\s:-]+\|/.test(separator)) return null;

  const rows = lines.slice(2).map(splitRow).filter((r) => r.length > 0 && r.some(Boolean));
  return { headers, rows };
}

export function parseStructuredText(input: {
  content: string;
  sourceType: SourceDocumentIR["sourceType"];
  sourceLabel: string;
  fallbackTitle?: string;
}): SourceDocumentIR {
  const { sanitizedText, flags } = sanitizeUntrustedText(input.content);
  const warnings: string[] = [];
  if (flags.length > 0) {
    warnings.push(
      `Foram neutralizados ${flags.length} padrões suspeitos de prompt injection.`
    );
  }

  const lines = sanitizedText.split("\n");
  let docTitle = input.fallbackTitle?.trim() || "Documento Importado";
  const sections: SourceSection[] = [];
  let current: SourceSection = {
    index: 0,
    heading: "Introdução",
    paragraphs: [],
    bullets: [],
    tables: [],
    sourceRef: `${input.sourceLabel}#sec-1`,
  };

  let i = 0;
  let sawTopTitle = false;

  while (i < lines.length) {
    const rawLine = lines[i]!;
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Heading
    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1]!.length;
      const headingText = hMatch[2]!.trim();
      if (level === 1 && !sawTopTitle) {
        docTitle = headingText;
        sawTopTitle = true;
        i++;
        continue;
      }
      if (current.paragraphs.length > 0 || current.bullets.length > 0 || current.tables.length > 0) {
        sections.push(current);
      }
      current = {
        index: sections.length,
        heading: headingText,
        paragraphs: [],
        bullets: [],
        tables: [],
        sourceRef: `${input.sourceLabel}#sec-${sections.length + 1}`,
      };
      i++;
      continue;
    }

    // Markdown table block
    if (trimmed.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith("|")) {
        tableLines.push(lines[i]!.trim());
        i++;
      }
      const table = parseMarkdownTable(tableLines);
      if (table) {
        current.tables.push(table);
        continue;
      }
      current.paragraphs.push(tableLines.join(" "));
      continue;
    }

    // Bullet item
    const bMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bMatch) {
      current.bullets.push(bMatch[1]!.trim());
      i++;
      continue;
    }

    // Regular paragraph
    current.paragraphs.push(trimmed);
    i++;
  }

  if (
    current.paragraphs.length > 0 ||
    current.bullets.length > 0 ||
    current.tables.length > 0
  ) {
    sections.push(current);
  }

  if (sections.length === 0) {
    sections.push({
      index: 0,
      heading: docTitle,
      paragraphs: ["Documento importado sem conteúdo textual adicional."],
      bullets: [],
      tables: [],
      sourceRef: `${input.sourceLabel}#sec-1`,
    });
  }

  return {
    title: docTitle,
    sourceType: input.sourceType,
    sourceLabel: input.sourceLabel,
    sections,
    warnings,
    sanitized: true,
    promptInjectionFlags: flags,
  };
}

export function prepareExternalUrlImport(rawUrl: string) {
  return validateExternalImportUrl(rawUrl);
}

/**
 * Transforms a SourceDocumentIR into Adaptive Cards for either Presentation or Document format,
 * strictly preserving original facts and sourceRefs.
 */
export function transformDocumentToCards(params: {
  projectId: string;
  document: SourceDocumentIR;
  targetType: Extract<ProjectType, "presentation" | "document">;
}): Card[] {
  const { projectId, document, targetType } = params;
  let cards = addCard([], {
    projectId,
    cardType: "cover",
    layoutId: "hero-centered",
    semanticContent: {
      title: document.title,
      subtitle:
        targetType === "presentation"
          ? `Transformado de ${document.sourceLabel}`
          : `Documento estruturado · ${document.sections.length} secções`,
      sourceRefs: [document.sourceLabel],
    },
  });

  for (const section of document.sections) {
    const conciseBullets =
      section.bullets.length > 0
        ? section.bullets.slice(0, targetType === "presentation" ? 5 : 12)
        : section.paragraphs
            .slice(0, targetType === "presentation" ? 4 : 8)
            .map((p) => (targetType === "presentation" && p.length > 140 ? `${p.slice(0, 137)}...` : p));

    const tableSummary =
      section.tables.length > 0
        ? section.tables.flatMap((t) =>
            t.rows.slice(0, 4).map((r) => `${t.headers[0] ?? "Item"}: ${r.join(" | ")}`)
          )
        : [];

    const combinedBullets = [...conciseBullets, ...tableSummary].slice(
      0,
      targetType === "presentation" ? 6 : 16
    );

    cards = addCard(cards, {
      projectId,
      cardType: section.tables.length > 0 ? "metrics" : "content",
      layoutId:
        targetType === "document"
          ? "editorial-stack"
          : section.tables.length > 0
            ? "kpi-grid"
            : combinedBullets.length >= 4
              ? "two-column-compare"
              : "split-media-left",
      semanticContent: {
        title: section.heading,
        body:
          targetType === "document" && section.paragraphs.length > 0
            ? section.paragraphs.join("\n\n")
            : undefined,
        bullets: combinedBullets.length > 0 ? combinedBullets : undefined,
        sourceRefs: [section.sourceRef],
      },
    });
  }

  return cards;
}
