# Omni 1.2

**Platform:** Web  
**Stack:** Next.js, TypeScript, Tailwind CSS, Firebase  
**Project:** Completely independent

Omni is a premium, responsive AI workspace with account management, administration, usage controls, and support for multiple model providers.

## Foundation

- Next.js App Router with TypeScript and Tailwind CSS v4
- Firebase Authentication for email/password registration, email verification, login, and password recovery
- Firebase Admin session cookies for server-side route and API authentication
- Cloud Firestore for profiles, AI usage records, and per-user request throttling
- Firestore Security Rules for owner-only profile access and trusted admin access
- Server-side adapter foundation for OpenAI, Anthropic, and Google AI
- Admin-only account directory using Firebase Auth custom claims
- GitHub Actions typecheck, lint, and production build workflow

## Local setup

1. Use Node.js 24 or newer.
2. Create a **new Firebase project exclusively for Omni**. Do not reuse PeopleHub or Bluebook Lite.
3. Register a Firebase Web App in the Omni Firebase project.
4. Enable Email/Password in Firebase Authentication and enable Cloud Firestore.
5. Copy `.env.example` to `.env.local` and fill in the Firebase Web app configuration.
6. Create a service account for server-side Firebase Admin access and set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` as server-only secrets.
7. Deploy Firestore rules with `firebase deploy --only firestore:rules`.
8. Run `npm install`, then `npm run dev`.

Never expose the Firebase Admin service-account private key or AI provider keys in browser code. Only trusted server-side administration may grant the Firebase custom claim `admin: true`.

## Grant the first administrator

1. Register an Omni account and verify its email address.
2. In Firebase Console, open Authentication → Users and copy that account's UID.
3. On a trusted machine, set the three Firebase Admin environment variables from your service account and run `npm run admin:set -- YOUR_FIREBASE_UID`.
4. Sign out and sign back in so Firebase refreshes the user's custom claims.

Never expose the service-account key in the browser or commit it to GitHub.

## Spark plan notes

Firebase Authentication email/password is available on the no-cost Spark plan. Firestore has no-cost quotas, but reads, writes, storage, and bandwidth are limited. Exceeding Spark quotas can stop the affected service until the next quota period; do not enable billing without explicit approval.

## Status

Firebase integration is underway. Omni is designed to start on the Firebase Spark plan using Authentication and Firestore. **Cloud Storage for Firebase requires Blaze billing as of February 3, 2026, so file uploads are intentionally excluded** to avoid requiring a payment method. The Firebase project credentials, Firestore deployment, custom admin claim provisioning, end-to-end authentication tests, AI provider credentials, and production deployment still need configuration and verification. Password-reset emails currently use Firebase’s default secure action handler; a branded custom email-action handler can be configured after Omni has a production domain.


## Production Firebase authentication

The browser Firebase configuration is public client configuration. Server-side session creation also requires a Firebase Admin service account on the Cloudflare Worker:

- `FIREBASE_CLIENT_EMAIL` — service-account client email
- `FIREBASE_PRIVATE_KEY` — service-account private key, stored as an encrypted Worker secret
- `FIREBASE_PROJECT_ID` — optional when `NEXT_PUBLIC_FIREBASE_PROJECT_ID` is already configured

Configure the Admin credentials as Cloudflare Worker secrets for `omni-1-2`; never commit them to the repository or expose them in browser variables. The production deployment workflow checks that the required secret names exist before deployment and then smoke-tests `/`, `/login`, `/register`, and `/api/health`.

The health endpoint verifies that the client configuration is present and that the Firebase Admin SDK can initialize. It never returns credential values or underlying initialization errors.
