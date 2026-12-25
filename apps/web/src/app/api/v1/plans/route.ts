import { PLAN_DEFINITIONS, REAL_BILLING_ENABLED } from "@creative/billing-core";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    realBillingEnabled: REAL_BILLING_ENABLED,
    plans: Object.values(PLAN_DEFINITIONS),
  });
}
