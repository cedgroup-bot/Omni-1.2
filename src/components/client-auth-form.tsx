"use client";

import dynamic from "next/dynamic";

const AuthForm = dynamic(
  () => import("@/app/(auth)/auth-form").then((module) => module.AuthForm),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-400" role="status">
        Loading secure sign-in…
      </div>
    ),
  },
);

export function ClientAuthForm({ mode }: { mode: "login" | "register" }) {
  return <AuthForm mode={mode} />;
}


const ForgotPasswordForm = dynamic(
  () => import("@/components/forgot-password-form").then((module) => module.ForgotPasswordForm),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-400" role="status">
        Loading secure password reset…
      </div>
    ),
  },
);

export function ClientForgotPasswordForm() {
  return <ForgotPasswordForm />;
}
