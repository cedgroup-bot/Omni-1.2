import { NextResponse } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import { getVerifiedUser } from "@/lib/firebase/session";
import { hasJsonContentType, hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

const schema = z.object({
  provider: z.enum(["openai", "anthropic", "google"]).default("openai"),
  model: z.string().min(1).max(120),
  conversationId: z.string().regex(/^[A-Za-z0-9_-]{10,40}$/),
  message: z.string().trim().min(1).max(20000),
});

async function consumeRateLimit(uid: string) {
  const ref = adminDb().collection("aiRateLimits").doc(uid);
  return adminDb().runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const now = Timestamp.now();
    const windowStart = snapshot.get("windowStartedAt") as Timestamp | undefined;
    const count = snapshot.get("requestCount") as number | undefined;
    const expired = !windowStart || now.toMillis() - windowStart.toMillis() >= 60_000;
    const nextCount = expired ? 1 : (count || 0) + 1;
    transaction.set(ref, {
      windowStartedAt: expired ? now : windowStart,
      requestCount: nextCount,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return nextCount <= 10;
  });
}

export async function POST(request: Request) {
  if (!hasTrustedRequestOrigin(request)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  if (!hasJsonContentType(request)) return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const rawBody = await request.text();
  if (rawBody.length > 512_000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });

  let json: unknown;
  try { json = JSON.parse(rawBody); }
  catch { return NextResponse.json({ error: "Request must contain valid JSON." }, { status: 400 }); }

  const parsed = schema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { provider, model, message, conversationId } = parsed.data;
  const conversationRef = adminDb().collection("aiConversations").doc(conversationId);
  const conversation = await conversationRef.get();
  if (!conversation.exists || conversation.get("ownerUid") !== user.uid) {
    return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  }
  // Prevent unexpected provider charges: external AI calls are opt-in, never enabled by API keys alone.
  if (process.env.OMNI_AI_ENABLED !== "true") {
    return NextResponse.json({ error: "AI is disabled in zero-billing mode. External model calls require explicit opt-in." }, { status: 503 });
  }
  const historySnapshot = await conversationRef.collection("messages").orderBy("createdAt", "desc").limit(38).get();
  const messages = historySnapshot.docs.reverse().map(item => ({ role: item.get("role") as "user" | "assistant", content: item.get("content") as string }));
  messages.push({ role: "user", content: message });
  const inputCharacters = message.length;
  let endpoint = "";
  let apiKey = "";
  let body: Record<string, unknown>;

  if (provider === "openai") {
    apiKey = process.env.OPENAI_API_KEY || "";
    endpoint = "https://api.openai.com/v1/chat/completions";
    body = { model, messages, stream: false };
  } else if (provider === "anthropic") {
    apiKey = process.env.ANTHROPIC_API_KEY || "";
    endpoint = "https://api.anthropic.com/v1/messages";
    const system = messages.filter(m => m.role === "system").map(m => m.content).join("\n");
    body = { model, max_tokens: 2048, system, messages: messages.filter(m => m.role !== "system") };
  } else {
    apiKey = process.env.GOOGLE_AI_API_KEY || "";
    endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const systemInstruction = messages.filter(m => m.role === "system").map(m => m.content).join("\n");
    body = {
      ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
      contents: messages.filter(m => m.role !== "system").map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    };
  }

  if (!apiKey) return NextResponse.json({ error: `${provider} provider is not configured on the server.` }, { status: 503 });

  try {
    if (!await consumeRateLimit(user.uid)) {
      return NextResponse.json({ error: "Rate limit reached. Maximum 10 requests per minute." }, { status: 429 });
    }
  } catch {
    return NextResponse.json({ error: "Usage controls are unavailable. Try again later." }, { status: 503 });
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (provider === "openai") headers.Authorization = `Bearer ${apiKey}`;
  if (provider === "anthropic") {
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
  }
  if (provider === "google") headers["x-goog-api-key"] = apiKey;

  let upstream: Response;
  let payload: unknown;
  try {
    upstream = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    payload = await upstream.json().catch(() => ({}));
  } catch {
    return NextResponse.json({ error: "The model provider could not be reached." }, { status: 502 });
  }

  try {
    await adminDb().collection("usageEvents").add({
      userId: user.uid,
      provider,
      model,
      statusCode: upstream.status,
      inputCharacters,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error("Omni usage event could not be recorded:", error);
  }

  if (!upstream.ok) return NextResponse.json({ error: "The model provider request failed.", providerStatus: upstream.status }, { status: 502 });

  let answer = "";
  const data = payload as {
    choices?: Array<{ message?: { content?: string } }>;
    content?: Array<{ text?: string }>;
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  if (provider === "openai") answer = data.choices?.[0]?.message?.content || "";
  else if (provider === "anthropic") answer = data.content?.map(part => part.text || "").join("\\n") || "";
  else answer = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\\n") || "";
  if (!answer) return NextResponse.json({ error: "The provider returned no readable answer." }, { status: 502 });

  const userMessage = message;
  const messageCollection = conversationRef.collection("messages");
  try {
    await adminDb().runTransaction(async transaction => {
      const current = await transaction.get(conversationRef);
      if (!current.exists || current.get("ownerUid") !== user.uid) throw new Error("Conversation not found.");
      const count = await transaction.get(messageCollection.limit(100));
      if (count.size >= 100) throw new Error("Conversation message limit reached.");
      const userRef = messageCollection.doc();
      const assistantRef = messageCollection.doc();
      transaction.create(userRef, { role: "user", content: userMessage, createdAt: FieldValue.serverTimestamp() });
      transaction.create(assistantRef, { role: "assistant", content: answer, createdAt: FieldValue.serverTimestamp() });
      transaction.update(conversationRef, {
        title: current.get("title") === "New conversation" ? userMessage.slice(0, 72) : current.get("title"),
        updatedAt: FieldValue.serverTimestamp(),
      });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: message === "Conversation message limit reached." ? message : "Could not securely save this conversation." }, { status: 503 });
  }

  return NextResponse.json({ provider, model, conversationId, result: payload });
}
