"use client";

import dynamic from "next/dynamic";

const ForgotPasswordForm = dynamic(
  () => import("@/components/forgot-password-form").then((module) => module.ForgotPasswordForm),
  {
    ssr: false,
    loading: () => (
      <main className="grid min-h-screen place-items-center px-5 py-12">
        <p className="text-sm text-slate-400" role="status">Loading password reset…</p>
      </main>
    ),
  },
);

export function ClientForgotPasswordForm() {
  return <ForgotPasswordForm />;
}
