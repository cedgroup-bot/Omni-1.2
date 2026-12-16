"use client";

import { useState } from "react";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { firebaseAuth } from "@/lib/firebase/client";
import { signOutEverywhere } from "@/lib/firebase/signout.mjs";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await signOutEverywhere({
        signOutClient: () => signOut(firebaseAuth()),
        clearServerSession: () => fetch("/api/auth/signout", {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
        }),
      });
      router.replace(result.clientSignedOut ? "/login" : "/login?notice=client-session-cleanup");
      router.refresh();
    } catch {
      setError("Sign out could not clear both sessions. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button type="button" disabled={busy} onClick={handleSignOut} className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5 disabled:opacity-60">
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {error && <p role="alert" className="max-w-56 text-right text-xs text-rose-300">{error}</p>}
    </div>
  );
}
