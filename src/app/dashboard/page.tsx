import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, ArrowUpRight, Bot, FolderKanban, LockKeyhole, Settings2, UserRound } from "lucide-react";
import { getVerifiedUser } from "@/lib/firebase/session";
import { adminDb } from "@/lib/firebase/admin";
import { SignOutButton } from "@/components/signout-button";

export default async function DashboardPage() {
  const user = await getVerifiedUser();
  if (!user) redirect("/login");
  let profileName: string | undefined;
  try {
    const profile = await adminDb().collection("profiles").doc(user.uid).get();
    profileName = profile.data()?.displayName;
  } catch {
    // Keyless authentication can still render the personal dashboard while
    // privileged Admin-SDK data routes are being migrated to user-scoped REST.
  }
  const displayName = profileName || user.name || user.email?.split("@")[0] || "there";
  const email = user.email || "Signed-in user";

  return <main className="min-h-screen px-5 py-7 sm:px-8"><div className="mx-auto max-w-7xl">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6"><Link href="/" className="text-lg font-semibold">OMNI <span className="text-xs text-slate-500">1.2</span></Link><div className="flex items-center gap-3"><span className="text-sm text-slate-400">{email}</span><SignOutButton /></div></header>
    <section className="py-12"><p className="text-sm text-violet-300">YOUR PRIVATE WORKSPACE</p><h1 className="mt-3 text-4xl font-semibold tracking-tight">Welcome, {displayName}</h1><p className="mt-3 text-slate-400">This is your personal Omni space. Your profile and activity belong to your account.</p></section>
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{[{icon:Bot,title:"AI conversations",copy:"Start a conversation with a configured AI provider.",href:"/ai"},{icon:FolderKanban,title:"Your projects",copy:"Create and organize your private projects.",href:"/projects"},{icon:UserRound,title:"Your profile",copy:"Manage your name and personal details.",href:"/settings"},{icon:Activity,title:"Usage activity",copy:"Review requests made from your account.",href:"/usage"},{icon:Settings2,title:"Preferences",copy:"Update your account profile and settings.",href:"/settings"}].map(({icon:Icon,title,copy,href})=><Link key={title} href={href} className="rounded-2xl border border-white/10 bg-white/[.025] p-5 transition hover:border-violet-300/30 hover:bg-white/[.045]"><Icon className="text-violet-300" size={22}/><h2 className="mt-5 font-semibold">{title}<ArrowUpRight className="ml-2 inline" size={15}/></h2><p className="mt-2 text-sm leading-6 text-slate-400">{copy}</p></Link>)}</section>
    <div className="mt-7 rounded-2xl border border-white/10 bg-[#101624] p-6"><div className="flex items-center gap-3"><LockKeyhole className="text-emerald-300"/><h2 className="font-semibold">Private by default</h2></div><p className="mt-2 text-sm text-slate-400">Your account can access its own profile and usage records only. Other users cannot browse your workspace.</p></div>
  </div></main>;
}
