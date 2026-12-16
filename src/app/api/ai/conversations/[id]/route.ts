import { NextResponse } from "next/server";
import { getOwnedConversation, listOwnedConversationMessages } from "@/lib/firebase/firestore-rest";
import { getVerifiedSession } from "@/lib/firebase/session";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getVerifiedSession();
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(id)) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  try {
    const conversation = await getOwnedConversation(session.idToken, session.user.uid, id);
    if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    const messages = await listOwnedConversationMessages(session.idToken, id);
    return NextResponse.json({ ...conversation, messages }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Your conversation is temporarily unavailable." }, { status: 503 });
  }
}
