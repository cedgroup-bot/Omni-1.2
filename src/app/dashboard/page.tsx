import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ArrowUpRight, Bot, Settings2, ShieldCheck, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = error ? null : data?.claims;
  if (!claims?.sub) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "Signed-in user";
  const { data: profile } = await supabase.from("profiles").select("display_name, avatar_url").eq("id", claims.sub).maybeSingle();
  const displayName = profile?.display_name || email.split("@")[0];

  return <main className="min-h-screen px-5 py-7 sm:px-8"><div className="mx-auto max-w-7xl">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6"><Link href="/" className="text-lg font-semibold">OMNI <span className="text-xs text-slate-500">1.2</span></Link><div className="flex items-center gap-3"><span className="text-sm text-slate-400">{email}</span><form action="/auth/signout" method="post"><button className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">Sign out</button></form></div></header>
    <section className="py-12"><p className="text-sm text-violet-300">YOUR WORKSPACE</p><h1 className="mt-3 text-4xl font-semibold tracking-tight">Welcome, {displayName}</h1><p className="mt-3 text-slate-400">Your Omni workspace is ready to be configured.</p></section>
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{[{icon:Users,title:"Account",copy:"Manage your profile and personal details.",href:"/settings"},{icon:Bot,title:"AI workspace",copy:"Connect supported model providers.",href:"/ai"},{icon:Activity,title:"Usage",copy:"Review your workspace activity.",href:"/usage"},{icon:Settings2,title:"Settings",copy:"Update your preferences and security.",href:"/settings"}].map(({icon:Icon,title,copy,href})=><Link key={title} href={href} className="rounded-2xl border border-white/10 bg-white/[.025] p-5 transition hover:border-violet-300/30 hover:bg-white/[.045]"><Icon className="text-violet-300" size={22}/><h2 className="mt-5 font-semibold">{title}<ArrowUpRight className="ml-2 inline" size={15}/></h2><p className="mt-2 text-sm leading-6 text-slate-400">{copy}</p></Link>)}</section>
    <div className="mt-7 rounded-2xl border border-white/10 bg-[#101624] p-6"><div className="flex items-center gap-3"><ShieldCheck className="text-emerald-300"/><h2 className="font-semibold">Account security</h2></div><p className="mt-2 text-sm text-slate-400">Your session is authenticated by Supabase. Administrative access is granted separately and is never based on editable profile metadata.</p></div>
  </div></main>;
}
