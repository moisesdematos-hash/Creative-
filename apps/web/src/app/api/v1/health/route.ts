import { NextResponse } from "next/server";
import { getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

export async function GET() {
  const { providers } = getServerAi();
  return NextResponse.json({
    status: "ok",
    service: "creative-web-api",
    aiMode: providers[0]?.name ?? "mock-local",
    aiProviders: providers.map((p) => p.name),
    timestamp: new Date().toISOString(),
  });
}
