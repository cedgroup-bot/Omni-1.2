# Omni 1.2

**Platform:** Web  
**Stack:** Next.js, TypeScript, Tailwind CSS, Supabase  
**Project:** Independent application

Omni is a responsive AI workspace with account management, administration, usage controls, and support for multiple model providers.

## Foundation

- Next.js App Router with TypeScript and Tailwind CSS v4
- Supabase Auth for email/password registration, email confirmation, login, and password recovery
- Supabase Postgres for profiles, AI usage records, and per-user request throttling
- Row Level Security (RLS) for owner-scoped user data and protected administrative operations
- Server-side AI provider adapters for OpenAI, Anthropic, and Google AI
- GitHub Actions typecheck, lint, production build, and Firestore rules regression tests

## Local setup

1. Use Node.js 24 or newer.
2. Create or use the dedicated **Omni** Supabase project.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` using the Omni project's API URL and publishable key.
5. Configure Supabase Auth as described below.
6. Run `npm install`, then `npm run dev`.

Never put a Supabase secret/service-role key or AI provider key in a `NEXT_PUBLIC_*` variable or browser code.

## Supabase Auth configuration

In Supabase Dashboard → Authentication → URL Configuration:

- Set **Site URL** to the production origin, for example `https://your-production-domain.example`.
- Add `http://localhost:3000/**` for local development.
- Add the exact production origin and callback paths, for example `https://your-production-domain.example/**`.
- If using Vercel previews, add the appropriate preview URL pattern for the actual Vercel account/team.

In Authentication → Sign In / Providers → Email:

- Enable email/password sign-in.
- Enable **Confirm email** so new users must verify their email before signing in.

The registration flow redirects to `/auth/callback?next=/dashboard`. Password recovery redirects to `/auth/callback?next=/reset-password`. Both URLs must be allowed by the project's redirect URL list. The callback exchanges the PKCE code for a server-side session.

## Deployment environment

Set these in the hosting provider's production and preview environments as appropriate:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Omni Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Omni Supabase publishable key |
| `OPENAI_API_KEY` | Optional server-side OpenAI provider |
| `ANTHROPIC_API_KEY` | Optional server-side Anthropic provider |
| `GOOGLE_AI_API_KEY` | Optional server-side Google AI provider |
| `AI_DEFAULT_PROVIDER` | Optional provider selector; defaults to `openai` |

Only the two Supabase public values belong in browser-visible environment variables. AI provider keys must remain server-only. Do not add Supabase secret/service-role keys to the frontend.

## Admin role provisioning

The admin page checks the trusted Supabase Auth `app_metadata.role` claim. To grant a role from a trusted local/admin environment, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as server-side environment variables, then run:

```sh
npm run admin:set -- SUPABASE_AUTH_USER_ID
```

The service-role key bypasses RLS and must never be committed, placed in client-side environment variables, or shared. Grant admin only to vetted accounts. This script updates Supabase Auth metadata; it does not enable the admin dashboard's currently unimplemented management actions.

## Data and security

The Omni Supabase project contains the application tables and ownership policies. Keep RLS enabled for all exposed user-data tables. Do not disable RLS to work around permission errors. Supabase security checks should remain clear before merging.

The repository also retains Firebase rules test tooling as a regression check; it is not the active authentication or application data backend for this migration.

## CI and release readiness

PR #1 must remain unmerged until both GitHub Actions workflows pass, production build completes, and a real end-to-end registration, confirmation, login, and password-reset cycle has been tested against the deployed domain.
