"use client";

import { useEffect, useState } from "react";

type Message = { id?: string; role: "user" | "assistant"; content: string };
type Conversation = { id: string; title: string; updatedAt?: number };

function readAnswer(provider: string, payload: unknown): string {
  const data = payload as {
    choices?: Array<{ message?: { content?: string } }>;
    content?: Array<{ text?: string }>;
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  if (provider === "openai") return data.choices?.[0]?.message?.content || "No response text returned.";
  if (provider === "anthropic") return data.content?.map(part => part.text || "").join("\\n") || "No response text returned.";
  return data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("\\n") || "No response text returned.";
}

async function createConversation(): Promise<Conversation> {
  const response = await fetch("/api/ai/conversations", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  const data = await response.json() as { id?: string; title?: string; error?: string };
  if (!response.ok || !data.id) throw new Error(data.error || "Could not create a conversation.");
  return { id: data.id, title: data.title || "New conversation" };
}

export function ChatWorkspace() {
  const [provider, setProvider] = useState("openai");
  const [model, setModel] = useState("gpt-4o-mini");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadConversation(id: string) {
    setConversationId(id);
    setMessages([]);
    const response = await fetch(`/api/ai/conversations/${encodeURIComponent(id)}`, { cache: "no-store" });
    const data = await response.json() as { messages?: Message[]; error?: string };
    if (!response.ok) throw new Error(data.error || "Could not load conversation.");
    setMessages(data.messages || []);
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const response = await fetch("/api/ai/conversations", { cache: "no-store" });
        const data = await response.json() as { conversations?: Conversation[]; error?: string };
        if (!response.ok) throw new Error(data.error || "Could not load your conversations.");
        if (!active) return;
        const items = data.conversations || [];
        if (items.length) {
          setConversations(items);
          const first = await fetch(`/api/ai/conversations/${encodeURIComponent(items[0].id)}`, { cache: "no-store" });
          const detail = await first.json() as { messages?: Message[]; error?: string };
          if (!first.ok) throw new Error(detail.error || "Could not load your conversation.");
          if (active) { setConversationId(items[0].id); setMessages(detail.messages || []); }
        } else {
          const created = await createConversation();
          if (active) { setConversations([created]); setConversationId(created.id); }
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not initialize your workspace.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, []);

  async function newConversation() {
    setBusy(true);
    setError("");
    try {
      const created = await createConversation();
      setConversations(items => [created, ...items]);
      setConversationId(created.id);
      setMessages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a conversation.");
    } finally {
      setBusy(false);
    }
  }

  async function selectConversation(id: string) {
    if (busy || id === conversationId) return;
    setBusy(true);
    setError("");
    try { await loadConversation(id); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load conversation."); }
    finally { setBusy(false); }
  }

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = prompt.trim();
    if (!content || busy || !conversationId) return;
    const next: Message[] = [...messages, { role: "user", content }];
    setMessages(next);
    setPrompt("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, model: model.trim(), conversationId, message: content }),
      });
      const result = await response.json() as { error?: string; result?: unknown };
      if (!response.ok) throw new Error(result.error || "The AI request failed.");
      setMessages([...next, { role: "assistant", content: readAnswer(provider, result.result) }]);
      setConversations(items => items.map(item => item.id === conversationId ? { ...item, title: item.title === "New conversation" ? content.slice(0,72) : item.title, updatedAt: Date.now() } : item).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)));
    } catch (err) {
      setMessages(messages);
      setPrompt(content);
      setError(err instanceof Error ? err.message : "The AI request failed.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="mt-8 grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
    <aside className="rounded-2xl border border-white/10 bg-[#101624] p-3">
      <button type="button" onClick={newConversation} disabled={busy} className="w-full rounded-xl bg-violet-300 px-4 py-3 text-sm font-semibold text-slate-950 disabled:opacity-50">+ New conversation</button>
      <p className="px-2 pb-2 pt-5 text-xs font-semibold uppercase tracking-wider text-slate-500">Your history</p>
      <div className="max-h-[420px] space-y-1 overflow-y-auto">
        {conversations.map(item=><button type="button" key={item.id} onClick={()=>void selectConversation(item.id)} className={`w-full truncate rounded-lg px-3 py-2.5 text-left text-sm ${conversationId===item.id?"bg-violet-300/15 text-violet-100":"text-slate-400 hover:bg-white/5 hover:text-white"}`}>{item.title}</button>)}
        {!loading && conversations.length===0 && <p className="px-2 text-xs text-slate-500">No conversations yet.</p>}
      </div>
      <p className="mt-4 border-t border-white/10 px-2 pt-3 text-xs leading-5 text-slate-500">Only your account can access these conversations.</p>
    </aside>

    <div className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#101624]">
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
        {loading && <p className="py-20 text-center text-sm text-slate-400">Loading your private conversations…</p>}
        {!loading && messages.length === 0 && <div className="grid min-h-60 place-items-center text-center"><div><p className="font-medium text-slate-200">Start a conversation</p><p className="mt-2 max-w-sm text-sm text-slate-500">Your conversation history is saved privately to your account and is available when you return.</p></div></div>}
        {messages.map((message,index)=><article key={message.id||index} className={message.role==="user"?"ml-6 rounded-2xl bg-violet-300/10 p-4":"mr-6 rounded-2xl border border-white/10 bg-black/15 p-4"}><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-violet-300">{message.role==="user"?"You":"Omni"}</p><p className="whitespace-pre-wrap text-sm leading-6 text-slate-200">{message.content}</p></article>)}
        {busy && <p className="text-sm text-slate-400">Working…</p>}
        {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-sm text-rose-200">{error}</p>}
      </div>
      <form onSubmit={send} className="border-t border-white/10 p-4 sm:p-5">
        <label htmlFor="omni-prompt" className="sr-only">Your message</label>
        <textarea id="omni-prompt" value={prompt} onChange={event=>setPrompt(event.target.value)} maxLength={20000} rows={3} placeholder="Ask Omni something…" className="w-full resize-y rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-white outline-none focus:border-violet-300" />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-slate-500">10 requests per minute · private saved history</p><button disabled={busy || loading || !prompt.trim() || !model.trim() || !conversationId} className="rounded-xl bg-violet-300 px-5 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50">{busy?"Sending…":"Send message"}</button></div>
      </form>
    </div>
  </section>;
}
