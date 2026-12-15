import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  provider: z.enum(["openai", "anthropic", "google"]).default("openai"),
  model: z.string().min(1).max(120),
  messages: z.array(z.object({
    role: z.enum(["system", "user", "assistant"]),
    content: z.string().min(1).max(20000),
  })).min(1).max(40),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = error ? null : data?.claims;
  if (!claims?.sub) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const { provider, model, messages } = parsed.data;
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
    endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    body = { contents: messages.filter(m => m.role !== "system").map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })) };
  }

  if (!apiKey) return NextResponse.json({ error: `${provider} provider is not configured on the server.` }, { status: 503 });

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (provider === "openai") headers.Authorization = `Bearer ${apiKey}`;
  if (provider === "anthropic") {
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
  }

  const upstream = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify(body), cache: "no-store" });
  const payload: unknown = await upstream.json().catch(() => ({}));
  if (!upstream.ok) return NextResponse.json({ error: "The model provider request failed.", providerStatus: upstream.status }, { status: 502 });

  return NextResponse.json({ provider, model, result: payload });
}
