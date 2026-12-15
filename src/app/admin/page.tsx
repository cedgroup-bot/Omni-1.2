import { redirect } from "next/navigation";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { getVerifiedUser } from "@/lib/firebase/session";
import { Activity, ShieldCheck, Users } from "lucide-react";

export default async function AdminPage() {
  const user = await getVerifiedUser();
  if (!user) redirect("/login");
  if (user.admin !== true) redirect("/dashboard");

  const [usersResult, usageSnapshot] = await Promise.all([
    adminAuth().listUsers(50),
    adminDb().collection("usageEvents").orderBy("createdAt", "desc").limit(500).get(),
  ]);
  const usageCount = usageSnapshot.size;

  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-12">
    <a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Workspace</a>
    <div className="mt-8 flex items-center gap-3"><ShieldCheck className="text-violet-300"/><h1 className="text-3xl font-semibold">Admin dashboard</h1></div>
    <p className="mt-2 text-slate-400">Platform overview and account directory.</p>
    <div className="mt-9 grid gap-4 sm:grid-cols-3">
      <article className="rounded-2xl border border-white/10 bg-[#101624] p-6"><Users className="text-violet-300"/><p className="mt-5 text-sm text-slate-400">Registered accounts</p><p className="mt-2 text-3xl font-semibold">{usersResult.users.length}</p></article>
      <article className="rounded-2xl border border-white/10 bg-[#101624] p-6"><Activity className="text-cyan-300"/><p className="mt-5 text-sm text-slate-400">Recent usage records</p><p className="mt-2 text-lg font-semibold">{usageCount} requests</p></article>
      <article className="rounded-2xl border border-white/10 bg-[#101624] p-6"><ShieldCheck className="text-emerald-300"/><p className="mt-5 text-sm text-slate-400">Admin access</p><p className="mt-2 text-lg font-semibold">Verified Firebase claim</p></article>
    </div>
    <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-[#101624]">
      <div className="border-b border-white/10 p-5"><h2 className="font-semibold">Recent accounts</h2><p className="mt-1 text-xs text-slate-500">Latest 50 Firebase Auth accounts. Passwords are never exposed here.</p></div>
      {usersResult.users.length ? <div className="divide-y divide-white/[.06]">{usersResult.users.map(account=><div key={account.uid} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="text-sm font-medium">{account.displayName || "Unnamed user"}</p><p className="mt-1 font-mono text-xs text-slate-500">{account.email || account.uid}</p></div><p className="text-xs text-slate-500">{account.disabled ? "Disabled" : account.emailVerified ? "Verified" : "Unverified"}</p></div>)}</div> : <p className="p-5 text-sm text-slate-500">No accounts found.</p>}
    </section>
    <p className="mt-7 rounded-xl border border-white/10 p-5 text-sm leading-6 text-slate-400">Admin access is checked against a trusted Firebase custom claim named admin. Never grant this claim from client-side profile data. User suspension and other destructive controls remain disabled until audited server-side actions are added.</p>
  </main>;
}
