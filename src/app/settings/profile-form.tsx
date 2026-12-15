"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ProfileForm({ initialName, initialBio }: { initialName: string; initialBio: string }) {
  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setSaved(false);
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Your session expired. Please sign in again.");
      const { error } = await supabase.from("profiles").upsert({
        id: user.id,
        display_name: name.trim(),
        bio: bio.trim(),
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      setSaved(true);
      setMessage("Your profile has been saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={save} className="mt-8 space-y-5 rounded-2xl border border-white/10 bg-[#101624] p-6">
    <label className="block text-sm text-slate-300">Display name
      <input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-violet-300" placeholder="Your name"/>
    </label>
    <label className="block text-sm text-slate-300">Bio
      <textarea maxLength={280} rows={4} value={bio} onChange={e=>setBio(e.target.value)} className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-violet-300" placeholder="A little about you…"/>
    </label>
    <div className="flex flex-wrap items-center gap-4"><button disabled={busy} className="rounded-xl bg-violet-300 px-5 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60">{busy ? "Saving…" : "Save profile"}</button>{message && <p role="status" className={saved?"text-sm text-emerald-300":"text-sm text-rose-300"}>{message}</p>}</div>
  </form>;
}
