"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase/client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await sendPasswordResetEmail(firebaseAuth(), email.trim());
      setMessage("If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to request a reset link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-5 py-12">
      <div className="w-full max-w-md">
        <Link href="/login" className="text-sm text-slate-400 hover:text-white">← Back to sign in</Link>
        <section className="mt-8 rounded-3xl border border-white/10 bg-[#101624]/90 p-7 shadow-2xl sm:p-9">
          <p className="text-xs font-semibold tracking-[.2em] text-violet-300">OMNI 1.2</p>
          <h1 className="mt-4 text-3xl font-semibold">Reset your password</h1>
          <p className="mb-8 mt-2 text-sm text-slate-400">Enter the email address linked to your account. We’ll send a secure reset link.</p>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm text-slate-300">Email address
              <input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-300" placeholder="you@example.com"/>
            </label>
            {message && <p role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 p-3 text-sm text-emerald-100">{message}</p>}
            {error && <p role="alert" className="rounded-xl border border-red-300/20 bg-red-300/10 p-3 text-sm text-red-100">{error}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-violet-300 px-4 py-3.5 font-semibold text-slate-950 disabled:opacity-60">{busy ? "Sending…" : "Send reset link"}</button>
          </form>
        </section>
      </div>
    </main>
  );
}
