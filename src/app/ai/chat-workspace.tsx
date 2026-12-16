"use client";

import { useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

function readAnswer(provider: string, payload: unknown): string {
  const data = payload as {
    choices?: Array<{ message?: { content?: string } }>;
    content?: Array<{ text?: string }>;
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  if (provider === "openai") return data.choices?.[0]?.message?.content || JSON.stringify(payload, null, 2);
  if (provider === "anthropic") return data.content?.map(part => part.text || "").join("\n") || JSON.stringify(payload, null, 2);
  return data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\n") || JSON.stringify(payload, null, 2);
}

export function ChatWorkspace() {
  const [provider, setProvider] = useState("openai");
  const [model, setModel] = useState("gpt-4o-mini");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = prompt.trim();
    if (!content || busy) return;
    const next: Message[] = [...messages, { role: "user", content }];
    setMessages(next);
    setPrompt("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, model: model.trim(), messages: next }),
      });
      const result = await response.json() as { error?: string; result?: unknown };
      if (!response.ok) throw new Error(result.error || "The AI request failed.");
      setMessages([...next, { role: "assistant", content: readAnswer(provider, result.result) }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The AI request failed.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#101624]">
    <div className="flex flex-wrap gap-3 border-b border-white/10 p-4 sm:p-5">
      <label className="text-xs text-slate-400">Provider
        <select value={provider} onChange={event=>setProvider(event.target.value)} className="mt-1 block rounded-lg border border-white/10 bg-[#080b13] px-3 py-2 text-sm text-white">
          <option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="google">Google AI</option>
        </select>
      </label>
      <label className="min-w-48 flex-1 text-xs text-slate-400">Model
        <input value={model} onChange={event=>setModel(event.target.value)} maxLength={120} required className="mt-1 block w-full rounded-lg border border-white/10 bg-[#080b13] px-3 py-2 text-sm text-white" />
      </label>
    </div>
    <div aria-live="polite" className="min-h-72 space-y-4 p-4 sm:p-6">
      {messages.length === 0 && <div className="grid min-h-60 place-items-center text-center"><div><p className="font-medium text-slate-200">Start a conversation</p><p className="mt-2 max-w-sm text-sm text-slate-500">Choose a provider and model, then send your first prompt. Provider API keys must be configured on the server.</p></div></div>}
      {messages.map((message,index)=><article key={index} className={message.role==="user"?"ml-6 rounded-2xl bg-violet-300/10 p-4":"mr-6 rounded-2xl border border-white/10 bg-black/15 p-4"}><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-violet-300">{message.role==="user"?"You":"Omni"}</p><p className="whitespace-pre-wrap text-sm leading-6 text-slate-200">{message.content}</p></article>)}
      {busy && <p className="text-sm text-slate-400">Waiting for the provider…</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-200">{error}</p>}
    </div>
    <form onSubmit={send} className="border-t border-white/10 p-4 sm:p-5">
      <label htmlFor="omni-prompt" className="sr-only">Your message</label>
      <textarea id="omni-prompt" value={prompt} onChange={event=>setPrompt(event.target.value)} maxLength={20000} rows={3} placeholder="Ask Omni something…" className="w-full resize-y rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-white outline-none focus:border-violet-300" />
      <div className="mt-3 flex items-center justify-between gap-3"><p className="text-xs text-slate-500">Requests are limited to 10 per minute per account.</p><button disabled={busy || !prompt.trim() || !model.trim()} className="rounded-xl bg-violet-300 px-5 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50">{busy?"Sending…":"Send message"}</button></div>
    </form>
  </section>;
}
