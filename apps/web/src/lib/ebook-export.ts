import type { Card } from "@creative/core-schema";
import { getThemeBySlug } from "@creative/design-system";
import type { BrandKit } from "@/lib/brand-kit";

function esc(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function paragraphsToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p).replaceAll("\n", "<br/>")}</p>`)
    .join("\n");
}

export function buildEditorialPdfHtml(
  title: string,
  themeSlug: string,
  cards: Card[],
  brand?: BrandKit
): string {
  const theme = getThemeBySlug(themeSlug);
  const cover = cards[0];
  const chapters = cards.slice(1);
  const accent = brand?.accentColor || theme.tokens.colors.accent;
  const bg = theme.tokens.colors.background;
  const fg = theme.tokens.colors.text;
  const muted = theme.tokens.colors.mutedText;
  const surface = theme.tokens.colors.surface;
  const brandLabel = brand?.brandName ? `${brand.brandName} · E-book` : "CREATIVE E-book";
  const bodyFont =
    brand?.fontStyle === "modern"
      ? "system-ui, -apple-system, sans-serif"
      : brand?.fontStyle === "classic"
        ? '"Palatino Linotype", Palatino, Georgia, serif'
        : 'Georgia, "Times New Roman", serif';

  const tocItems = chapters
    .map(
      (c, i) =>
        `<li><a href="#cap-${i + 1}"><span class="toc-num">${String(i + 1).padStart(2, "0")}</span><span>${esc(c.semanticContent.title || `Capítulo ${i + 1}`)}</span></a></li>`
    )
    .join("\n");

  const chapterHtml = chapters
    .map((c, i) => {
      const chTitle = esc(c.semanticContent.title || `Capítulo ${i + 1}`);
      const sub = c.semanticContent.subtitle
        ? `<p class="ch-sub">${esc(c.semanticContent.subtitle)}</p>`
        : "";
      const imgUrl =
        typeof c.styleOverrides?.imageUrl === "string" ? c.styleOverrides.imageUrl : "";
      const imgCaption =
        typeof c.styleOverrides?.imageCaption === "string"
          ? c.styleOverrides.imageCaption
          : "";
      const imgHtml = imgUrl
        ? `<figure class="ch-fig"><img src="${esc(imgUrl)}" alt="${chTitle}" />${imgCaption ? `<figcaption>${esc(imgCaption)}</figcaption>` : ""}</figure>`
        : "";
      const body = c.semanticContent.body
        ? paragraphsToHtml(c.semanticContent.body)
        : "";
      const bullets =
        c.semanticContent.bullets && c.semanticContent.bullets.length > 0
          ? `<ul class="ch-bullets">${c.semanticContent.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>`
          : "";
      return `<section class="chapter" id="cap-${i + 1}">
        <div class="ch-kicker">Capítulo ${String(i + 1).padStart(2, "0")}</div>
        <h2>${chTitle}</h2>
        ${sub}
        ${imgHtml}
        <div class="ch-body">${body}</div>
        ${bullets}
      </section>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <title>${esc(title)}</title>
  <style>
    @page { size: A4; margin: 22mm 18mm 22mm 18mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ${bodyFont}; color: ${fg}; background: ${bg}; line-height: 1.72; }
    .cover { min-height: 92vh; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 48px; background: linear-gradient(155deg, ${surface}, ${bg}); page-break-after: always; }
    .cover-badge { font-family: system-ui, sans-serif; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: ${accent}; font-weight: 700; margin-bottom: 18px; }
    .cover h1 { font-family: system-ui, sans-serif; font-size: 38px; line-height: 1.12; margin: 0 0 18px; max-width: 620px; }
    .cover p { font-size: 18px; color: ${muted}; max-width: 520px; margin: 0; }
    .cover img { max-width: 460px; width: 100%; border-radius: 14px; margin-top: 32px; }
    .toc { padding: 36px 40px; page-break-after: always; }
    .toc h2 { font-family: system-ui, sans-serif; font-size: 24px; border-bottom: 2px solid ${accent}; padding-bottom: 10px; margin-bottom: 20px; }
    .toc ul { list-style: none; padding: 0; margin: 0; }
    .toc li { padding: 10px 0; border-bottom: 1px solid rgba(148,163,184,0.28); }
    .toc a { text-decoration: none; color: ${fg}; display: flex; gap: 14px; font-family: system-ui, sans-serif; font-size: 15px; }
    .toc-num { color: ${accent}; font-weight: 700; }
    .chapter { padding: 28px 40px; page-break-before: always; }
    .ch-kicker { font-family: system-ui, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: 0.16em; color: ${accent}; font-weight: 700; }
    .chapter h2 { font-family: system-ui, sans-serif; font-size: 28px; line-height: 1.2; margin: 8px 0 8px; }
    .ch-sub { font-size: 16px; color: ${muted}; font-style: italic; margin: 0 0 24px; }
    .ch-fig { margin: 0 0 22px; text-align: center; }
    .ch-fig img { max-width: 100%; max-height: 290px; object-fit: cover; border-radius: 12px; }
    .ch-fig figcaption { font-family: system-ui, sans-serif; font-size: 11px; color: ${muted}; margin-top: 6px; }
    .ch-body p { font-size: 14.5px; margin: 0 0 14px; text-align: justify; }
    .ch-bullets { margin-top: 22px; padding: 18px 24px 18px 38px; background: ${surface}; border-left: 4px solid ${accent}; border-radius: 8px; font-family: system-ui, sans-serif; font-size: 13.5px; }
    .ch-bullets li { margin-bottom: 6px; }
    .print-bar { position: fixed; top: 14px; right: 14px; display: flex; gap: 8px; z-index: 99; }
    .print-bar button { font-family: system-ui, sans-serif; background: ${accent}; color: #fff; border: 0; border-radius: 8px; padding: 9px 14px; font-weight: 600; cursor: pointer; }
    @media print { .print-bar { display: none; } .cover, .toc, .chapter { padding: 0; } }
  </style>
</head>
<body>
  <div class="print-bar">
    <button onclick="window.print()">Guardar como PDF</button>
  </div>
  <section class="cover">
    ${brand?.logoUrl ? `<img src="${esc(brand.logoUrl)}" alt="${esc(brand.brandName)}" style="max-width:110px;max-height:70px;object-fit:contain;margin:0 0 18px;border-radius:8px;" />` : ""}
    <div class="cover-badge">${esc(brandLabel)}</div>
    <h1>${esc(cover?.semanticContent.title || title)}</h1>
    <p>${esc(cover?.semanticContent.subtitle || brand?.tagline || "")}</p>
    ${typeof cover?.styleOverrides?.imageUrl === "string" ? `<img src="${esc(cover.styleOverrides.imageUrl)}" alt="" />` : ""}
  </section>
  ${
    chapters.length > 0
      ? `<section class="toc"><h2>Índice</h2><ul>${tocItems}</ul></section>${chapterHtml}`
      : ""
  }
</body>
</html>`;
}

// Pure TypeScript uncompressed ZIP (STORE) builder for valid .epub creation with zero dependencies
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c ^= bytes[i]!;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipStore(files: Array<{ name: string; content: string }>): Blob {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const dataBytes = enc.encode(file.content);
    const crc = crc32(dataBytes);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    localParts.push(local, dataBytes);
    centralParts.push(central);
    offset += local.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob(
    [...localParts, ...centralParts, end].map((part) => part.slice().buffer),
    { type: "application/epub+zip" }
  );
}

export function buildEpubBlob(title: string, cards: Card[]): Blob {
  const uid = `urn:creative:${Date.now()}`;
  const safeTitle = esc(title);
  const chapters = cards.map((card, i) => ({
    id: `ch${i + 1}`,
    href: `ch${i + 1}.xhtml`,
    title: card.semanticContent.title || `Capítulo ${i + 1}`,
    subtitle: card.semanticContent.subtitle || "",
    body: card.semanticContent.body || "",
    bullets: card.semanticContent.bullets || [],
  }));

  const files: Array<{ name: string; content: string }> = [
    { name: "mimetype", content: "application/epub+zip" },
    {
      name: "META-INF/container.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`,
    },
    {
      name: "OEBPS/style.css",
      content: `body { font-family: serif; line-height: 1.65; margin: 1.2em; color: #111827; }
h1 { font-family: sans-serif; font-size: 1.6em; margin-bottom: 0.25em; }
h2 { font-family: sans-serif; font-size: 1.05em; color: #4b5563; font-weight: 500; margin-top: 0; }
p { text-align: justify; margin: 0.8em 0; }
ul { margin-top: 1em; padding-left: 1.2em; }`,
    },
    {
      name: "OEBPS/content.opf",
      content: `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="uid">${uid}</dc:identifier>
    <dc:title>${safeTitle}</dc:title>
    <dc:language>pt</dc:language>
    <dc:creator>CREATIVE</dc:creator>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, "Z")}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="css" href="style.css" media-type="text/css"/>
    ${chapters.map((c) => `<item id="${c.id}" href="${c.href}" media-type="application/xhtml+xml"/>`).join("\n    ")}
  </manifest>
  <spine>
    ${chapters.map((c) => `<itemref idref="${c.id}"/>`).join("\n    ")}
  </spine>
</package>`,
    },
    {
      name: "OEBPS/nav.xhtml",
      content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="pt">
<head><meta charset="utf-8"/><title>Índice</title></head>
<body>
  <nav epub:type="toc">
    <h1>Índice</h1>
    <ol>
      ${chapters.map((c) => `<li><a href="${c.href}">${esc(c.title)}</a></li>`).join("\n      ")}
    </ol>
  </nav>
</body>
</html>`,
    },
    ...chapters.map((c) => ({
      name: `OEBPS/${c.href}`,
      content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="pt">
<head><meta charset="utf-8"/><title>${esc(c.title)}</title><link rel="stylesheet" href="style.css"/></head>
<body>
  <h1>${esc(c.title)}</h1>
  ${c.subtitle ? `<h2>${esc(c.subtitle)}</h2>` : ""}
  ${c.body ? paragraphsToHtml(c.body) : ""}
  ${c.bullets.length > 0 ? `<ul>${c.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
</body>
</html>`,
    })),
  ];

  return buildZipStore(files);
}
