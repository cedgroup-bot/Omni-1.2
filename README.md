# Omni 1.2

**Platform:** Web  
**Stack:** Next.js, TypeScript, Tailwind CSS, Supabase  
**Project:** Independent

Omni is a premium, responsive workspace for account management, administration, and multiple AI model providers.

## Foundation

- Next.js App Router with TypeScript and Tailwind CSS v4
- Supabase Auth registration, login, password recovery, cookie-based sessions, and sign-out
- Protected user dashboard, editable profile details, and profile schema with Row Level Security
- Server-side adapter foundation for OpenAI, Anthropic, and Google AI
- Per-account AI request history and a basic limit of 10 requests per minute
- Admin-only account directory and platform AI request totals
- GitHub Actions typecheck and production build workflow

## Local setup

1. Use Node.js 22 or newer.
2. Copy `.env.example` to `.env.local`.
3. Add your Supabase project URL and publishable key.
4. Configure the Supabase Auth site URL and allowlist the app URL plus `/auth/callback` as a redirect URL.
5. Run `npm ci`.
6. Apply `supabase/migrations/202612150001_initial_schema.sql` to your Supabase project.
6. Run `npm run dev`.

Only public Supabase URL/publishable-key values belong in `NEXT_PUBLIC_*`. Keep AI keys server-side. Never expose a Supabase service-role key in browser code.

## Status

Initial web foundation only. Production deployment, real provider credentials, trusted admin-role provisioning, avatar uploads, full admin actions, audit logs, billing-grade usage accounting, and production controls remain to be implemented and tested.
