# Omni 1.2

**Platform:** Web  
**Stack:** Next.js, TypeScript, Tailwind CSS, Supabase  
**Project:** Independent

Omni is a premium, responsive workspace for account management, administration, and multiple AI model providers.

## Foundation

- Next.js App Router with TypeScript and Tailwind CSS v4
- Supabase Auth registration, login, cookie-based sessions, and sign-out
- Protected user dashboard and profile schema with Row Level Security
- Server-side adapter foundation for OpenAI, Anthropic, and Google AI
- GitHub Actions typecheck and production build workflow

## Local setup

1. Use Node.js 22 or newer.
2. Copy `.env.example` to `.env.local`.
3. Add your Supabase project URL and publishable key.
4. Run `npm install`.
5. Apply `supabase/migrations/202612150001_initial_schema.sql` to your Supabase project.
6. Run `npm run dev`.

Only public Supabase URL/publishable-key values belong in `NEXT_PUBLIC_*`. Keep AI keys server-side. Never expose a Supabase service-role key in browser code.

## Status

Initial web foundation only. Production deployment, real provider credentials, trusted admin-role provisioning, profile editing, usage metering, and complete admin controls remain to be implemented and tested.
