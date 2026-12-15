import { redirect } from "next/navigation";
import { getVerifiedUser } from "@/lib/supabase/server";
import { ShieldCheck } from "lucide-react";
export default async function AdminPage(){
 const user=await getVerifiedUser();if(!user)redirect("/login");
 if(user.app_metadata?.role!=="admin")redirect("/dashboard");
 return <main className="mx-auto min-h-screen max-w-4xl px-5 py-12"><a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Workspace</a><div className="mt-8 flex items-center gap-3"><ShieldCheck className="text-violet-300"/><h1 className="text-3xl font-semibold">Admin dashboard</h1></div><p className="mt-3 text-slate-400">Administrator authentication is verified through trusted Supabase app metadata.</p><section className="mt-8 rounded-2xl border border-white/10 bg-[#101624] p-6"><p className="font-semibold">Admin account verified</p><p className="mt-2 text-sm text-slate-400">User management actions remain disabled until their audit logging and server-side authorization workflows are implemented.</p></section></main>;
}