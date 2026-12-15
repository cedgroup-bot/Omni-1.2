import { NextResponse } from "next/server";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import { getVerifiedUser } from "@/lib/firebase/session";

const schema = z.object({
  provider: z.enum(["openai", "anthropic", "google"]).default("openai"),
  model: z.string().min(1).max(120),
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().min(1).max(20000),
  })).min(1).max(40).refine(messages => messages.some(message => message.role === "user"), {
    message: "At least one user message is required.",
  }),
});

const MINUTE_LIMIT = 10;
const DAILY_LIMIT = 100;
const DEFAULT_OUTPUT_LIMIT = 2048;

function allowedModels(provider: "openai" | "anthropic" | "google"): string[] {
  const key = provider === "openai" ? "AI_ALLOWED_MODELS_OPENAI"
    : provider === "anthropic" ? "AI_ALLOWED_MODELS_ANTHROPIC" : "AI_ALLOWED_MODELS_GOOGLE";
  return (process.env[key] || "").split(",").map(model => model.trim()).filter(Boolean);
}

function maxOutputTokens(): number {
  const parsed = Number.parseInt(process.env.AI_MAX_OUTPUT_TOKENS || "", 10);
  return Number.isFinite(parsed) ? Math.min(4096, Math.max(256, parsed)) : DEFAULT_OUTPUT_LIMIT;
}

async function consumeRateLimit(uid: string) {
  const ref = adminDb().collection("aiRateLimits").doc(uid);
  return adminDb().runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const now = Timestamp.now();
    const start = snapshot.get("windowStartedAt") as Timestamp | undefined;
    const count = snapshot.get("requestCount") as number | undefined;
    const day = now.toDate().toISOString().slice(0, 10);
    const priorDay = snapshot.get("dailyDate") as string | undefined;
    const dailyCount = snapshot.get("dailyRequestCount") as number | undefined;
    const expired = !start || now.toMillis() - start.toMillis() >= 60_000;
    const nextMinute = expired ? 1 : (count || 0) + 1;
    const nextDaily = priorDay === day ? (dailyCount || 0) + 1 : 1;
    const allowed = nextMinute <= MINUTE_LIMIT && nextDaily <= DAILY_LIMIT;
    if (allowed) transaction.set(ref, {
      windowStartedAt: expired ? now : start,
      requestCount: nextMinute,
      dailyDate: day,
      dailyRequestCount: nextDaily,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return allowed;
  });
}

export async function POST(request: Request) {
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const rawBody = await request.text();
  if (rawBody.length > 512_000) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let json: unknown;
  try { json = JSON.parse(rawBody); }
  catch { return NextResponse.json({ error: "Request must contain valid JSON." }, { status: 400 }); }

  const parsed = schema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { provider, model, messages } = parsed.data;

  const modelAllowlist = allowedModels(provider);
  if (!modelAllowlist.length) return NextResponse.json({ error: `No model allowlist is configured for ${provider}.` }, { status: 503 });
  if (!modelAllowlist.includes(model)) return NextResponse.json({ error: "The requested model is not allowed." }, { status: 400 });

  const inputCharacters = messages.reduce((sum, message) => sum + message.content.length, 0);
  const tokenCap = maxOutputTokens();
  const system = process.env.AI_SYSTEM_PROMPT?.trim()
    || "You are Omni, a helpful AI assistant. Respond accurately, clearly, and safely.";
  let endpoint = "";
  let apiKey = "";
  let body: Record<string, unknown>;

  if (provider === "openai") {
    apiKey = process.env.OPENAI_API_KEY || "";
    endpoint = "https://api.openai.com/v1/chat/completions";
    body = { model, messages: [{ role: "system", content: system }, ...messages], max_tokens: tokenCap, stream: false };
  } else if (provider === "anthropic") {
    apiKey = process.env.ANTHROPIC_API_KEY || "";
    endpoint = "https://api.anthropic.com/v1/messages";
    body = { model, max_tokens: tokenCap, system, messages };
  } else {
    apiKey = process.env.GOOGLE_AI_API_KEY || "";
    endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    body = {
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: tokenCap },
    };
  }
  if (!apiKey) return NextResponse.json({ error: `${provider} provider is not configured on the server.` }, { status: 503 });

  try {
    if (!await consumeRateLimit(user.uid)) return NextResponse.json({
      error: "Usage limit reached: 10 requests per minute and 100 requests per UTC day.",
    }, { status: 429 });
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
      method: "POST", headers, body: JSON.stringify(body), cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    payload = await upstream.json().catch(() => ({}));
  } catch {
    return NextResponse.json({ error: "The model provider could not be reached." }, { status: 502 });
  }

  try {
    await adminDb().collection("usageEvents").add({
      userId: user.uid, provider, model, statusCode: upstream.status, inputCharacters,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error("Omni usage event could not be recorded:", error);
  }
  if (!upstream.ok) return NextResponse.json({ error: "The model provider request failed.", providerStatus: upstream.status }, { status: 502 });
  return NextResponse.json({ provider, model, result: payload });
}
