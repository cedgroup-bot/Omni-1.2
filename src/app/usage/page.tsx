import { redirect } from "next/navigation";
import { getVerifiedUser } from "@/lib/firebase/session";
import { adminDb } from "@/lib/firebase/admin";

type UsageEvent = {
  id: string;
  provider: string;
  model: string;
  inputCharacters: number;
  statusCode: number;
  createdAt?: { toDate: () => Date };
};

export default async function UsagePage() {
  const user = await getVerifiedUser();
  if (!user) redirect("/login");

  const snapshot = await adminDb().collection("usageEvents")
    .where("userId", "==", user.uid)
    .orderBy("createdAt", "desc")
    .limit(25).get();
  const events = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UsageEvent));

  return <main className="mx-auto min-h-screen max-w-4xl px-5 py-12">
    <a href="/dashboard" className="text-sm text-slate-400 hover:text-white">← Dashboard</a>
    <h1 className="mt-8 text-3xl font-semibold">Usage</h1>
    <p className="mt-2 text-slate-400">Your recent AI provider requests. Prompts and model responses are not stored in usage records.</p>
    <div className="mt-8 rounded-2xl border border-white/10 bg-[#101624] p-6"><p className="text-sm text-slate-400">Recent recorded requests</p><p className="mt-2 text-3xl font-semibold">{events.length}</p></div>
    <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#101624]">
      <div className="border-b border-white/10 p-5"><h2 className="font-semibold">Recent activity</h2></div>
      {events.length ? <div className="divide-y divide-white/[.06]">{events.map(event=><div key={event.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="text-sm font-medium">{event.provider} · {event.model}</p><p className="mt-1 text-xs text-slate-500">{Number(event.inputCharacters || 0).toLocaleString()} input characters</p></div><div className="text-right"><p className={event.statusCode >= 200 && event.statusCode < 300 ? "text-sm text-emerald-300" : "text-sm text-rose-300"}>{event.statusCode}</p><p className="mt-1 text-xs text-slate-500">{event.createdAt?.toDate?.().toLocaleString?.() || "—"}</p></div></div>)}</div> : <p className="p-5 text-sm text-slate-500">No provider requests recorded yet. Usage appears after an AI request is made.</p>}
    </section>
  </main>;
}
