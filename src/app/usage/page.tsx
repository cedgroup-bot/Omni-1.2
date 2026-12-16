import { redirect } from "next/navigation";
import { getVerifiedUser } from "@/lib/firebase/session";

export const dynamic = "force-dynamic";

export default async function UsagePage() {
  const user = await getVerifiedUser();
  if (!user) redirect("/login");

  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-12">
    <a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Dashboard</a>
    <h1 className="mt-8 text-3xl font-semibold">Usage</h1>
    <p className="mt-2 text-slate-400">Your account usage and service activity.</p>
    <section className="mt-8 rounded-2xl border border-white/10 bg-[#101624] p-6">
      <h2 className="font-semibold">Usage reporting is temporarily unavailable</h2>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        AI generation and usage recording are disabled in this zero-billing configuration.
        No usage events are currently being collected. Your account and private workspace remain separate.
      </p>
    </section>
  </main>;
}
