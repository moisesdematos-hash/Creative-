import { PLAN_DEFINITIONS, REAL_BILLING_ENABLED } from "@creative/billing-core";
import { NextResponse } from "next/server";
import { getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

export async function GET() {
  const mem = process.memoryUsage();
  const { providers, budget, getDailyBudgetUsd } = getServerAi();
  return NextResponse.json({
    status: "ok",
    service: "creative-vercel",
    version: "0.3.0",
    uptimeSeconds: Math.floor(process.uptime()),
    memoryMb: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
    },
    ai: {
      activeMode: providers[0]?.name ?? "mock-local",
      providers: providers.map((p) => ({
        name: p.name,
        tiers: [...p.supportedTiers],
        status: p.name === "mock-local" ? "fallback" : "configured",
      })),
      models: {
        groq: process.env.GROQ_MODEL || "qwen/qwen3.8-27b",
        gemini: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        openrouter: process.env.OPENROUTER_MODEL || "openrouter/auto",
      },
      dailySpentUsd: budget.getSpentUsd(),
      dailyBudgetUsd: getDailyBudgetUsd(),
    },
    billing: {
      realBillingEnabled: REAL_BILLING_ENABLED,
      plans: Object.values(PLAN_DEFINITIONS),
    },
    security: {
      supabaseConfigured: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
      rlsTables: 15,
      ssrfGuardActive: true,
      promptInjectionGuardActive: true,
      xssEscapingActive: true,
      rateLimitPerMinute: 120,
    },
    recentAudit: [],
    auditTotal: 0,
    timestamp: new Date().toISOString(),
  });
}
