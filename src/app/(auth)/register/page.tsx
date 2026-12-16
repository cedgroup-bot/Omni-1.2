import Link from "next/link";
import { ClientAuthForm } from "@/components/client-auth-form";

export default function RegisterPage() {
  return <main className="grid min-h-screen place-items-center px-5 py-12"><div className="w-full max-w-md"><Link href="/" className="text-sm text-slate-400 hover:text-white">← Back to Omni</Link><div className="mt-8 rounded-3xl border border-white/10 bg-[#101624]/90 p-7 shadow-2xl sm:p-9"><p className="text-xs font-semibold tracking-[.2em] text-violet-300">OMNI 1.2</p><h1 className="mt-4 text-3xl font-semibold">Create your account</h1><p className="mb-8 mt-2 text-sm text-slate-400">Your workspace starts here.</p><ClientAuthForm mode="register"/></div></div></main>;
}
