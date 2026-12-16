"use client";

import dynamic from "next/dynamic";

const ForgotPasswordForm = dynamic(
  () => import("@/components/forgot-password-form").then((module) => module.ForgotPasswordForm),
  {
    ssr: false,
    loading: () => (
      <main className="grid min-h-screen place-items-center px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#101624]/90 p-7 shadow-2xl sm:p-9">
          <p className="text-xs font-semibold tracking-[.2em] text-violet-300">OMNI 1.2</p>
          <h1 className="mt-4 text-3xl font-semibold">Reset your password</h1>
          <p className="mt-3 text-sm text-slate-400" role="status">Loading secure password reset form…</p>
        </div>
      </main>
    ),
  },
);

export function ClientForgotPasswordForm() {
  return <ForgotPasswordForm />;
}
