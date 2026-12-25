import type { Card } from "@creative/core-schema";
import { getThemeBySlug, themeToCssVariables } from "@creative/design-system";

export function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export interface RenderPresentationHtmlInput {
  title: string;
  themeSlug: string;
  cards: Card[];
}

/**
 * Generates a self-contained HTML presentation styled with Design System tokens
 * and @page print rules for faithful PDF export.
 */
export function renderPresentationHtml(input: RenderPresentationHtmlInput): string {
  const theme = getThemeBySlug(input.themeSlug);
  const vars = themeToCssVariables(theme.tokens);
  const cssVarBlock = Object.entries(vars)
    .map(([k, v]) => `${k}: ${escapeHtml(v)};`)
    .join("\n      ");

  const slidesHtml = input.cards
    .map((card, i) => {
      const title = escapeHtml(card.semanticContent.title ?? `Slide ${i + 1}`);
      const subtitle = card.semanticContent.subtitle
        ? `<p class="subtitle">${escapeHtml(card.semanticContent.subtitle)}</p>`
        : "";
      const body = card.semanticContent.body
        ? `<p class="body">${escapeHtml(card.semanticContent.body)}</p>`
        : "";
      const bullets =
        card.semanticContent.bullets && card.semanticContent.bullets.length > 0
          ? `<ul class="bullets">${card.semanticContent.bullets
              .map((b) => `<li>${escapeHtml(b)}</li>`)
              .join("")}</ul>`
          : "";
      const metrics =
        card.semanticContent.metrics && card.semanticContent.metrics.length > 0
          ? `<div class="metrics">${card.semanticContent.metrics
              .map(
                (m) =>
                  `<div class="metric"><span class="metric-value">${escapeHtml(m.value)}</span><span class="metric-label">${escapeHtml(m.label)}</span></div>`
              )
              .join("")}</div>`
          : "";

      return `<section class="slide layout-${escapeHtml(card.layoutId)}" data-index="${i}">
      <div class="slide-inner">
        <span class="slide-num">${i + 1} / ${input.cards.length}</span>
        <h2>${title}</h2>
        ${subtitle}
        ${body}
        ${metrics}
        ${bullets}
      </div>
    </section>`;
    })
    .join("\n  ");

  return `<!doctype html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(input.title)} — CREATIVE</title>
  <style>
    :root {
      ${cssVarBlock}
    }
    @page {
      size: 1280px 720px;
      margin: 0;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: var(--creative-font-body), system-ui, -apple-system, sans-serif;
      background: #e5e5e5;
      color: var(--creative-text);
    }
    .slide {
      width: 1280px;
      height: 720px;
      margin: 24px auto;
      background: var(--creative-bg);
      border-radius: var(--creative-radius);
      padding: 72px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      position: relative;
      overflow: hidden;
      page-break-after: always;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
    }
    .slide-inner { max-width: 960px; }
    .layout-hero-centered .slide-inner { margin: 0 auto; text-align: center; }
    .slide-num {
      position: absolute;
      top: 32px;
      right: 40px;
      font-size: 14px;
      color: var(--creative-muted);
    }
    h2 {
      font-family: var(--creative-font-heading), system-ui, sans-serif;
      font-size: 48px;
      line-height: 1.12;
      margin: 0 0 20px;
      color: var(--creative-text);
    }
    .layout-hero-centered h2 { font-size: 62px; }
    .subtitle {
      font-size: 24px;
      line-height: 1.45;
      color: var(--creative-muted);
      margin: 0 0 24px;
    }
    .body {
      font-size: 20px;
      line-height: 1.6;
      margin: 0 0 20px;
    }
    .bullets {
      list-style: none;
      padding: 0;
      margin: 24px 0 0;
      display: grid;
      gap: 14px;
    }
    .layout-two-column-compare .bullets {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .layout-horizontal-timeline .bullets,
    .layout-synthesis-cards .bullets {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .bullets li {
      background: var(--creative-surface);
      padding: 18px 22px;
      border-radius: var(--creative-radius);
      border-left: 4px solid var(--creative-accent);
      font-size: 20px;
      line-height: 1.4;
    }
    .metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 20px;
      margin: 24px 0;
    }
    .metric {
      background: var(--creative-surface);
      padding: 24px;
      border-radius: var(--creative-radius);
    }
    .metric-value {
      display: block;
      font-size: 40px;
      font-weight: 700;
      color: var(--creative-accent);
    }
    .metric-label {
      display: block;
      font-size: 16px;
      color: var(--creative-muted);
      margin-top: 6px;
    }
    @media print {
      body { background: var(--creative-bg); }
      .slide { margin: 0; border-radius: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  ${slidesHtml}
</body>
</html>`;
}

/**
 * Generates an A4 editorial HTML document with cover, automatic Table of Contents,
 * chapters, headers/footers and print-ready @page rules.
 */
export function renderDocumentHtml(input: RenderPresentationHtmlInput): string {
  const theme = getThemeBySlug(input.themeSlug);
  const vars = themeToCssVariables(theme.tokens);
  const cssVarBlock = Object.entries(vars)
    .map(([k, v]) => `${k}: ${escapeHtml(v)};`)
    .join("\n      ");

  const tocItems = input.cards
    .filter((c) => c.cardType !== "cover")
    .map(
      (c, i) =>
        `<li><a href="#chapter-${i + 1}">${i + 1}. ${escapeHtml(c.semanticContent.title ?? `Secção ${i + 1}`)}</a></li>`
    )
    .join("\n      ");

  const chaptersHtml = input.cards
    .filter((c) => c.cardType !== "cover")
    .map((c, i) => {
      const paragraphs = (c.semanticContent.body ?? "")
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join("\n      ");
      const bullets =
        c.semanticContent.bullets && c.semanticContent.bullets.length > 0
          ? `<ul>${c.semanticContent.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`
          : "";
      const refs =
        c.semanticContent.sourceRefs && c.semanticContent.sourceRefs.length > 0
          ? `<footer class="refs">Fontes: ${c.semanticContent.sourceRefs.map(escapeHtml).join(", ")}</footer>`
          : "";

      return `<article class="chapter" id="chapter-${i + 1}">
      <span class="chapter-num">Capítulo ${i + 1}</span>
      <h2>${escapeHtml(c.semanticContent.title ?? `Secção ${i + 1}`)}</h2>
      ${paragraphs}
      ${bullets}
      ${refs}
    </article>`;
    })
    .join("\n    ");

  return `<!doctype html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(input.title)} — CREATIVE Document</title>
  <style>
    :root {
      ${cssVarBlock}
    }
    @page {
      size: A4;
      margin: 20mm 18mm;
    }
    body {
      margin: 0 auto;
      max-width: 820px;
      padding: 40px 24px;
      font-family: var(--creative-font-body), Georgia, serif;
      background: var(--creative-bg);
      color: var(--creative-text);
      line-height: 1.65;
    }
    .cover {
      padding: 80px 0 60px;
      border-bottom: 2px solid var(--creative-surface);
      page-break-after: always;
    }
    .cover h1 {
      font-family: var(--creative-font-heading), system-ui, sans-serif;
      font-size: 44px;
      margin: 0 0 12px;
      line-height: 1.15;
    }
    .toc {
      margin: 32px 0 48px;
      padding: 24px;
      background: var(--creative-surface);
      border-radius: var(--creative-radius);
    }
    .toc h2 { margin: 0 0 12px; font-size: 18px; }
    .toc ol { margin: 0; padding-left: 18px; }
    .toc a { color: var(--creative-text); text-decoration: none; }
    .chapter { margin-bottom: 48px; }
    .chapter-num {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.14em;
      color: var(--creative-accent);
    }
    .chapter h2 {
      font-family: var(--creative-font-heading), system-ui, sans-serif;
      font-size: 28px;
      margin: 6px 0 16px;
    }
    .refs {
      margin-top: 16px;
      font-size: 12px;
      color: var(--creative-muted);
    }
  </style>
</head>
<body>
  <header class="cover">
    <h1>${escapeHtml(input.title)}</h1>
    <p>Produzido com CREATIVE · Tema ${escapeHtml(theme.name)}</p>
  </header>
  <nav class="toc">
    <h2>Índice</h2>
    <ol>
      ${tocItems}
    </ol>
  </nav>
  <main>
    ${chaptersHtml}
  </main>
</body>
</html>`;
}
