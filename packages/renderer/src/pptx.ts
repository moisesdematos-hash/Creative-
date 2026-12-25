import type { Card } from "@creative/core-schema";
import { getThemeBySlug } from "@creative/design-system";
import PptxGenJSModule from "pptxgenjs";

type PptxConstructor = new () => PptxGenJSModule.default;

// Handle both ESM default export and CJS interop safely
const PptxGenJS = (
  (PptxGenJSModule as unknown as { default?: PptxConstructor }).default ??
  (PptxGenJSModule as unknown as PptxConstructor)
);

function stripHash(hex: string): string {
  return hex.replace("#", "").toUpperCase();
}

export interface ExportPptxInput {
  title: string;
  themeSlug: string;
  cards: Card[];
}

/**
 * Generates an editable native PPTX Buffer styled with the active Design System theme.
 */
export async function exportPresentationToPptxBuffer(
  input: ExportPptxInput
): Promise<Buffer> {
  const theme = getThemeBySlug(input.themeSlug);
  const pptx = new PptxGenJS();

  pptx.layout = "LAYOUT_WIDE"; // 16:9 (13.33 x 7.5 in)
  pptx.title = input.title;
  pptx.author = "CREATIVE";

  const bgColor = stripHash(theme.tokens.colors.background);
  const surfaceColor = stripHash(theme.tokens.colors.surface);
  const textColor = stripHash(theme.tokens.colors.text);
  const mutedColor = stripHash(theme.tokens.colors.mutedText);
  const accentColor = stripHash(theme.tokens.colors.accent);

  for (let i = 0; i < input.cards.length; i++) {
    const card = input.cards[i]!;
    const slide = pptx.addSlide();
    slide.background = { color: bgColor };

    const isCentered = card.layoutId === "hero-centered";
    const titleText = card.semanticContent.title ?? `Slide ${i + 1}`;

    slide.addText(`${i + 1} / ${input.cards.length}`, {
      x: 11.7,
      y: 0.35,
      w: 1.2,
      h: 0.35,
      fontSize: 11,
      color: mutedColor,
      align: "right",
    });

    slide.addText(titleText, {
      x: 0.8,
      y: isCentered ? 2.4 : 0.9,
      w: 11.7,
      h: 1.1,
      fontSize: isCentered ? 36 : 28,
      bold: true,
      color: textColor,
      align: isCentered ? "center" : "left",
    });

    if (card.semanticContent.subtitle) {
      slide.addText(card.semanticContent.subtitle, {
        x: 0.8,
        y: isCentered ? 3.55 : 1.95,
        w: 11.7,
        h: 0.8,
        fontSize: 16,
        color: mutedColor,
        align: isCentered ? "center" : "left",
      });
    }

    const bullets = card.semanticContent.bullets ?? [];
    if (bullets.length > 0) {
      const startY = 3.0;
      const colCount = card.layoutId === "two-column-compare" ? 2 : 1;
      const colWidth = colCount === 2 ? 5.65 : 11.7;

      bullets.slice(0, 6).forEach((b, idx) => {
        const col = colCount === 2 ? idx % 2 : 0;
        const row = colCount === 2 ? Math.floor(idx / 2) : idx;
        const x = 0.8 + col * (colWidth + 0.4);
        const y = startY + row * 0.85;

        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y,
          w: colWidth,
          h: 0.68,
          fill: { color: surfaceColor },
          line: { color: accentColor, width: 1 },
          rectRadius: 0.08,
        });

        slide.addText(b, {
          x: x + 0.2,
          y: y + 0.1,
          w: colWidth - 0.4,
          h: 0.48,
          fontSize: 13,
          color: textColor,
          valign: "middle",
        });
      });
    }

    if (card.semanticContent.notes) {
      slide.addNotes(card.semanticContent.notes);
    }
  }

  const out = await pptx.write({ outputType: "nodebuffer" });
  return Buffer.from(out as ArrayBuffer);
}
