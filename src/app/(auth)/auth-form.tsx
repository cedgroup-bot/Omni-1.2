"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function AuthForm({ mode, initialNotice = "" }: { mode: "login" | "register"; initialNotice?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(initialNotice);
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      // Load Firebase only after a browser interaction. This keeps browser SDK
      // initialization out of Cloudflare's server-rendering path for /login.
      const [authSdk, firestoreSdk, firebaseClient] = await Promise.all([
        import("firebase/auth"),
        import("firebase/firestore"),
        import("@/lib/firebase/client"),
      ]);
      const auth = firebaseClient.firebaseAuth();
      if (isRegister) {
        const credential = await authSdk.createUserWithEmailAndPassword(auth, email.trim(), password);
        const displayName = name.trim();
        await authSdk.updateProfile(credential.user, { displayName });
        await firestoreSdk.setDoc(firestoreSdk.doc(firebaseClient.firestore(), "profiles", credential.user.uid), {
          displayName,
          bio: "",
          createdAt: firestoreSdk.serverTimestamp(),
          updatedAt: firestoreSdk.serverTimestamp(),
        });
        await authSdk.sendEmailVerification(credential.user);
        await authSdk.signOut(auth);
        setMessage("Your private workspace is ready. Verify your email using the link we sent, then sign in.");
        return;
      }

      const credential = await authSdk.signInWithEmailAndPassword(auth, email.trim(), password);
      if (!credential.user.emailVerified) {
        await authSdk.sendEmailVerification(credential.user);
        await authSdk.signOut(auth);
        throw new Error("Please verify your email first. We sent another verification link.");
      }
      const idToken = await credential.user.getIdToken(true);
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      if (!response.ok) throw new Error("Could not establish a secure session. Please try again.");
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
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
      {message && <p role="status" className="rounded-xl border border-violet-300/20 bg-violet-300/10 p-3 text-sm text-violet-100">{message}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-violet-300 px-4 py-3.5 font-semibold text-slate-950 disabled:opacity-60">{busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}</button>
      <p className="text-center text-sm text-slate-400">{isRegister ? "Already have an account?" : "New to Omni?"} <Link className="font-medium text-violet-300 hover:text-violet-200" href={isRegister?"/login":"/register"}>{isRegister?"Sign in":"Create an account"}</Link></p>
    </form>
  );
}
