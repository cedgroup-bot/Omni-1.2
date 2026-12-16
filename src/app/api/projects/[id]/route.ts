import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteOwnedProject, getOwnedProject, updateOwnedProject } from "@/lib/firebase/firestore-rest";
import { getVerifiedSession } from "@/lib/firebase/session";
import { hasJsonContentType, hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

export const dynamic = "force-dynamic";
const input = z.object({ name: z.string().trim().min(1).max(80), description: z.string().trim().max(500) }).strict();

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!hasTrustedRequestOrigin(request)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  if (!hasJsonContentType(request)) return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  const session = await getVerifiedSession();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(id)) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const raw = await request.text();
  if (raw.length > 4096) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = input.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid project details." }, { status: 400 });
  try {
    const existing = await getOwnedProject(session.idToken, session.user.uid, id);
    if (!existing) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    const project = await updateOwnedProject(session.idToken, id, parsed.data);
    return NextResponse.json({ project }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not update your project." }, { status: 503 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!hasTrustedRequestOrigin(request)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  const session = await getVerifiedSession();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(id)) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  try {
    const existing = await getOwnedProject(session.idToken, session.user.uid, id);
    if (!existing) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    await deleteOwnedProject(session.idToken, id);
    return NextResponse.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not delete your project." }, { status: 503 });
  }
}
