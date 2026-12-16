import Link from "next/link";
import { AuthForm } from "../auth-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const params = await searchParams;
  const initialNotice = params.notice === "client-session-cleanup"
    ? "The OMNI server session has been cleared, but this browser could not clear its local Firebase sign-in. Try signing out again. If the issue continues, clear this site's stored data before signing in."
    : "";

  return <main className="grid min-h-screen place-items-center px-5 py-12"><div className="w-full max-w-md"><Link href="/" className="text-sm text-slate-400 hover:text-white">← Back to Omni</Link><div className="mt-8 rounded-3xl border border-white/10 bg-[#101624]/90 p-7 shadow-2xl sm:p-9"><p className="text-xs font-semibold tracking-[.2em] text-violet-300">OMNI 1.2</p><h1 className="mt-4 text-3xl font-semibold">Welcome back</h1><p className="mb-8 mt-2 text-sm text-slate-400">Sign in to continue to your workspace.</p><AuthForm mode="login" initialNotice={initialNotice}/></div></div></main>;
}
