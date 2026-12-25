import { describe, expect, it } from "vitest";
import { escapeHtml, renderPresentationHtml } from "./index.js";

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
      cards: [
        {
          id: "550e8400-e29b-41d4-a716-446655440000",
          projectId: "550e8400-e29b-41d4-a716-446655440001",
          orderIndex: 0,
          cardType: "cover",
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
      ],
    });

    expect(html).toContain("<title>Pitch &lt;IA&gt; — CREATIVE</title>");
    expect(html).toContain("--creative-bg: #090D16;");
    expect(html).toContain("layout-hero-centered");
    expect(html).toContain("@page");
    expect(html).toContain("Ponto 1");
  });
});
