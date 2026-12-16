import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import { getVerifiedUser } from "@/lib/firebase/session";
import { hasJsonContentType, hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const snapshot = await adminDb().collection("aiConversations")
    .where("ownerUid", "==", user.uid).limit(50).get();
  const conversations = snapshot.docs.map(item => ({
    id: item.id,
    title: item.get("title") as string,
    updatedAt: item.get("updatedAt")?.toMillis?.() ?? 0,
  })).sort((a,b) => b.updatedAt-a.updatedAt);
  return NextResponse.json({ conversations }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!hasTrustedRequestOrigin(request)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  if (!hasJsonContentType(request)) return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const raw = await request.text();
  if (raw.length > 2048) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let body: unknown = {};
  try { body = raw ? JSON.parse(raw) : {}; } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = z.object({ title: z.string().trim().min(1).max(100).optional() }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid conversation title." }, { status: 400 });
  const ref = await adminDb().collection("aiConversations").add({
    ownerUid: user.uid,
    title: parsed.data.title || "New conversation",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return NextResponse.json({ id: ref.id, title: parsed.data.title || "New conversation" }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
