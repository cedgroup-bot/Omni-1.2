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

  const { count: userCount } = await supabase.from("profiles").select("*", { count: "exact", head: true });
  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-12"><a href="/dashboard" className="text-sm text-slate-400">← Workspace</a><div className="mt-8 flex items-center gap-3"><ShieldCheck className="text-violet-300"/><h1 className="text-3xl font-semibold">Admin dashboard</h1></div><p className="mt-2 text-slate-400">Platform overview and management foundation.</p><div className="mt-9 grid gap-4 sm:grid-cols-3"><article className="rounded-2xl border border-white/10 bg-[#101624] p-6"><Users className="text-violet-300"/><p className="mt-5 text-sm text-slate-400">Registered profiles</p><p className="mt-2 text-3xl font-semibold">{userCount ?? "—"}</p></article><article className="rounded-2xl border border-white/10 bg-[#101624] p-6"><Activity className="text-cyan-300"/><p className="mt-5 text-sm text-slate-400">Usage analytics</p><p className="mt-2 text-lg font-semibold">Not configured</p></article><article className="rounded-2xl border border-white/10 bg-[#101624] p-6"><ShieldCheck className="text-emerald-300"/><p className="mt-5 text-sm text-slate-400">Admin access</p><p className="mt-2 text-lg font-semibold">Verified claim</p></article></div><p className="mt-7 rounded-xl border border-white/10 p-5 text-sm leading-6 text-slate-400">Admin access is checked against trusted Supabase app_metadata. User management actions, audit logs, usage metering, and platform controls still need implementation.</p></main>;
}
