import Link from "next/link";
import { ArrowUpRight, Blocks, ShieldCheck, Sparkles, Users, Workflow } from "lucide-react";

const features = [
  { icon: Sparkles, title: "Multi-model AI", copy: "Bring different model providers into one consistent workspace." },
  { icon: Users, title: "People & profiles", copy: "Manage accounts, profile details, and personal preferences." },
  { icon: ShieldCheck, title: "Admin control", copy: "A dedicated control center for users, usage, and platform settings." },
  { icon: Workflow, title: "One connected space", copy: "A responsive foundation designed to grow with your workflows." },
];

export default function Home() {
  return (
    <main className="min-h-screen px-5 py-6 sm:px-8">
      <nav className="mx-auto flex max-w-7xl items-center justify-between">
        <Link href="/" className="flex items-center gap-3 text-lg font-semibold tracking-tight">
          <span className="grid size-10 place-items-center rounded-2xl bg-violet-400 text-slate-950"><Blocks size={21}/></span>
          OMNI <span className="text-xs font-medium text-slate-500">1.2</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/login" className="rounded-xl px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5">Log in</Link>
          <Link href="/register" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-violet-100">Get started <ArrowUpRight className="ml-1 inline" size={15}/></Link>
        </div>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-14 pb-24 pt-24 lg:grid-cols-[1.05fr_.95fr] lg:pt-32">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1.5 text-xs text-violet-200"><Sparkles size={14}/> A more unified digital workspace</div>
          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.06] tracking-[-.055em] sm:text-7xl">Everything you need.<br/><span className="bg-gradient-to-r from-violet-300 via-indigo-200 to-cyan-200 bg-clip-text text-transparent">One Omni workspace.</span></h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-400">Bring accounts, administration, and multiple AI models together in a clean, focused experience built to scale.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/register" className="rounded-xl bg-violet-300 px-6 py-3.5 font-semibold text-slate-950 hover:bg-violet-200">Create your account <ArrowUpRight className="ml-2 inline" size={17}/></Link>
            <Link href="/login" className="rounded-xl border border-white/10 px-6 py-3.5 font-medium text-slate-200 hover:bg-white/5">Sign in</Link>
          </div>
          <p className="mt-5 text-xs text-slate-500">OMNI 1.2 · WEB PLATFORM · BUILT FOR WHAT’S NEXT</p>
        </div>

        <div className="relative">
          <div className="absolute -inset-8 rounded-[2.5rem] bg-violet-500/10 blur-3xl"/>
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#101624]/90 p-5 shadow-2xl shadow-black/40 sm:p-7">
            <div className="flex items-center justify-between border-b border-white/10 pb-5">
              <div><p className="text-sm font-semibold">Your workspace</p><p className="mt-1 text-xs text-slate-500">A clear view of what matters</p></div>
              <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs text-emerald-200">All systems ready</span>
            </div>
            <div className="grid grid-cols-2 gap-3 py-5">
              {[["01","Personal account"],["02","Admin dashboard"],["03","AI model hub"],["04","Platform settings"]].map(([n,t])=><div key={n} className="rounded-2xl border border-white/[.07] bg-white/[.025] p-4"><span className="text-xs text-violet-300">{n}</span><p className="mt-5 text-sm font-medium">{t}</p></div>)}
            </div>
            <div className="rounded-2xl border border-violet-300/15 bg-gradient-to-br from-violet-400/10 to-cyan-300/5 p-5">
              <div className="flex items-center gap-2 text-sm font-medium"><Sparkles size={16} className="text-violet-300"/> Model workspace</div>
              <p className="mt-2 text-sm leading-6 text-slate-400">A provider-ready foundation for connecting the AI tools you choose.</p>
              <div className="mt-5 flex gap-2"><span className="rounded-lg bg-white/10 px-3 py-2 text-xs">Provider A</span><span className="rounded-lg bg-white/10 px-3 py-2 text-xs">Provider B</span><span className="rounded-lg bg-white/10 px-3 py-2 text-xs">Provider C</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl border-t border-white/10 py-16">
        <p className="text-xs font-semibold tracking-[.22em] text-violet-300">THE OMNI FOUNDATION</p>
        <h2 className="mt-4 text-3xl font-semibold tracking-tight">One platform. Multiple capabilities.</h2>
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({icon: Icon,title,copy})=><article key={title} className="rounded-2xl border border-white/[.08] bg-white/[.025] p-5"><Icon className="text-violet-300" size={21}/><h3 className="mt-5 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{copy}</p></article>)}
        </div>
      </section>
      <footer className="mx-auto flex max-w-7xl justify-between border-t border-white/10 py-7 text-xs text-slate-500"><span>© 2026 Omni</span><span>Version 1.2</span></footer>
    </main>
  );
}
