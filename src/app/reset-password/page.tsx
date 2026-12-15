"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { FormEvent } from "react";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { useSearchParams } from "next/navigation";
import { firebaseAuth } from "@/lib/firebase/client";

function ResetPasswordForm() {
  const params = useSearchParams();
  const code = params.get("oobCode") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!code) { setError("Open this page from the password reset email."); return; }
    if (password !== confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      await verifyPasswordResetCode(firebaseAuth(), code);
      await confirmPasswordReset(firebaseAuth(), code, password);
      window.location.replace("/login");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update your password. Request a new reset link.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="space-y-4"><label className="block text-sm text-slate-300">New password<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={event=>setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-300"/></label><label className="block text-sm text-slate-300">Confirm new password<input required minLength={8} type="password" autoComplete="new-password" value={confirm} onChange={event=>setConfirm(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-300"/></label>{error && <p role="alert" className="rounded-xl border border-red-300/20 bg-red-300/10 p-3 text-sm text-red-100">{error}</p>}<button disabled={busy} className="w-full rounded-xl bg-violet-300 px-4 py-3.5 font-semibold text-slate-950 disabled:opacity-60">{busy ? "Updating…" : "Update password"}</button></form>;
}

export default function ResetPasswordPage() {
  return <main className="grid min-h-screen place-items-center px-5 py-12"><div className="w-full max-w-md"><Link href="/login" className="text-sm text-slate-400 hover:text-white">← Back to sign in</Link><section className="mt-8 rounded-3xl border border-white/10 bg-[#101624]/90 p-7 shadow-2xl sm:p-9"><p className="text-xs font-semibold tracking-[.2em] text-violet-300">OMNI 1.2</p><h1 className="mt-4 text-3xl font-semibold">Choose a new password</h1><p className="mb-8 mt-2 text-sm text-slate-400">Use at least 8 characters. You must open this page from your password reset email.</p><Suspense fallback={<p className="text-sm text-slate-400">Loading reset link…</p>}><ResetPasswordForm /></Suspense></section></div></main>;
}
