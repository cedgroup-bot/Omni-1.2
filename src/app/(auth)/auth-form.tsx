"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from "firebase/auth";
import { firebaseAuth } from "@/lib/firebase/client";

function friendlyAuthError(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String((error as { code?: unknown }).code)
    : "";
  const messages: Record<string, string> = {
    "auth/email-already-in-use": "An account already exists with this email. Sign in instead.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-credential": "Email or password is incorrect. Check your details and try again.",
    "auth/user-disabled": "This account has been disabled. Contact support.",
    "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
    "auth/weak-password": "Choose a stronger password with at least 8 characters.",
    "auth/operation-not-allowed": "Email/password sign-in is disabled in Firebase Authentication.",
    "auth/unauthorized-domain": "This website domain is not authorized in Firebase Authentication settings.",
    "auth/network-request-failed": "Network error. Check your internet connection and try again.",
  };
  if (code && messages[code]) return messages[code];
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setIsError(false);
    try {
      const auth = firebaseAuth();
      if (isRegister) {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(credential.user, { displayName: name.trim() });
        await sendEmailVerification(credential.user);
        await signOut(auth);
        setMessage("Your account was created. Verify your email using the link we sent, then sign in.");
        return;
      }

      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!credential.user.emailVerified) {
        await sendEmailVerification(credential.user);
        await signOut(auth);
        throw new Error("Please verify your email first. We sent another verification link.");
      }
      const idToken = await credential.user.getIdToken(true);
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Could not establish a secure session. Please try again.");
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(friendlyAuthError(error));
      setIsError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {isRegister && <label className="block text-sm text-slate-300">Display name<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-300" placeholder="Your name"/></label>}
      <label className="block text-sm text-slate-300">Email address<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-300" placeholder="you@example.com"/></label>
      <label className="block text-sm text-slate-300">Password<input required minLength={8} type="password" autoComplete={isRegister?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none focus:border-violet-300" placeholder="At least 8 characters"/></label>
      {!isRegister && <div className="-mt-1 text-right"><Link href="/forgot-password" className="text-sm text-violet-300 hover:text-violet-200">Forgot password?</Link></div>}
      {message && <p role={isError ? "alert" : "status"} className={isError ? "rounded-xl border border-red-300/20 bg-red-300/10 p-3 text-sm text-red-100" : "rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm text-violet-100"}>{message}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-violet-300 px-4 py-3.5 font-semibold text-slate-950 disabled:opacity-60">{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}</button>
      <p className="text-center text-sm text-slate-400">{isRegister ? "Already have an account?" : "New to Omni?"} <Link className="font-medium text-violet-300 hover:text-violet-200" href={isRegister?"/login":"/register"}>{isRegister?"Sign in":"Create an account"}</Link></p>
    </form>
  );
}
