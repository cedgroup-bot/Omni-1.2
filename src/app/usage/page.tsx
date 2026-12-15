import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function UsagePage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = error ? null : data?.claims;
  if (!claims?.sub) redirect("/login");

  const { data: events, count } = await supabase
    .from("usage_events")
    .select("id,provider,model,status_code,input_characters,created_at", { count: "exact" })
    .eq("user_id", claims.sub)
    .order("created_at", { ascending: false })
    .limit(25);

  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-12">
    <a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Dashboard</a>
    <h1 className="mt-8 text-3xl font-semibold">Usage</h1>
    <p className="mt-2 text-slate-400">Your recent AI provider requests. Prompts and model responses are not stored in usage records.</p>
    <div className="mt-8 rounded-2xl border border-white/10 bg-[#101624] p-6">
      <p className="text-sm text-slate-400">Recorded requests</p>
      <p className="mt-2 text-3xl font-semibold">{count ?? 0}</p>
    </div>
    <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#101624]">
      <div className="border-b border-white/10 p-5"><h2 className="font-semibold">Recent activity</h2></div>
      {events?.length ? <div className="divide-y divide-white/[.06]">{events.map(event=><div key={event.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="text-sm font-medium">{event.provider} · {event.model}</p><p className="mt-1 text-xs text-slate-500">{event.input_characters.toLocaleString()} input characters</p></div><div className="text-right"><p className={event.status_code >= 200 && event.status_code < 300 ? "text-sm text-emerald-300" : "text-sm text-rose-300"}>{event.status_code}</p><p className="mt-1 text-xs text-slate-500">{new Date(event.created_at).toLocaleString()}</p></div></div>)}</div> : <p className="p-5 text-sm text-slate-500">No provider requests recorded yet. Usage appears after an AI request is made.</p>}
    </section>
  </main>;
}
