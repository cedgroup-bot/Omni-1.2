"use client";

import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { firebaseAuth } from "@/lib/firebase/client";

export function SignOutButton() {
  const router = useRouter();
  async function handleSignOut() {
    try {
      await signOut(firebaseAuth());
      await fetch("/api/auth/signout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch {
      window.location.assign("/login");
    }
  }
  return <button type="button" onClick={handleSignOut} className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">Sign out</button>;
}
