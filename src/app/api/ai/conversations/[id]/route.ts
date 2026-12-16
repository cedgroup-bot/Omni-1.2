import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getVerifiedUser } from "@/lib/firebase/session";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(id)) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  const ref = adminDb().collection("aiConversations").doc(id);
  const conversation = await ref.get();
  if (!conversation.exists || conversation.get("ownerUid") !== user.uid) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  const snapshot = await ref.collection("messages").orderBy("createdAt", "asc").limit(100).get();
  const messages = snapshot.docs.map(item => ({
    id: item.id,
    role: item.get("role"),
    content: item.get("content"),
    createdAt: item.get("createdAt")?.toMillis?.() ?? 0,
  }));
  return NextResponse.json({ id, title: conversation.get("title"), messages }, { headers: { "Cache-Control": "no-store" } });
}
