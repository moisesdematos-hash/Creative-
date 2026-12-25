import type { Card } from "@creative/core-schema";
import { getThemeBySlug, themeToCssVariables } from "@creative/design-system";

export * from "./validator.js";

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

export interface SocialPreset {
  id: "instagram-portrait" | "instagram-square" | "instagram-story" | "linkedin-carousel";
  label: string;
  widthPx: number;
  heightPx: number;
  aspectRatio: "4:5" | "1:1" | "9:16";
}

export const SOCIAL_PRESETS: readonly SocialPreset[] = [
  { id: "instagram-portrait", label: "Instagram Carrossel (4:5)", widthPx: 1080, heightPx: 1350, aspectRatio: "4:5" },
  { id: "instagram-square", label: "Instagram Quadrado (1:1)", widthPx: 1080, heightPx: 1080, aspectRatio: "1:1" },
  { id: "instagram-story", label: "Stories / Reels (9:16)", widthPx: 1080, heightPx: 1920, aspectRatio: "9:16" },
  { id: "linkedin-carousel", label: "LinkedIn Documento (4:5)", widthPx: 1080, heightPx: 1350, aspectRatio: "4:5" },
];

export interface DiagramNode {
  id: string;
  label: string;
  description?: string;
}

function buildCssVarBlock(themeSlug: string): { cssVarBlock: string; themeName: string; theme: ReturnType<typeof getThemeBySlug> } {
  const theme = getThemeBySlug(themeSlug);
  const vars = themeToCssVariables(theme.tokens);
  const cssVarBlock = Object.entries(vars)
    .map(([k, v]) => `${k}: ${escapeHtml(v)};`)
    .join("\n      ");
  return { cssVarBlock, themeName: theme.name, theme };
}

/**
 * Generates a self-contained HTML presentation styled with Design System tokens
 * and @page print rules for faithful PDF export.
 */
export function renderPresentationHtml(input: RenderPresentationHtmlInput): string {
  const { cssVarBlock } = buildCssVarBlock(input.themeSlug);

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
    .body { font-size: 20px; line-height: 1.6; margin: 0 0 20px; }
    .bullets { list-style: none; padding: 0; margin: 24px 0 0; display: grid; gap: 14px; }
    .layout-two-column-compare .bullets { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .layout-horizontal-timeline .bullets,
    .layout-synthesis-cards .bullets { grid-template-columns: repeat(3, minmax(0, 1fr)); }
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
    .metric { background: var(--creative-surface); padding: 24px; border-radius: var(--creative-radius); }
    .metric-value { display: block; font-size: 40px; font-weight: 700; color: var(--creative-accent); }
    .metric-label { display: block; font-size: 16px; color: var(--creative-muted); margin-top: 6px; }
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
  const { cssVarBlock, themeName } = buildCssVarBlock(input.themeSlug);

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
    @page { size: A4; margin: 20mm 18mm; }
    body {
      margin: 0 auto;
      max-width: 820px;
      padding: 40px 24px;
      font-family: var(--creative-font-body), Georgia, serif;
      background: var(--creative-bg);
      color: var(--creative-text);
      line-height: 1.65;
    }
    .cover { padding: 80px 0 60px; border-bottom: 2px solid var(--creative-surface); page-break-after: always; }
    .cover h1 { font-family: var(--creative-font-heading), system-ui, sans-serif; font-size: 44px; margin: 0 0 12px; line-height: 1.15; }
    .toc { margin: 32px 0 48px; padding: 24px; background: var(--creative-surface); border-radius: var(--creative-radius); }
    .toc h2 { margin: 0 0 12px; font-size: 18px; }
    .toc ol { margin: 0; padding-left: 18px; }
    .toc a { color: var(--creative-text); text-decoration: none; }
    .chapter { margin-bottom: 48px; }
    .chapter-num { font-size: 12px; text-transform: uppercase; letter-spacing: 0.14em; color: var(--creative-accent); }
    .chapter h2 { font-family: var(--creative-font-heading), system-ui, sans-serif; font-size: 28px; margin: 6px 0 16px; }
    .refs { margin-top: 16px; font-size: 12px; color: var(--creative-muted); }
  </style>
</head>
<body>
  <header class="cover">
    <h1>${escapeHtml(input.title)}</h1>
    <p>Produzido com CREATIVE · Tema ${escapeHtml(themeName)}</p>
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

/**
 * Generates a responsive landing page / website HTML with basic SEO & Open Graph tags.
 */
export function renderWebsiteHtml(
  input: RenderPresentationHtmlInput & { description?: string }
): string {
  const { cssVarBlock } = buildCssVarBlock(input.themeSlug);
  const seoDesc = escapeHtml(
    input.description ?? `${input.title} — página criada com CREATIVE.`
  );

  const navLinks = input.cards
    .filter((c) => c.cardType !== "cover")
    .slice(0, 5)
    .map(
      (c, i) =>
        `<a href="#sec-${i + 1}">${escapeHtml(c.semanticContent.title ?? `Secção ${i + 1}`)}</a>`
    )
    .join("");

  const hero = input.cards[0];
  const rest = input.cards.slice(1);

  const sectionsHtml = rest
    .map((c, i) => {
      const bullets =
        c.semanticContent.bullets && c.semanticContent.bullets.length > 0
          ? `<div class="grid">${c.semanticContent.bullets
              .map((b) => `<div class="card-item">${escapeHtml(b)}</div>`)
              .join("")}</div>`
          : "";
      const ctaBtn =
        c.cardType === "cta"
          ? `<a class="cta-btn" href="#top">Começar agora</a>`
          : "";
      return `<section id="sec-${i + 1}" class="site-section">
      <div class="container">
        <h2>${escapeHtml(c.semanticContent.title ?? `Secção ${i + 1}`)}</h2>
        ${c.semanticContent.subtitle ? `<p class="lead">${escapeHtml(c.semanticContent.subtitle)}</p>` : ""}
        ${bullets}
        ${ctaBtn}
      </div>
    </section>`;
    })
    .join("\n  ");

  return `<!doctype html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(input.title)}</title>
  <meta name="description" content="${seoDesc}" />
  <meta property="og:title" content="${escapeHtml(input.title)}" />
  <meta property="og:description" content="${seoDesc}" />
  <meta property="og:type" content="website" />
  <style>
    :root {
      ${cssVarBlock}
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: var(--creative-font-body), system-ui, sans-serif;
      background: var(--creative-bg);
      color: var(--creative-text);
      line-height: 1.55;
    }
    .container { max-width: 1080px; margin: 0 auto; padding: 0 24px; }
    header.nav {
      border-bottom: 1px solid var(--creative-surface);
      padding: 18px 0;
      position: sticky;
      top: 0;
      background: var(--creative-bg);
    }
    .nav-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .brand { font-weight: 700; letter-spacing: 0.08em; }
    .nav-links { display: flex; gap: 20px; flex-wrap: wrap; }
    .nav-links a { color: var(--creative-muted); text-decoration: none; font-size: 14px; }
    .hero { padding: 96px 0 80px; text-align: center; }
    .hero h1 { font-family: var(--creative-font-heading), system-ui, sans-serif; font-size: clamp(2.2rem, 5vw, 3.6rem); margin: 0 0 16px; }
    .lead { font-size: 1.15rem; color: var(--creative-muted); max-width: 680px; margin: 0 auto; }
    .site-section { padding: 64px 0; border-top: 1px solid var(--creative-surface); }
    .site-section h2 { font-family: var(--creative-font-heading), system-ui, sans-serif; font-size: 2rem; margin: 0 0 12px; text-align: center; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin-top: 28px; }
    .card-item { background: var(--creative-surface); padding: 20px; border-radius: var(--creative-radius); }
    .cta-btn {
      display: inline-block;
      margin-top: 24px;
      background: var(--creative-accent);
      color: var(--creative-bg);
      padding: 12px 24px;
      border-radius: var(--creative-radius);
      text-decoration: none;
      font-weight: 600;
    }
    footer.site-footer { text-align: center; padding: 36px 24px; font-size: 13px; color: var(--creative-muted); border-top: 1px solid var(--creative-surface); }
  </style>
</head>
<body id="top">
  <header class="nav">
    <div class="container nav-inner">
      <span class="brand">${escapeHtml(input.title)}</span>
      <nav class="nav-links">${navLinks}</nav>
    </div>
  </header>
  <main>
    <section class="hero">
      <div class="container">
        <h1>${escapeHtml(hero?.semanticContent.title ?? input.title)}</h1>
        ${hero?.semanticContent.subtitle ? `<p class="lead">${escapeHtml(hero.semanticContent.subtitle)}</p>` : ""}
      </div>
    </section>
    ${sectionsHtml}
  </main>
  <footer class="site-footer">Criado com CREATIVE</footer>
</body>
</html>`;
}

/**
 * Generates sized Social Studio carousel HTML ready for batch PNG/PDF rendering.
 */
export function renderSocialCarouselHtml(
  input: RenderPresentationHtmlInput & { presetId: SocialPreset["id"] }
): string {
  const preset = SOCIAL_PRESETS.find((p) => p.id === input.presetId) ?? SOCIAL_PRESETS[0]!;
  const { cssVarBlock } = buildCssVarBlock(input.themeSlug);

  const frames = input.cards
    .map(
      (c, i) => `<article class="social-frame" data-preset="${preset.id}">
      <span class="counter">${i + 1} / ${input.cards.length}</span>
      <h2>${escapeHtml(c.semanticContent.title ?? `Card ${i + 1}`)}</h2>
      ${c.semanticContent.subtitle ? `<p>${escapeHtml(c.semanticContent.subtitle)}</p>` : ""}
      ${
        c.semanticContent.bullets && c.semanticContent.bullets.length > 0
          ? `<ul>${c.semanticContent.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`
          : ""
      }
    </article>`
    )
    .join("\n  ");

  return `<!doctype html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(input.title)} — ${escapeHtml(preset.label)}</title>
  <style>
    :root { ${cssVarBlock} }
    @page { size: ${preset.widthPx}px ${preset.heightPx}px; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #e5e5e5; font-family: var(--creative-font-body), system-ui, sans-serif; }
    .social-frame {
      width: ${preset.widthPx}px;
      height: ${preset.heightPx}px;
      margin: 24px auto;
      padding: 80px;
      background: var(--creative-bg);
      color: var(--creative-text);
      display: flex;
      flex-direction: column;
      justify-content: center;
      position: relative;
      page-break-after: always;
    }
    .counter { position: absolute; top: 48px; right: 64px; font-size: 24px; color: var(--creative-muted); }
    h2 { font-family: var(--creative-font-heading), system-ui, sans-serif; font-size: 64px; line-height: 1.1; margin: 0 0 28px; }
    p { font-size: 34px; color: var(--creative-muted); margin: 0 0 28px; line-height: 1.4; }
    ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 20px; }
    li { background: var(--creative-surface); padding: 28px 32px; border-radius: var(--creative-radius); border-left: 8px solid var(--creative-accent); font-size: 32px; }
    @media print { body { background: var(--creative-bg); } .social-frame { margin: 0; } }
  </style>
</head>
<body>
  ${frames}
</body>
</html>`;
}

/**
 * Generates a declarative SVG flow diagram styled with Design System tokens.
 */
export function renderFlowDiagramSvg(params: {
  title: string;
  themeSlug: string;
  nodes: DiagramNode[];
}): string {
  const { theme } = buildCssVarBlock(params.themeSlug);
  const nodeWidth = 220;
  const nodeHeight = 88;
  const gap = 56;
  const padX = 48;
  const width = Math.max(
    420,
    padX * 2 + params.nodes.length * nodeWidth + Math.max(0, params.nodes.length - 1) * gap
  );
  const height = 240;

  const elements = params.nodes
    .map((node, i) => {
      const x = padX + i * (nodeWidth + gap);
      const y = 96;
      const arrow =
        i < params.nodes.length - 1
          ? `<line x1="${x + nodeWidth}" y1="${y + nodeHeight / 2}" x2="${x + nodeWidth + gap - 8}" y2="${y + nodeHeight / 2}" stroke="${escapeHtml(theme.tokens.colors.accent)}" stroke-width="3" />
    <polygon points="${x + nodeWidth + gap - 10},${y + nodeHeight / 2 - 7} ${x + nodeWidth + gap},${y + nodeHeight / 2} ${x + nodeWidth + gap - 10},${y + nodeHeight / 2 + 7}" fill="${escapeHtml(theme.tokens.colors.accent)}" />`
          : "";

      return `<g>
      <rect x="${x}" y="${y}" width="${nodeWidth}" height="${nodeHeight}" rx="${theme.tokens.spacing.radiusPx}" fill="${escapeHtml(theme.tokens.colors.surface)}" stroke="${escapeHtml(theme.tokens.colors.accent)}" stroke-width="2" />
      <text x="${x + nodeWidth / 2}" y="${y + (node.description ? 38 : 50)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="${escapeHtml(theme.tokens.colors.text)}">${escapeHtml(node.label)}</text>
      ${
        node.description
          ? `<text x="${x + nodeWidth / 2}" y="${y + 62}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="${escapeHtml(theme.tokens.colors.mutedText)}">${escapeHtml(node.description)}</text>`
          : ""
      }
    </g>
    ${arrow}`;
    })
    .join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(params.title)}">
  <rect width="${width}" height="${height}" fill="${escapeHtml(theme.tokens.colors.background)}" rx="12" />
  <text x="${padX}" y="50" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="${escapeHtml(theme.tokens.colors.text)}">${escapeHtml(params.title)}</text>
  ${elements}
</svg>`;
}
