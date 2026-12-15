import { redirect } from "next/navigation";
import { createClient,getVerifiedUser } from "@/lib/supabase/server";
import { ProfileForm } from "./profile-form";
export default async function SettingsPage(){
 const user=await getVerifiedUser();if(!user)redirect("/login");
 const supabase=await createClient();const {data}=await supabase.from("profiles").select("display_name,bio").eq("id",user.id).maybeSingle();
 const profile = data as { display_name: string | null; bio: string | null } | null;
 return <main className="mx-auto min-h-screen max-w-3xl px-5 py-12"><a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Dashboard</a><p className="mt-8 text-xs font-semibold tracking-[.2em] text-violet-300">ACCOUNT SETTINGS</p><h1 className="mt-3 text-3xl font-semibold">Your profile</h1><p className="mt-2 text-slate-400">Update how your name and bio appear across Omni.</p><ProfileForm userId={user.id} initialName={profile?.display_name||user.user_metadata?.display_name||""} initialBio={profile?.bio||""}/><p className="mt-5 text-xs leading-5 text-slate-500">Your profile is private to your account by default. Access is enforced by PostgreSQL row-level security.</p></main>;
}