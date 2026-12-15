import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function UsagePage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = error ? null : data?.claims;
  if (!claims?.sub) redirect("/login");
  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-12"><a href="/dashboard" className="text-sm text-slate-400">← Dashboard</a><h1 className="mt-8 text-3xl font-semibold">Usage</h1><p className="mt-2 text-slate-400">Usage metering will appear here once model request accounting is enabled.</p><div className="mt-8 rounded-2xl border border-white/10 bg-[#101624] p-6"><p className="text-sm text-slate-300">No usage data yet</p><p className="mt-2 text-sm text-slate-500">No provider calls have been recorded.</p></div></main>;
}
