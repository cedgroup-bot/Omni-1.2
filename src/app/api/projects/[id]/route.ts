import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import { getVerifiedUser } from "@/lib/firebase/session";
import { hasJsonContentType, hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

export const dynamic = "force-dynamic";
const input = z.object({ name: z.string().trim().min(1).max(80), description: z.string().trim().max(500) }).strict();

async function ownedProject(id: string, uid: string) {
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(id)) return null;
  const ref = adminDb().collection("projects").doc(id);
  const snapshot = await ref.get();
  return snapshot.exists && snapshot.get("ownerUid") === uid ? ref : null;
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!hasTrustedRequestOrigin(request)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  if (!hasJsonContentType(request)) return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  const ref = await ownedProject(id, user.uid);
  if (!ref) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const raw = await request.text();
  if (raw.length > 4096) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = input.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid project details." }, { status: 400 });
  await ref.update({ ...parsed.data, updatedAt: FieldValue.serverTimestamp() });
  return NextResponse.json({ project: { id, ...parsed.data } }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!hasTrustedRequestOrigin(request)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  const ref = await ownedProject(id, user.uid);
  if (!ref) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  await ref.delete();
  return NextResponse.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
}
