import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/firebase/session";
import { getOwnedProfile } from "@/lib/firebase/firestore-rest";
import { ProfileForm } from "./profile-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getVerifiedSession();
  if (!session) redirect("/login");
  const profile = await getOwnedProfile(session.idToken, session.user.uid);

  return <main className="mx-auto min-h-screen max-w-3xl px-5 py-12">
    <a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Dashboard</a>
    <p className="mt-8 text-xs font-semibold tracking-[.2em] text-violet-300">ACCOUNT SETTINGS</p>
    <h1 className="mt-3 text-3xl font-semibold">Your profile</h1>
    <p className="mt-2 text-slate-400">Update how your name and bio appear across Omni.</p>
    <ProfileForm initialName={typeof profile?.displayName === "string" ? profile.displayName : session.user.name || ""} initialBio={typeof profile?.bio === "string" ? profile.bio : ""}/>
    <p className="mt-5 text-xs leading-5 text-slate-500">Your profile is private to your account by default. Access is enforced by Firestore Security Rules.</p>
  </main>;
}
