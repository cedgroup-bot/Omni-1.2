import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import { getVerifiedUser } from "@/lib/firebase/session";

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
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = z.object({ title: z.string().trim().min(1).max(100).optional() }).safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid conversation title." }, { status: 400 });
  const ref = await adminDb().collection("aiConversations").add({
    ownerUid: user.uid,
    title: parsed.data.title || "New conversation",
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return NextResponse.json({ id: ref.id, title: parsed.data.title || "New conversation" }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
