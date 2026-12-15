"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export function SignOutButton() {
  const router = useRouter();
  async function handleSignOut() {
    await createClient().auth.signOut();
    router.replace("/login"); router.refresh();
  }
  return <button type="button" onClick={handleSignOut} className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5">Sign out</button>;
}