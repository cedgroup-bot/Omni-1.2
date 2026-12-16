import { NextResponse } from "next/server";
import { evaluateOmniHealth } from "@/lib/health/status.mjs";

export const dynamic = "force-dynamic";

export async function GET() {
  const health = evaluateOmniHealth(process.env);
  return NextResponse.json(
    {
      ...health,
      service: "omni-1-2",
      timestamp: new Date().toISOString(),
    },
    { status: health.status, headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
