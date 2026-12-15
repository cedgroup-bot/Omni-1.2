import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function AiPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = error ? null : data?.claims;
  if (!claims?.sub) redirect("/login");
  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-12"><a href="/dashboard" className="text-sm text-slate-400">← Dashboard</a><h1 className="mt-8 text-3xl font-semibold">AI model workspace</h1><p className="mt-2 text-slate-400">Provider integrations are server-side and can be enabled independently.</p><div className="mt-8 grid gap-4 sm:grid-cols-3">{["OpenAI","Anthropic","Google AI"].map(name=><div key={name} className="rounded-2xl border border-white/10 bg-[#101624] p-5"><p className="font-semibold">{name}</p><p className="mt-2 text-xs text-slate-500">Configure the server API key to enable.</p></div>)}</div></main>;
}
