"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [name,setName] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const supabase = createClient();
    try {
      if (isRegister) {
        const { data,error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { display_name: name.trim() }, emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard` }
        });
        if (error) throw error;
        if (!data.session) { setMessage("Your account was created. Verify your email using the link we sent, then sign in."); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(),password });
        if (error) throw error;
      }
      router.replace("/dashboard"); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="space-y-4">
    {isRegister && <label className="block text-sm text-slate-300">Display name<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-300" placeholder="Your name"/></label>}
    <label className="block text-sm text-slate-300">Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-300" placeholder="you@example.com"/></label>
    <label className="block text-sm text-slate-300">Password<input required minLength={8} type="password" autoComplete={isRegister?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-300" placeholder="At least 8 characters"/></label>
    {!isRegister && <div className="-mt-1 text-right"><Link href="/forgot-password" className="text-sm text-violet-300 hover:text-violet-200">Forgot password?</Link></div>}
    {message && <p role="status" className="rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm text-violet-100">{message}</p>}
    <button disabled={busy} className="w-full rounded-xl bg-violet-300 px-4 py-3.5 font-semibold text-slate-950 disabled:opacity-60">{busy?"Please wait…":isRegister?"Create account":"Sign in"}</button>
    <p className="text-center text-sm text-slate-400">{isRegister?"Already have an account?":"New to Omni?"} <Link className="font-medium text-violet-300 hover:text-violet-200" href={isRegister?"/login":"/register"}>{isRegister?"Sign in":"Create an account"}</Link></p>
  </form>;
}