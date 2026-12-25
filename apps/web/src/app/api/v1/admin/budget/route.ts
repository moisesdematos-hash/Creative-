import { NextResponse } from "next/server";
import { getServerAi } from "@/lib/server-ai";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  const body = await req.json();
  const val = Number(body.dailyBudgetUsd);
  if (!Number.isFinite(val) || val < 0 || val > 100) {
    return NextResponse.json({ error: "validation_error" }, { status: 400 });
  }
  const { setDailyBudgetUsd, budget } = getServerAi();
  setDailyBudgetUsd(val);
  return NextResponse.json({ dailyBudgetUsd: val, dailySpentUsd: budget.getSpentUsd() });
}
