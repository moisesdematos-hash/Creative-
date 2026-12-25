import { validateUploadMetadata } from "@creative/security";
import JSZip from "jszip";
import mammoth from "mammoth";
import { extractText } from "unpdf";

function stripXmlTags(xml: string): string {
  return xml
    .replace(/<a:br\s*\/?>/gi, "\n")
    .replace(/<\/a:p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface ExtractedFileResult {
  filename: string;
  mimeType: string;
  text: string;
  sourceType: "txt" | "markdown" | "paste";
}

export async function extractTextFromUploadedFile(input: {
  filename: string;
  mimeType: string;
  dataBase64: string;
}): Promise<ExtractedFileResult> {
  const buffer = Buffer.from(input.dataBase64, "base64");
  const validation = validateUploadMetadata({
    filename: input.filename,
    mimeType: input.mimeType,
    sizeBytes: buffer.byteLength,
  });

  if (!validation.ok) {
    throw new Error(validation.reason);
  }

  const lower = validation.sanitizedFilename.toLowerCase();

  if (
    input.mimeType === "text/plain" ||
    input.mimeType === "text/markdown" ||
    lower.endsWith(".txt") ||
    lower.endsWith(".md")
  ) {
    return {
      filename: validation.sanitizedFilename,
      mimeType: input.mimeType,
      text: buffer.toString("utf8"),
      sourceType: lower.endsWith(".md") || input.mimeType === "text/markdown" ? "markdown" : "txt",
    };
  }

  if (input.mimeType === "application/pdf" || lower.endsWith(".pdf")) {
    const result = await extractText(new Uint8Array(buffer));
    const text = Array.isArray(result.text) ? result.text.join("\n\n") : String(result.text ?? "");
    return {
      filename: validation.sanitizedFilename,
      mimeType: "application/pdf",
      text: text.trim(),
      sourceType: "txt",
    };
  }

  if (
    input.mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    lower.endsWith(".docx")
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return {
      filename: validation.sanitizedFilename,
      mimeType: input.mimeType,
      text: result.value.trim(),
      sourceType: "txt",
    };
  }

  if (
    input.mimeType ===
      "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
    lower.endsWith(".pptx")
  ) {
    const zip = await JSZip.loadAsync(buffer);
    const slideFiles = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const na = Number.parseInt(a.match(/slide(\d+)\.xml/i)?.[1] ?? "0", 10);
        const nb = Number.parseInt(b.match(/slide(\d+)\.xml/i)?.[1] ?? "0", 10);
        return na - nb;
      });

    const parts: string[] = [];
    for (let i = 0; i < slideFiles.length; i++) {
      const xml = await zip.files[slideFiles[i]!]!.async("string");
      const slideText = stripXmlTags(xml);
      if (slideText) {
        parts.push(`## Slide ${i + 1}\n${slideText}`);
      }
    }

    return {
      filename: validation.sanitizedFilename,
      mimeType: input.mimeType,
      text: parts.join("\n\n"),
      sourceType: "markdown",
    };
  }

  throw new Error(`Formato não suportado para extração: ${input.mimeType}`);
}
