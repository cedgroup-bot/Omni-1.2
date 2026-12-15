import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Activity, ShieldCheck, Users } from "lucide-react";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = error ? null : data?.claims;
  if (!claims?.sub) redirect("/login");
  const appMetadata = claims.app_metadata as { role?: string } | undefined;
  if (appMetadata?.role !== "admin") redirect("/dashboard");

  const { data: profiles, count: userCount, error: profilesError } = await supabase
    .from("profiles")
    .select("id,display_name,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .limit(50);
  const { count: usageCount } = await supabase
    .from("usage_events")
    .select("*", { count: "exact", head: true });

  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-12">
    <a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Workspace</a>
    <div className="mt-8 flex items-center gap-3"><ShieldCheck className="text-violet-300"/><h1 className="text-3xl font-semibold">Admin dashboard</h1></div>
    <p className="mt-2 text-slate-400">Platform overview and account directory.</p>
    <div className="mt-9 grid gap-4 sm:grid-cols-3">
      <article className="rounded-2xl border border-white/10 bg-[#101624] p-6"><Users className="text-violet-300"/><p className="mt-5 text-sm text-slate-400">Registered profiles</p><p className="mt-2 text-3xl font-semibold">{userCount ?? "—"}</p></article>
      <article className="rounded-2xl border border-white/10 bg-[#101624] p-6"><Activity className="text-cyan-300"/><p className="mt-5 text-sm text-slate-400">Usage analytics</p><p className="mt-2 text-lg font-semibold">{usageCount ?? "—"} requests</p></article>
      <article className="rounded-2xl border border-white/10 bg-[#101624] p-6"><ShieldCheck className="text-emerald-300"/><p className="mt-5 text-sm text-slate-400">Admin access</p><p className="mt-2 text-lg font-semibold">Verified claim</p></article>
    </div>
    <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#101624]">
      <div className="border-b border-white/10 p-5"><h2 className="font-semibold">Recent accounts</h2><p className="mt-1 text-xs text-slate-500">Latest 50 profiles. Authentication credentials are never exposed here.</p></div>
      {profilesError ? <p className="p-5 text-sm text-rose-300">Could not load profiles. Check the admin RLS policy and Data API grants.</p> : profiles?.length ? <div className="divide-y divide-white/[.06]">{profiles.map(profile=><div key={profile.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="text-sm font-medium">{profile.display_name || "Unnamed user"}</p><p className="mt-1 font-mono text-xs text-slate-500">{profile.id}</p></div><p className="text-xs text-slate-500">{new Date(profile.created_at).toLocaleDateString()}</p></div>)}</div> : <p className="p-5 text-sm text-slate-500">No profiles found.</p>}
    </section>
    <p className="mt-7 rounded-xl border border-white/10 p-5 text-sm leading-6 text-slate-400">Admin access is checked against trusted Supabase app_metadata. Destructive user actions and broader platform controls remain disabled until their server-side safeguards are implemented. AI request counts are recorded without storing prompts or responses.</p>
  </main>;
}
