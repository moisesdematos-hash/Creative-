import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  renderDocumentHtml,
  renderFlowDiagramSvg,
  renderPresentationHtml,
  renderSocialCarouselHtml,
  renderWebsiteHtml,
  SOCIAL_PRESETS,
} from "./index.js";

const BASE_CARDS = [
  {
    id: "550e8400-e29b-41d4-a716-446655440000",
    projectId: "550e8400-e29b-41d4-a716-446655440001",
    orderIndex: 0,
    cardType: "cover" as const,
    layoutId: "hero-centered",
    semanticContent: {
      title: "Inteligência Artificial",
      subtitle: "Estratégia 2026",
      bullets: ["Ponto 1", "Ponto 2"],
    },
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440002",
    projectId: "550e8400-e29b-41d4-a716-446655440001",
    orderIndex: 1,
    cardType: "cta" as const,
    layoutId: "centered-cta",
    semanticContent: {
      title: "Começa Agora",
      subtitle: "Pronto para transformar a criação.",
      body: "Síntese objetiva dos resultados.",
      sourceRefs: ["relatorio.md#sec-1"],
    },
    styleOverrides: {},
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
  },
];

describe("renderer", () => {
  it("escapes unsafe HTML characters to prevent XSS", () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;"
    );
  });

  it("renders self-contained presentation HTML with theme tokens", () => {
    const html = renderPresentationHtml({
      title: "Pitch <IA>",
      themeSlug: "tecnologico",
      cards: BASE_CARDS,
    });

    expect(html).toContain("<title>Pitch &lt;IA&gt; — CREATIVE</title>");
    expect(html).toContain("--creative-bg: #090D16;");
    expect(html).toContain("layout-hero-centered");
    expect(html).toContain("@page");
  });

  it("renders editorial A4 HTML document with Table of Contents and chapters", () => {
    const html = renderDocumentHtml({
      title: "Relatório Anual",
      themeSlug: "editorial",
      cards: BASE_CARDS,
    });

    expect(html).toContain("size: A4;");
    expect(html).toContain("<h2>Índice</h2>");
    expect(html).toContain("Fontes: relatorio.md#sec-1");
  });

  it("renders responsive website HTML with SEO and Open Graph metadata", () => {
    const html = renderWebsiteHtml({
      title: "CREATIVE Launch",
      themeSlug: "moderno",
      description: "Plataforma independente de criação digital.",
      cards: BASE_CARDS,
    });

    expect(html).toContain('<meta property="og:title" content="CREATIVE Launch" />');
    expect(html).toContain('class="cta-btn"');
    expect(html).toContain("width=device-width, initial-scale=1");
  });

  it("renders sized social carousel frames matching presets", () => {
    expect(SOCIAL_PRESETS.length).toBeGreaterThanOrEqual(4);
    const html = renderSocialCarouselHtml({
      title: "Dicas IA",
      themeSlug: "criativo",
      presetId: "instagram-story",
      cards: BASE_CARDS,
    });

    expect(html).toContain("size: 1080px 1920px;");
    expect(html).toContain('data-preset="instagram-story"');
  });

  it("renders accessible declarative SVG flow diagrams", () => {
    const svg = renderFlowDiagramSvg({
      title: "Fluxo de Onboarding",
      themeSlug: "corporativo",
      nodes: [
        { id: "1", label: "Ideia", description: "Prompt simples" },
        { id: "2", label: "Estrutura", description: "Outline IA" },
        { id: "3", label: "Publicação" },
      ],
    });

    expect(svg).toContain("<svg");
    expect(svg).toContain("Fluxo de Onboarding");
    expect(svg).toContain("Estrutura");
    expect(svg).toContain("<polygon");
  });
});
