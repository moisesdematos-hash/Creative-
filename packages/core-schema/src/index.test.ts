import { describe, expect, it } from "vitest";
import {
  createProjectInputSchema,
  createWorkspaceInputSchema,
  themeTokensSchema,
} from "./index.js";

describe("core-schema", () => {
  it("accepts valid workspace input", () => {
    const parsed = createWorkspaceInputSchema.parse({
      name: "Studio Creative",
      slug: "studio-creative",
    });
    expect(parsed.slug).toBe("studio-creative");
  });

  it("rejects invalid workspace slug", () => {
    const res = createWorkspaceInputSchema.safeParse({
      name: "Studio Creative",
      slug: "Studio Invalid!",
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid project input", () => {
    const res = createProjectInputSchema.safeParse({
      workspaceId: "550e8400-e29b-41d4-a716-446655440000",
      title: "Pitch Deck IA 2026",
      type: "presentation",
      aspectRatio: "16:9",
      prompt: "Cria uma apresentação executiva sobre IA.",
    });
    expect(res.success).toBe(true);
  });

  it("validates theme tokens", () => {
    const res = themeTokensSchema.safeParse({
      colors: {
        primary: "#111827",
        secondary: "#4F46E5",
        background: "#FFFFFF",
        surface: "#F9FAFB",
        text: "#111827",
        mutedText: "#6B7280",
        accent: "#0EA5E9",
      },
      typography: {
        headingFont: "Inter",
        bodyFont: "Inter",
        scaleRatio: 1.25,
      },
      spacing: {
        unitPx: 8,
        radiusPx: 12,
      },
      imageStyle: "editorial photography",
    });
    expect(res.success).toBe(true);
  });
});
