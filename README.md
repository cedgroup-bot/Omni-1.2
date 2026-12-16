# Omni 1.2

**Platform:** Web  
**Stack:** Next.js, TypeScript, Tailwind CSS, Firebase  
**Project:** Completely independent

Omni is a multi-user AI workspace. Each person signs up for an individual account and receives a private workspace. Shared resources, when introduced, must be explicitly granted and checked server-side.

## Account and workspace security

- Firebase Authentication provides email/password registration, email verification, login, and password recovery.
- Firebase Admin session cookies authenticate protected server routes and pages.
- Every private profile, usage event, rate-limit record, conversation, and future workspace resource is scoped to the authenticated Firebase UID.
- Firestore rules enforce owner-only profile and usage access. A broad `admin` custom claim does not bypass user isolation.
- There is no universal admin account and no forced admin dashboard.
- Any future operational/admin capability must be a separate, explicitly authorized role with narrowly scoped permissions and audit logging. It must not silently expose private user workspaces.
- The AI provider adapter runs server-side. Provider keys are never sent to the browser.\n- Conversation metadata and message history are stored server-side under an owner UID; every API read/write checks that owner. Browser clients are denied direct access to conversation collections by Firestore rules.\n- Personal projects support owner-scoped creation, listing, editing, and deletion through authenticated APIs. Direct browser access to project records is denied by Firestore rules. Project file uploads are available for private UID-scoped paths in Firebase Storage, with a 20 MB limit and an allowlist of document, image, and text types. File sharing is not enabled. Configure `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, deploy Storage rules with `firebase deploy --only storage`, and configure bucket CORS for the app origin to support authenticated blob downloads. Deleting a project from the UI also attempts to remove its stored files first. Storage rules are covered by Firebase Storage Emulator tests. Users should not put secrets or highly sensitive personal data into AI prompts.

## Local setup

1. Use Node.js 24 or newer.
2. Create a **new Firebase project exclusively for Omni**. Do not reuse PeopleHub or Bluebook Lite.
3. Register a Firebase Web App in the Omni Firebase project.
4. Enable Email/Password in Firebase Authentication and enable Cloud Firestore.
5. Copy `.env.example` to `.env.local` and fill in the Firebase Web app configuration.
6. Create a service account for server-side Firebase Admin access and set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` as server-only secrets.
7. Deploy Firestore rules with `firebase deploy --only firestore:rules`.
8. Run `npm install`, then `npm run dev`.

Never expose the Firebase Admin service-account private key or AI provider keys in browser code or commit them to GitHub.

## Spark plan notes

Firebase Authentication email/password and Firestore have no-cost Spark-plan allowances. Important: Cloud Storage for Firebase requires the pay-as-you-go Blaze plan as of February 3, 2026, including access to default buckets. Do not upgrade or attach a billing account without explicit approval. File upload code is present but will not work on Spark; keep it disabled until storage billing is explicitly approved and budget alerts/limits are reviewed.

## Production Firebase authentication

The browser Firebase configuration is public client configuration. Server-side session creation also requires a Firebase Admin service account on the Cloudflare Worker:

- `FIREBASE_CLIENT_EMAIL` — service-account client email
- `FIREBASE_PRIVATE_KEY` — service-account private key, stored as an encrypted Worker secret
- `FIREBASE_PROJECT_ID` — optional when `NEXT_PUBLIC_FIREBASE_PROJECT_ID` is already configured

Configure `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` as GitHub Actions secrets, and `FIREBASE_PROJECT_ID=omni-1-2` as a repository variable. The production workflow provisions these values as encrypted Cloudflare Worker secrets during deployment. Set the Firebase Web App's public values as repository variables: `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_APP_ID`, and `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`; `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` defaults to `omni-1-2.firebaseapp.com` and `NEXT_PUBLIC_FIREBASE_PROJECT_ID` defaults to `omni-1-2`. Never commit the Admin key or expose it in browser variables. The production deployment workflow checks that the required secret names exist before deployment and then smoke-tests `/`, `/login`, `/register`, and `/api/health`.

The health endpoint verifies that the client configuration is present and that the Firebase Admin SDK can initialize. It never returns credential values or underlying initialization errors.

## Product status

Registration, email verification, secure sessions, private profiles, usage tracking, and the authenticated AI request endpoint are implemented. AI providers remain unavailable until their server-side API keys are configured. A successful build or health check is not proof of live sign-in, user isolation, or provider functionality; those require end-to-end production tests with two separate accounts.
