import { redirect } from "next/navigation";
import { getVerifiedUser } from "@/lib/firebase/session";
import { ChatWorkspace } from "./chat-workspace";

export default async function AiPage() {
  const user = await getVerifiedUser();
  if (!user) redirect("/login");
  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-10">
    <a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Your workspace</a>
    <div className="mt-8"><p className="text-xs font-semibold tracking-[.2em] text-violet-300">PRIVATE AI WORKSPACE</p><h1 className="mt-3 text-3xl font-semibold">AI conversations</h1><p className="mt-2 text-slate-400">Send a request to a configured provider. Your conversation history is saved privately to your account and is not visible to other users.</p></div>
    <ChatWorkspace />
  </main>;
}
