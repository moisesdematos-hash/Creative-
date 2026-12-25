import type { ThemeTokens } from "@creative/core-schema";

export interface SystemTheme {
  slug: string;
  name: string;
  description: string;
  tokens: ThemeTokens;
}

export const SYSTEM_THEMES: readonly SystemTheme[] = [
  {
    slug: "minimalista",
    name: "Minimalista",
    description: "Clareza absoluta, amplo espaço em branco e foco tipográfico.",
    tokens: {
      colors: {
        primary: "#111827",
        secondary: "#374151",
        background: "#FFFFFF",
        surface: "#F9FAFB",
        text: "#111827",
        mutedText: "#4B5563",
        accent: "#111827",
      },
      typography: { headingFont: "Inter", bodyFont: "Inter", scaleRatio: 1.25 },
      spacing: { unitPx: 8, radiusPx: 8 },
      imageStyle: "minimal editorial photography",
    },
  },
  {
    slug: "corporativo",
    name: "Corporativo",
    description: "Hierarquia executiva limpa com foco em credibilidade e dados.",
    tokens: {
      colors: {
        primary: "#0F172A",
        secondary: "#1D4ED8",
        background: "#FFFFFF",
        surface: "#F1F5F9",
        text: "#0F172A",
        mutedText: "#475569",
        accent: "#1D4ED8",
      },
      typography: { headingFont: "Plus Jakarta Sans", bodyFont: "Inter", scaleRatio: 1.25 },
      spacing: { unitPx: 8, radiusPx: 8 },
      imageStyle: "clean corporate photography",
    },
  },
  {
    slug: "editorial",
    name: "Editorial",
    description: "Tipografia serifada clássica com ritmo de revista premium.",
    tokens: {
      colors: {
        primary: "#1C1917",
        secondary: "#57534E",
        background: "#FAF8F5",
        surface: "#F3EFEA",
        text: "#1C1917",
        mutedText: "#57534E",
        accent: "#92400E",
      },
      typography: { headingFont: "Playfair Display", bodyFont: "Source Serif 4", scaleRatio: 1.333 },
      spacing: { unitPx: 8, radiusPx: 4 },
      imageStyle: "warm magazine editorial",
    },
  },
  {
    slug: "luxo",
    name: "Luxo",
    description: "Alto contraste escuro com apontamentos dourados sofisticados.",
    tokens: {
      colors: {
        primary: "#0B0B0F",
        secondary: "#D4AF37",
        background: "#0B0B0F",
        surface: "#15151C",
        text: "#F5F5F7",
        mutedText: "#A1A1AA",
        accent: "#D4AF37",
      },
      typography: { headingFont: "Cormorant Garamond", bodyFont: "Inter", scaleRatio: 1.333 },
      spacing: { unitPx: 8, radiusPx: 4 },
      imageStyle: "high-contrast luxury studio",
    },
  },
  {
    slug: "moderno",
    name: "Moderno",
    description: "Equilíbrio contemporâneo com acentos índigo e cantos suaves.",
    tokens: {
      colors: {
        primary: "#18181B",
        secondary: "#4F46E5",
        background: "#FFFFFF",
        surface: "#F4F4F5",
        text: "#18181B",
        mutedText: "#52525B",
        accent: "#4F46E5",
      },
      typography: { headingFont: "Plus Jakarta Sans", bodyFont: "Inter", scaleRatio: 1.25 },
      spacing: { unitPx: 8, radiusPx: 14 },
      imageStyle: "contemporary architectural",
    },
  },
  {
    slug: "tecnologico",
    name: "Tecnológico",
    description: "Estética escura precisa pensada para produto digital e IA.",
    tokens: {
      colors: {
        primary: "#E2E8F0",
        secondary: "#38BDF8",
        background: "#090D16",
        surface: "#111827",
        text: "#F8FAFC",
        mutedText: "#94A3B8",
        accent: "#38BDF8",
      },
      typography: { headingFont: "Space Grotesk", bodyFont: "Inter", scaleRatio: 1.25 },
      spacing: { unitPx: 8, radiusPx: 12 },
      imageStyle: "clean dark tech visual",
    },
  },
  {
    slug: "educativo",
    name: "Educativo",
    description: "Leitura didática clara e confortável para aulas e manuais.",
    tokens: {
      colors: {
        primary: "#1E293B",
        secondary: "#0F766E",
        background: "#FFFFFF",
        surface: "#F0FDFA",
        text: "#1E293B",
        mutedText: "#475569",
        accent: "#0F766E",
      },
      typography: { headingFont: "Nunito Sans", bodyFont: "Inter", scaleRatio: 1.2 },
      spacing: { unitPx: 8, radiusPx: 12 },
      imageStyle: "clear friendly illustration",
    },
  },
  {
    slug: "criativo",
    name: "Criativo",
    description: "Direção artística vibrante para campanhas, marcas e social.",
    tokens: {
      colors: {
        primary: "#1E1B4B",
        secondary: "#BE185D",
        background: "#FFFBFB",
        surface: "#FDF2F8",
        text: "#1E1B4B",
        mutedText: "#4B5563",
        accent: "#6D28D9",
      },
      typography: { headingFont: "Sora", bodyFont: "Inter", scaleRatio: 1.3 },
      spacing: { unitPx: 8, radiusPx: 18 },
      imageStyle: "vibrant art direction",
    },
  },
  {
    slug: "institucional",
    name: "Institucional",
    description: "Sobriedade formal para relatórios oficiais e instituições.",
    tokens: {
      colors: {
        primary: "#1E3A5F",
        secondary: "#334155",
        background: "#FFFFFF",
        surface: "#F8FAFC",
        text: "#0F172A",
        mutedText: "#475569",
        accent: "#0369A1",
      },
      typography: { headingFont: "Merriweather", bodyFont: "Inter", scaleRatio: 1.25 },
      spacing: { unitPx: 8, radiusPx: 6 },
      imageStyle: "formal institutional photography",
    },
  },
];

export function getThemeBySlug(slug: string): SystemTheme {
  return (
    SYSTEM_THEMES.find((t) => t.slug === slug) ??
    SYSTEM_THEMES[0]!
  );
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function channelLuminance(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

export function getContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = getRelativeLuminance(foregroundHex);
  const l2 = getRelativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export interface ContrastReport {
  textOnBackground: number;
  mutedOnBackground: number;
  passesWcagAA: boolean;
}

export function validateThemeContrast(tokens: ThemeTokens): ContrastReport {
  const textOnBackground = getContrastRatio(tokens.colors.text, tokens.colors.background);
  const mutedOnBackground = getContrastRatio(tokens.colors.mutedText, tokens.colors.background);
  return {
    textOnBackground,
    mutedOnBackground,
    passesWcagAA: textOnBackground >= 4.5 && mutedOnBackground >= 4.5,
  };
}

export function themeToCssVariables(tokens: ThemeTokens): Record<string, string> {
  return {
    "--creative-primary": tokens.colors.primary,
    "--creative-secondary": tokens.colors.secondary,
    "--creative-bg": tokens.colors.background,
    "--creative-surface": tokens.colors.surface,
    "--creative-text": tokens.colors.text,
    "--creative-muted": tokens.colors.mutedText,
    "--creative-accent": tokens.colors.accent,
    "--creative-font-heading": tokens.typography.headingFont,
    "--creative-font-body": tokens.typography.bodyFont,
    "--creative-scale-ratio": String(tokens.typography.scaleRatio),
    "--creative-unit": `${tokens.spacing.unitPx}px`,
    "--creative-radius": `${tokens.spacing.radiusPx}px`,
  };
}
