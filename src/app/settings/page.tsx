import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = error ? null : data?.claims;
  if (!claims?.sub) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("display_name,bio,avatar_url").eq("id",claims.sub).maybeSingle();
  return <main className="mx-auto min-h-screen max-w-3xl px-5 py-12"><a href="/dashboard" className="text-sm text-slate-400">← Dashboard</a><h1 className="mt-8 text-3xl font-semibold">Profile & settings</h1><p className="mt-2 text-slate-400">Your account profile details.</p><section className="mt-8 rounded-2xl border border-white/10 bg-[#101624] p-6"><p className="text-sm text-slate-300">Display name</p><p className="mt-2 text-lg">{profile?.display_name || "Not set"}</p><p className="mt-6 text-sm text-slate-300">Bio</p><p className="mt-2 text-slate-400">{profile?.bio || "No bio added yet."}</p><p className="mt-6 text-xs text-slate-500">Profile editing and avatar uploads are planned next.</p></section></main>;
}
