import { redirect } from "next/navigation";
import { getVerifiedUser } from "@/lib/firebase/session";
import { ProjectsWorkspace } from "./projects-workspace";

export default async function ProjectsPage() {
  const user = await getVerifiedUser();
  if (!user) redirect("/login");
  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-10">
    <a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Your workspace</a>
    <p className="mt-8 text-xs font-semibold tracking-[.2em] text-violet-300">PRIVATE WORKSPACE</p>
    <h1 className="mt-3 text-3xl font-semibold">Your projects</h1>
    <p className="mt-2 text-slate-400">Create and manage projects that belong to your account.</p>
    <ProjectsWorkspace />
  </main>;
}
