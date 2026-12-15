import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json({ error: "Legacy Firebase sessions are disabled. Please sign in again." }, { status: 410 });
}