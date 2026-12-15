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

## Data and security

The Omni Supabase project contains the application tables and ownership policies. Keep RLS enabled for all exposed user-data tables. Do not disable RLS to work around permission errors. Supabase security checks should remain clear before merging.

The repository also retains Firebase rules test tooling as a regression check; it is not the active authentication or application data backend for this migration.

## CI and release readiness

PR #1 must remain unmerged until both GitHub Actions workflows pass, production build completes, and a real end-to-end registration, confirmation, login, and password-reset cycle has been tested against the deployed domain.

## Supabase usage logging integration test

Run `npm run test:supabase-integration` against the Omni Supabase project (or a dedicated test project) and a non-admin test account. Set these runtime environment variables; never commit their values:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- `SUPABASE_TEST_USER_EMAIL`
- `SUPABASE_TEST_USER_PASSWORD`

The test asserts that a service-role insert into `usage_events` persists with the verified test user's UUID, and that the same user's authenticated client receives PostgreSQL `42501` when attempting a direct INSERT. It cleans up its generated admin-path row.

GitHub Actions maps repository secrets to the runtime variables above. Configure these repository secrets:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_TEST_USER_EMAIL`
- `SUPABASE_TEST_USER_PASSWORD`

The workflow fails when any required secret is missing. A skipped integration test is not evidence that live grants passed.

The migration `20261215152016_enforce_server_only_usage_events.sql` was applied to the Omni Supabase project. It enables RLS, removes direct insert privileges from `anon` and `authenticated`, grants authenticated users SELECT only, and retains owner-scoped reads. Keep PR #10 unmerged until its review and required checks are complete.
