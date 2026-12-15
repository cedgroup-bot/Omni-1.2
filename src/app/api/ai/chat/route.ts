import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  provider: z.enum(["openai", "anthropic", "google"]).default("openai"),
  model: z.string().min(1).max(120),
  messages: z.array(z.object({
    role: z.enum(["system", "user", "assistant"]),
    content: z.string().min(1).max(20000),
  })).min(1).max(40).refine(messages => messages.some(message => message.role !== "system"), {
    message: "At least one user or assistant message is required.",
  }),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = error ? null : data?.claims;
  if (!claims?.sub) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const rawBody = await request.text();
  if (rawBody.length > 512_000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Request must contain valid JSON." }, { status: 400 });
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { provider, model, messages } = parsed.data;
  const inputCharacters = messages.reduce((total, message) => total + message.content.length, 0);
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
    const systemInstruction = messages.filter(m => m.role === "system").map(m => m.content).join("\\n");
    body = {
      ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
      contents: messages.filter(m => m.role !== "system").map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    };
  }

  if (!apiKey) return NextResponse.json({ error: `${provider} provider is not configured on the server.` }, { status: 503 });

  // Validate the request and provider configuration before charging the user's rate limit.
  const { data: rateAllowed, error: rateLimitError } = await supabase.rpc("consume_ai_rate_limit");
  if (rateLimitError) {
    return NextResponse.json({ error: "Usage controls are unavailable. Try again later." }, { status: 503 });
  }
  if (rateAllowed !== true) {
    return NextResponse.json({ error: "Rate limit reached. Maximum 10 requests per minute." }, { status: 429 });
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

  const { error: usageError } = await supabase.from("usage_events").insert({
    user_id: claims.sub,
    provider,
    model,
    status_code: upstream.status,
    input_characters: inputCharacters,
  });
  if (usageError) {
    // Usage reporting must not turn a successful provider response into a failed chat.
    console.error("Omni usage event could not be recorded:", usageError.message);
  }

  if (!upstream.ok) {
    return NextResponse.json({ error: "The model provider request failed.", providerStatus: upstream.status }, { status: 502 });
  }

  return NextResponse.json({ provider, model, result: payload });
}
