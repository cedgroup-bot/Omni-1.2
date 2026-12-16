import { NextResponse } from "next/server";
import { z } from "zod";
import { createOwnedConversation, listOwnedConversations } from "@/lib/firebase/firestore-rest";
import { getVerifiedSession } from "@/lib/firebase/session";
import { hasJsonContentType, hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getVerifiedSession();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const conversations = await listOwnedConversations(session.idToken, session.user.uid);
    return NextResponse.json({ conversations }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Your conversations are temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!hasTrustedRequestOrigin(request)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  if (!hasJsonContentType(request)) return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  const session = await getVerifiedSession();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const raw = await request.text();
  if (raw.length > 2048) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let body: unknown = {};
  try { body = raw ? JSON.parse(raw) : {}; }
  catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = z.object({ title: z.string().trim().min(1).max(100).optional() }).strict().safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid conversation title." }, { status: 400 });
  try {
    const conversation = await createOwnedConversation(session.idToken, session.user.uid, parsed.data);
    return NextResponse.json(conversation, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not create your conversation." }, { status: 503 });
  }
}
