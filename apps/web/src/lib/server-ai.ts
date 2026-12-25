import {
  AiGateway,
  createConfiguredProviders,
  DailyBudgetGuard,
} from "@creative/ai-gateway";
import { getThemeBySlug } from "@creative/design-system";

let cachedBudget: DailyBudgetGuard | null = null;
let activeBudgetUsd = Number(process.env.AI_DAILY_BUDGET_USD || "1") || 1;

export function getServerAi() {
  const providers = createConfiguredProviders({
    groqApiKey: process.env.GROQ_API_KEY?.trim() || undefined,
    groqModel: process.env.GROQ_MODEL?.trim() || "qwen/qwen3.8-27b",
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() || undefined,
    geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
    openRouterApiKey: process.env.OPENROUTER_API_KEY?.trim() || undefined,
    openRouterModel: process.env.OPENROUTER_MODEL?.trim() || "openrouter/auto",
    providerOrder: process.env.AI_PROVIDER_ORDER || "groq,gemini,openrouter,mock",
  });

  if (!cachedBudget) {
    cachedBudget = new DailyBudgetGuard(activeBudgetUsd);
  }

  const gateway = new AiGateway({
    providers,
    maxRetriesPerProvider: 1,
    onUsage: (u) => cachedBudget?.recordSpend(u.estimatedCostUsd),
  });

  return {
    providers,
    gateway,
    budget: cachedBudget,
    getDailyBudgetUsd: () => activeBudgetUsd,
    setDailyBudgetUsd: (val: number) => {
      activeBudgetUsd = val;
      cachedBudget = new DailyBudgetGuard(val);
    },
  };
}

function escapeXml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function generateServerSvgArtwork(topic: string, themeSlug: string): string {
  const theme = getThemeBySlug(themeSlug);
  const w = 1200;
  const h = 630;
  const seed = hashSeed(`${topic}:${theme.slug}`);
  const accent = theme.tokens.colors.accent;
  const secondary = theme.tokens.colors.secondary;
  const bg = theme.tokens.colors.background;
  const surface = theme.tokens.colors.surface;
  const text = theme.tokens.colors.text;
  const cx1 = 220 + (seed % 320);
  const cy1 = 150 + ((seed >> 3) % 180);
  const cx2 = 760 + ((seed >> 5) % 280);
  const cy2 = 280 + ((seed >> 7) % 220);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg}"/><stop offset="100%" stop-color="${surface}"/></linearGradient>
    <radialGradient id="orb1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${accent}" stop-opacity="0.52"/><stop offset="100%" stop-color="${accent}" stop-opacity="0"/></radialGradient>
    <radialGradient id="orb2" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${secondary}" stop-opacity="0.42"/><stop offset="100%" stop-color="${secondary}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <circle cx="${cx1}" cy="${cy1}" r="240" fill="url(#orb1)"/>
  <circle cx="${cx2}" cy="${cy2}" r="220" fill="url(#orb2)"/>
  <text x="80" y="${h - 70}" font-family="system-ui, sans-serif" font-size="34" font-weight="800" fill="${text}" fill-opacity="0.9">${escapeXml(topic.slice(0, 46))}</text>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}
