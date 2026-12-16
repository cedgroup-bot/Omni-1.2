import { NextResponse } from "next/server";
import { z } from "zod";
import { createOwnedProject, listOwnedProjects } from "@/lib/firebase/firestore-rest";
import { getVerifiedSession } from "@/lib/firebase/session";
import { hasJsonContentType, hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

export const dynamic = "force-dynamic";
const projectInput = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).default(""),
}).strict();

export async function GET() {
  const session = await getVerifiedSession();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const projects = await listOwnedProjects(session.idToken, session.user.uid);
    return NextResponse.json({ projects }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Your projects are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!hasTrustedRequestOrigin(request)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  if (!hasJsonContentType(request)) return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  const session = await getVerifiedSession();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const raw = await request.text();
  if (raw.length > 4096) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = projectInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Provide a project name up to 80 characters and description up to 500 characters." }, { status: 400 });
  try {
    const project = await createOwnedProject(session.idToken, session.user.uid, parsed.data);
    return NextResponse.json({ project }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not create your project." }, { status: 503 });
  }
}
